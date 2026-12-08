import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { notices as seedNotices, type Notice } from '../data/global'
import { useStore } from './store'

export type Layer = 'palette' | 'notifications' | 'account' | 'scan' | null

type UI = {
  layer: Layer
  open: (l: Exclude<Layer, null>) => void
  toggle: (l: Exclude<Layer, null>) => void
  close: () => void
  /** Product whose Adjust stock modal is open (global, so the palette and scan can open it too). */
  adjustId: string | null
  openAdjust: (id: string) => void
  closeAdjust: () => void
  transferOpen: boolean
  setTransferOpen: (v: boolean) => void
  notices: Notice[]
  setNotices: React.Dispatch<React.SetStateAction<Notice[]>>
  unread: number
  showShortcuts: () => void
}

const Ctx = createContext<UI | null>(null)

const typing = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)

/** Two-key "go / new" sequences shown as Kbd hints in the palette. */
const sequences: Record<string, string> = {
  gw: '/warehouses',
  gf: '/analytics',
  gi: '/inventory',
  gh: '/',
  np: '/inventory/new?step=1',
  nt: '/transfers/new',
  no: '/purchase-orders/new',
}

export function UIProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const { showToast } = useStore()
  const [layer, setLayer] = useState<Layer>(null)
  const [adjustId, setAdjustId] = useState<string | null>(null)
  const [transferOpen, setTransferOpen] = useState(false)
  const [notices, setNotices] = useState(seedNotices)
  const pending = useRef<{ key: string; t: number } | null>(null)

  const open = useCallback((l: Exclude<Layer, null>) => setLayer(l), [])
  const toggle = useCallback((l: Exclude<Layer, null>) => setLayer((cur) => (cur === l ? null : l)), [])
  const close = useCallback(() => setLayer(null), [])
  const openAdjust = useCallback((id: string) => {
    setLayer(null)
    setAdjustId(id)
  }, [])
  const closeAdjust = useCallback(() => setAdjustId(null), [])

  const showShortcuts = useCallback(() => {
    setLayer(null)
    showToast({ message: '⌘K palette · S scan · G W warehouses · N P new product', duration: 6000 })
  }, [showToast])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setLayer((cur) => (cur === 'palette' ? null : 'palette'))
        return
      }
      if (mod && e.key === ',') {
        e.preventDefault()
        setLayer(null)
        navigate('/settings')
        return
      }
      if (mod || e.altKey || typing(e.target) || layer || adjustId || transferOpen) return
      const k = e.key.toLowerCase()
      const prev = pending.current
      if (prev && Date.now() - prev.t < 900 && sequences[prev.key + k]) {
        pending.current = null
        navigate(sequences[prev.key + k])
        return
      }
      if (k === 'g' || k === 'n') {
        pending.current = { key: k, t: Date.now() }
        return
      }
      pending.current = null
      if (k === 's') setLayer('scan')
      if (e.key === '?') showShortcuts()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [layer, adjustId, transferOpen, navigate, showShortcuts])

  const unread = notices.filter((n) => n.unread).length

  const value = useMemo(
    () => ({ layer, open, toggle, close, adjustId, openAdjust, closeAdjust, transferOpen, setTransferOpen, notices, setNotices, unread, showShortcuts }),
    [layer, open, toggle, close, adjustId, openAdjust, closeAdjust, transferOpen, notices, unread, showShortcuts],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useUI() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useUI must be used inside <UIProvider>')
  return v
}
