import { useState, type FormEvent } from 'react'
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { ensureSessionLoaded, isSignedIn, useAuth } from '@renderer/stores/auth'
import { Button } from '@renderer/components/ui/button'
import { Card, CardTitle } from '@renderer/components/ui/card'

type SignInSearch = { redirect?: string }

export const Route = createFileRoute('/signin')({
  validateSearch: (search: Record<string, unknown>): SignInSearch => ({
    // Only allow in-app paths, never an arbitrary URL.
    redirect:
      typeof search.redirect === 'string' && search.redirect.startsWith('/')
        ? search.redirect
        : undefined
  }),
  beforeLoad: async ({ search }) => {
    await ensureSessionLoaded()
    if (isSignedIn()) throw redirect({ to: search.redirect ?? '/' })
  },
  component: SignIn
})

function SignIn() {
  const signIn = useAuth((s) => s.signIn)
  const { redirect: redirectTo } = Route.useSearch()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const onSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    const err = await signIn(email, password)
    setSubmitting(false)
    if (err) setError(err)
    else void navigate({ to: redirectTo ?? '/', replace: true })
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <form className="w-full max-w-sm" onSubmit={(e) => void onSubmit(e)}>
        <Card className="shadow">
          <div className="flex flex-col gap-4">
            <CardTitle className="text-2xl">NTS Station</CardTitle>
            <p className="text-sm opacity-70">
              Sign in with your nts.live account to listen live and see your favourite shows.
            </p>

            <label className="flex flex-col gap-1">
              <span className="text-sm">Email</span>
              <input
                type="email"
                autoComplete="email"
                autoFocus
                required
                className="input w-full"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-sm">Password</span>
              <input
                type="password"
                autoComplete="current-password"
                required
                className="input w-full"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>

            {error && <div className="alert alert-error text-sm">{error}</div>}

            <Button variant="primary" type="submit" loading={submitting}>
              Sign in
            </Button>
            <p className="text-xs opacity-50">
              Your password goes straight to NTS. Only an encrypted session token is stored on this
              computer.
            </p>
          </div>
        </Card>
      </form>
    </div>
  )
}
