import { createFileRoute } from '@tanstack/react-router'
import { useAuth } from '@renderer/stores/auth/auth'

export const Route = createFileRoute('/_authed/settings')({
  component: Settings
})

function Settings() {
  const user = useAuth((s) => s.user)

  return (
    <div className="p-6">
      <h1 className="mb-4 text-2xl font-bold">Settings</h1>
      <section className="max-w-xl">
        <h2 className="mb-2 text-sm font-semibold opacity-70">Account</h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-box bg-base-200 p-4 text-sm">
          <dt className="opacity-60">Name</dt>
          <dd className="truncate">{user?.displayName?.trim() || 'Not set'}</dd>
          <dt className="opacity-60">Email</dt>
          <dd className="truncate">{user?.email}</dd>
        </dl>
      </section>
      <p className="mt-6 text-sm opacity-60">More settings are on the way.</p>
    </div>
  )
}
