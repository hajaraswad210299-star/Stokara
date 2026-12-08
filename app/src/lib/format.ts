export const fmt = (n: number) => Math.round(n).toLocaleString('en-US')

export const fmtSigned = (n: number) => (n > 0 ? `+${fmt(n)}` : n < 0 ? `−${fmt(Math.abs(n))}` : '±0')

export const fmtIdrBillions = (n: number) => `IDR ${(n / 1e9).toFixed(2)}B`

export const fmtPct = (n: number) => (n > 0 ? `+${n}%` : n < 0 ? `−${Math.abs(n)}%` : '0%')

export const nowTime = () =>
  new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

/** Deterministic pseudo-noise in [0, 1) — keeps demo data stable between renders. */
export const noise = (i: number, seed: number) => {
  const x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453
  return x - Math.floor(x)
}
