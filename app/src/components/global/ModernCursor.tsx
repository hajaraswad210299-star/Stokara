import { useEffect, useRef, useState } from 'react'

type CursorKind = 'default' | 'pointer' | 'text' | 'grab' | 'grabbing' | 'ew-resize' | 'disabled'

function resolveCursorKind(target: EventTarget | null, isPressed: boolean): CursorKind {
  if (!(target instanceof Element)) return 'default'

  if (
    target.closest(
      'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="button"]):not([type="submit"]), textarea, [contenteditable="true"]',
    )
  ) {
    return 'text'
  }

  if (target.closest('button:disabled, [aria-disabled="true"], .cursor-not-allowed')) {
    return 'disabled'
  }

  if (target.closest('[class*="cursor-ew-resize"]')) {
    return 'ew-resize'
  }

  if (target.closest('[class*="cursor-grab"], [class*="cursor-grabbing"]')) {
    return isPressed ? 'grabbing' : 'grab'
  }

  if (
    target.closest(
      'a, button, summary, select, label, [role="button"], [role="tab"], [role="option"], [role="switch"], [role="menuitem"], [class*="cursor-pointer"], input[type="checkbox"], input[type="radio"]',
    )
  ) {
    return 'pointer'
  }

  return 'default'
}

/**
 * Modern minimalist Figma-inspired cursor overlay for desktop fine-pointer devices.
 * Tracks hardware coordinates directly via translate3d for 0ms lag while morphing cleanly on interactive states.
 */
export function ModernCursor() {
  const wrapRef = useRef<HTMLDivElement>(null)
  const lastTargetRef = useRef<EventTarget | null>(null)
  const pressedRef = useRef(false)
  const visibleRef = useRef(false)

  const [enabled, setEnabled] = useState(false)
  const [visible, setVisible] = useState(false)
  const [pressed, setPressed] = useState(false)
  const [kind, setKind] = useState<CursorKind>('default')

  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)')
    const syncEnabled = () => setEnabled(mq.matches)
    syncEnabled()
    mq.addEventListener('change', syncEnabled)
    return () => mq.removeEventListener('change', syncEnabled)
  }, [])

  useEffect(() => {
    const root = document.documentElement
    if (!enabled) {
      root.classList.remove('stokara-cursor')
      return
    }
    root.classList.add('stokara-cursor')

    const setShown = (next: boolean) => {
      if (visibleRef.current !== next) {
        visibleRef.current = next
        setVisible(next)
      }
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse') {
        root.classList.remove('stokara-cursor')
        setShown(false)
        return
      }
      root.classList.add('stokara-cursor')
      const el = wrapRef.current
      if (el) {
        el.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`
      }
      lastTargetRef.current = e.target
      setShown(true)
      const nextKind = resolveCursorKind(e.target, pressedRef.current)
      setKind((prev) => (prev === nextKind ? prev : nextKind))
    }

    const onDown = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse') return
      pressedRef.current = true
      setPressed(true)
      lastTargetRef.current = e.target
      const nextKind = resolveCursorKind(e.target, true)
      setKind((prev) => (prev === nextKind ? prev : nextKind))
    }

    const onUp = () => {
      pressedRef.current = false
      setPressed(false)
      const nextKind = resolveCursorKind(lastTargetRef.current, false)
      setKind((prev) => (prev === nextKind ? prev : nextKind))
    }

    const onLeave = () => setShown(false)

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    window.addEventListener('blur', onLeave)
    document.addEventListener('mouseleave', onLeave)

    return () => {
      root.classList.remove('stokara-cursor')
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('blur', onLeave)
      document.removeEventListener('mouseleave', onLeave)
    }
  }, [enabled])

  if (!enabled) return null

  const hidden = !visible || kind === 'text'
  const isTruckState = kind === 'default' || kind === 'pointer' || kind === 'grab' || kind === 'grabbing'
  const isInteractive = kind === 'pointer' || kind === 'grab' || kind === 'grabbing'

  const truckScale =
    kind === 'grabbing'
      ? pressed
        ? 0.92
        : 0.96
      : kind === 'pointer' || kind === 'grab'
        ? pressed
          ? 0.9
          : 1.12
        : pressed
          ? 0.86
          : 1

  const truckRotate =
    kind === 'grabbing'
      ? -10
      : kind === 'pointer' || kind === 'grab'
        ? pressed
          ? 4
          : -6
        : pressed
          ? 4
          : 0

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-[99999] will-change-transform"
      style={{
        opacity: hidden ? 0 : 1,
        transition: 'opacity 140ms ease-out',
      }}
    >
      {/* Gemoy chubby Stokara delivery truck cursor */}
      <div
        className="pointer-events-none absolute top-0 left-0 origin-[6px_16px] transition-[opacity,transform] duration-150 ease-out motion-reduce:transition-none"
        style={{
          opacity: isTruckState ? 1 : 0,
          transform: isTruckState
            ? `translate(-5px, -16px) scale(${truckScale}) rotate(${truckRotate}deg)`
            : 'translate(-5px, -16px) scale(0.7)',
        }}
      >
        <svg
          width="40"
          height="34"
          viewBox="0 0 44 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={{ filter: 'drop-shadow(0 3px 6px rgba(18, 22, 20, 0.22))' }}
        >
          {/* Cute little puff cloud behind cargo */}
          <circle
            cx="39.5"
            cy="22.5"
            r={isInteractive ? '3.1' : '2.3'}
            fill="#FFFFFF"
            stroke="#121614"
            strokeWidth="1.5"
          />
          <circle cx="42" cy="19.5" r={isInteractive ? '2' : '1.4'} fill="#FFFFFF" stroke="#121614" strokeWidth="1.3" />

          {/* Chubby rounded cab (facing left so nose = click hotspot) */}
          <path
            d="M19 10.5H11.5C7.6 10.5 5 13.7 5 17.8V22.8C5 24.4 6.3 25.7 7.9 25.7H19V10.5Z"
            fill="#FFFFFF"
            stroke="#121614"
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* Cozy mint-tinted windshield */}
          <path
            d="M16.2 12.7H11.8C9.2 12.7 7.5 14.5 7.3 17.2H16.2V12.7Z"
            fill="#EAFBF0"
            stroke="#121614"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />

          {/* Kawaii eyes inside windshield */}
          <circle cx="10.4" cy="15.2" r="1.05" fill="#121614" />
          <circle cx="14.1" cy="15.2" r="1.05" fill="#121614" />
          <circle cx="10.1" cy="14.85" r="0.38" fill="#FFFFFF" />
          <circle cx="13.8" cy="14.85" r="0.38" fill="#FFFFFF" />

          {/* Rosy blush cheek */}
          <ellipse cx="9.6" cy="20.4" rx="2.1" ry="1.25" fill="#FF9E9E" fillOpacity="0.85" />

          {/* Headlight glow dot on front nose */}
          <circle
            cx="5.4"
            cy="21.4"
            r={isInteractive ? '2.5' : '2'}
            fill="#C4E43A"
            stroke="#121614"
            strokeWidth="1.4"
          />

          {/* Plump Stokara lime cargo box */}
          <rect
            x="16.5"
            y="5.5"
            width="21.5"
            height="20.2"
            rx="6"
            fill="#C4E43A"
            stroke="#121614"
            strokeWidth="2"
          />

          {/* Glossy curved highlight on roof of cargo box */}
          <path
            d="M21.5 9H31.5"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
            strokeOpacity="0.8"
          />

          {/* Cute rounded Stokara badge stripe on cargo side */}
          <rect
            x="22.8"
            y="13"
            width="9"
            height="6.2"
            rx="3.1"
            fill="#FFFFFF"
            fillOpacity="0.85"
            stroke="#121614"
            strokeWidth="1.4"
          />

          {/* Chubby front & rear wheels */}
          <circle cx="12" cy="27.2" r="4.6" fill="#1E2321" stroke="#121614" strokeWidth="1.6" />
          <circle cx="12" cy="27.2" r="1.9" fill={isInteractive ? '#C4E43A' : '#FFFFFF'} />

          <circle cx="30" cy="27.2" r="4.6" fill="#1E2321" stroke="#121614" strokeWidth="1.6" />
          <circle cx="30" cy="27.2" r="1.9" fill={isInteractive ? '#C4E43A' : '#FFFFFF'} />
        </svg>
      </div>

      {/* Horizontal resize indicator */}
      <div
        className="absolute top-0 left-0 flex h-6 w-8 items-center justify-center rounded-full border-[1.5px] border-ink bg-surface/90 text-ink shadow-xs transition-[opacity,transform] duration-150 ease-out motion-reduce:transition-none"
        style={{
          opacity: kind === 'ew-resize' ? 1 : 0,
          transform: `translate(-16px, -12px) scale(${kind === 'ew-resize' ? 1 : 0.7})`,
        }}
      >
        <svg viewBox="0 0 18 12" className="h-3 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4.5 2L1.5 6L4.5 10M13.5 2L16.5 6L13.5 10M2 6H16" />
        </svg>
      </div>

      {/* Disabled indicator */}
      <div
        className="absolute top-0 left-0 flex size-5 items-center justify-center rounded-full border-[1.5px] border-ink-3/70 bg-canvas/70 transition-[opacity,transform] duration-150 ease-out motion-reduce:transition-none"
        style={{
          opacity: kind === 'disabled' ? 0.9 : 0,
          transform: `translate(-10px, -10px) scale(${kind === 'disabled' ? 1 : 0.7})`,
        }}
      >
        <span className="h-[1.5px] w-2.5 -rotate-45 rounded-full bg-ink-3/80" />
      </div>
    </div>
  )
}
