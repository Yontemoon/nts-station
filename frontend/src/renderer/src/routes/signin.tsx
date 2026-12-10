import { useState, type FormEvent } from 'react'
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { ensureSessionLoaded, isSignedIn, useAuth } from '@renderer/stores/auth/auth'
import { Button } from '@renderer/components/ui/button'
import { Card, CardTitle } from '@renderer/components/ui/card'
import { Fieldset, FieldsetLabel } from '@renderer/components/ui/fieldset'
import { Input } from '@renderer/components/ui/input'
import { Label } from '@renderer/components/ui/label'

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

            {/* Disabling the fieldset locks every input inside it while the request is in flight. */}
            <Fieldset legend="Account" disabled={submitting}>
              <Label htmlFor="signin-email">Email</Label>
              <Input
                id="signin-email"
                type="email"
                autoComplete="email"
                autoFocus
                required
                className="w-full"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Label htmlFor="signin-password">Password</Label>
              <Input
                id="signin-password"
                type="password"
                autoComplete="current-password"
                required
                className="w-full"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <FieldsetLabel>Use the same details you sign in to nts.live with.</FieldsetLabel>
            </Fieldset>

            {error && <div className="alert alert-error text-sm">{error}</div>}

            <Button variant="secondary" type="submit" loading={submitting}>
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
