import { motion } from 'motion/react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { TextInput } from '../../components/ui/Form'
import { icons } from '../../lib/assets'
import { easeSoft, spring } from '../../lib/motion'
import { EMAIL_RE, useAuth } from '../../state/auth'

/** Only allow in-app redirects after sign-in. */
const safeNext = (raw: string | null) => (raw && raw.startsWith('/') && !raw.startsWith('//') ? raw : '/')

export function Login() {
  const { user, signIn } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [submitting, setSubmitting] = useState(false)
  const emailRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    document.title = 'Sign in · Stokara'
  }, [])

  if (user && !submitting) return <Navigate to={next} replace />

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const errs: typeof errors = {}
    if (!email.trim()) errs.email = 'Enter your email'
    else if (!EMAIL_RE.test(email.trim())) errs.email = 'Enter a valid email, e.g. name@company.com'
    if (!password) errs.password = 'Enter your password'
    setErrors(errs)
    if (Object.keys(errs).length) {
      if (errs.email) emailRef.current?.focus()
      return
    }
    setSubmitting(true)
    window.setTimeout(() => {
      signIn(email)
      navigate(next, { replace: true })
    }, 500)
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-5 py-10">
      <motion.main
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: easeSoft }}
        className="flex w-full max-w-[440px] flex-col gap-8 rounded-3xl bg-surface p-6 sm:p-8"
      >
        <div className="flex items-center gap-3">
          <motion.span
            className="flex size-10 items-center justify-center rounded-full bg-brand"
            whileHover={{ rotate: -12, scale: 1.05 }}
            transition={spring}
          >
            <img src={icons.logoBox} alt="" className="size-5" />
          </motion.span>
          <span className="t-h6 font-medium text-ink">Stokara</span>
        </div>

        <div className="flex flex-col gap-2">
          <h1 className="t-h4 text-ink">Sign in</h1>
          <p className="t-md text-ink-2">Inventory across all your warehouses, in one place.</p>
        </div>

        <p role="note" className="rounded-2xl bg-brand-subtle px-4 py-3 t-sm text-ink">
          <span className="font-medium">Demo mode:</span> enter any email and password to sign in.
        </p>

        <form className="flex flex-col gap-5" onSubmit={onSubmit} noValidate>
          <TextInput
            ref={emailRef}
            label="Email"
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            placeholder="name@company.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              if (errors.email) setErrors((x) => ({ ...x, email: undefined }))
            }}
            error={errors.email}
            aria-invalid={Boolean(errors.email)}
            autoFocus
          />
          <TextInput
            label="Password"
            type={showPassword ? 'text' : 'password'}
            name="password"
            autoComplete="current-password"
            placeholder="Any password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              if (errors.password) setErrors((x) => ({ ...x, password: undefined }))
            }}
            error={errors.password}
            aria-invalid={Boolean(errors.password)}
            trailing={
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className={`flex size-8 shrink-0 items-center justify-center rounded-full transition-opacity hover:bg-hover ${showPassword ? 'opacity-100' : 'opacity-60'}`}
              >
                <img src={icons.eye} alt="" className="size-[18px]" />
              </button>
            }
          />
          <Button type="submit" variant="accent" accentIcon={icons.arrowRight} disabled={submitting} className="mt-2 w-full">
            {submitting ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
      </motion.main>
    </div>
  )
}
