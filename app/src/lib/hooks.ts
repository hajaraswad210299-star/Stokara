import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { agoLabel } from './dates'

/** Live width of an element (ResizeObserver). */
export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    ro.observe(el)
    setWidth(el.getBoundingClientRect().width)
    return () => ro.disconnect()
  }, [])
  return [ref, width] as const
}

/** Timestamp of the last (simulated) data sync: page load, until a backend provides one. */
export const LAST_SYNC_AT = Date.now()

/** Live "synced x ago" label that re-renders every 30 s. */
export function useSyncedAgo(at: number = LAST_SYNC_AT) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(t)
  }, [])
  return `synced ${agoLabel(at, now)}`
}
