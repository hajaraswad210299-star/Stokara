import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { user as defaultUser } from '../data/mock'
import { initialTeamMembers } from '../data/phase6'

/**
 * Demo authentication: no backend. Any valid email + password signs in; the session lives in localStorage.
 * Swap signIn/signOut for real API calls once the backend exists.
 */
export type SessionUser = { name: string; first: string; initials: string; role: string; email: string }

const KEY = 'stokara.session'

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('') || 'U'

function userFromEmail(email: string): SessionUser {
  const normalized = email.trim().toLowerCase()
  const member = initialTeamMembers.find((m) => m.email.toLowerCase() === normalized)
  if (member?.id === 'u-1') return { ...defaultUser }
  const name =
    member?.name ??
    normalized
      .split('@')[0]!
      .split(/[._-]+/)
      .filter(Boolean)
      .map((w) => w[0]!.toUpperCase() + w.slice(1))
      .join(' ')
  return { name, first: name.split(' ')[0]!, initials: initialsOf(name), role: member?.role ?? 'Admin', email: normalized }
}

function readSession(): SessionUser | null {
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<SessionUser>
    return parsed && typeof parsed.email === 'string' && typeof parsed.name === 'string' ? (parsed as SessionUser) : null
  } catch {
    return null
  }
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

type AuthValue = {
  user: SessionUser | null
  /** True right after an explicit sign-out, so the guard sends the user to a clean /login (no ?next=). */
  signedOut: boolean
  signIn: (email: string) => SessionUser
  signOut: () => void
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(readSession)
  const [signedOut, setSignedOut] = useState(false)

  const signIn = useCallback((email: string) => {
    const next = userFromEmail(email)
    window.localStorage.setItem(KEY, JSON.stringify(next))
    setSignedOut(false)
    setUser(next)
    return next
  }, [])

  const signOut = useCallback(() => {
    window.localStorage.removeItem(KEY)
    setSignedOut(true)
    setUser(null)
  }, [])

  const value = useMemo(() => ({ user, signedOut, signIn, signOut }), [user, signedOut, signIn, signOut])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

/** Signed-in user for components that only render behind the route guard. */
export function useCurrentUser(): SessionUser {
  return useAuth().user ?? defaultUser
}
