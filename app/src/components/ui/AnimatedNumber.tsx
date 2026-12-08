import { animate, useInView, useMotionValue, useMotionValueEvent } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { fmt } from '../../lib/format'

/** Counts up to `value` the first time it scrolls into view, then glides to new values. */
export function AnimatedNumber({
  value,
  format = fmt,
  duration = 1.1,
  className = '',
}: {
  value: number
  format?: (n: number) => string
  duration?: number
  className?: string
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '-40px' })
  const mv = useMotionValue(0)
  const [text, setText] = useState(() => format(0))
  useMotionValueEvent(mv, 'change', (v) => setText(format(v)))

  useEffect(() => {
    if (!inView) return
    const controls = animate(mv, value, { duration, ease: [0.22, 1, 0.36, 1] })
    return () => controls.stop()
  }, [inView, value, duration, mv])

  return (
    <span ref={ref} className={`tabular ${className}`}>
      {text}
    </span>
  )
}
