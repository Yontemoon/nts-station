import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Info, LogOut, Settings } from 'lucide-react'
import { Avatar } from '@renderer/components/ui/avatar'
import { Button } from '@renderer/components/ui/button'
import { Dropdown, DropdownHeader } from '@renderer/components/ui/dropdown'
import { Modal } from '@renderer/components/ui/modal'
import { initials } from '@renderer/lib/initials'
import { useAuth } from '@renderer/stores/auth/auth'

function AccountMenu() {
  const { user, signOut } = useAuth()
  const [confirming, setConfirming] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  if (!user) return null
  const name = user.displayName?.trim() || user.email

  // On success the signed-out layout unmounts this menu, so there's nothing to reset.
  const confirmSignOut = async (): Promise<void> => {
    setSigningOut(true)
    try {
      await signOut()
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <>
      <Dropdown
        align="end"
        // Both sit on the draggable title strip, which would otherwise swallow their clicks.
        className="app-no-drag"
        triggerProps={{
          variant: 'ghost',
          size: 'sm',
          shape: 'circle',
          className: 'app-no-drag',
          'aria-label': 'Account menu'
        }}
        trigger={<Avatar size="xs" placeholder={initials(user)} />}
      >
        <DropdownHeader>
          <div className="truncate text-base-content" title={name}>
            {name}
          </div>
          {name !== user.email && (
            <div className="truncate text-xs font-normal" title={user.email}>
              {user.email}
            </div>
          )}
        </DropdownHeader>
        <li>
          <Link to="/settings" activeProps={{ className: 'menu-active' }}>
            <Settings className="size-4" /> Settings
          </Link>
        </li>
        <li>
          <Link to="/about" activeProps={{ className: 'menu-active' }}>
            <Info className="size-4" /> About
          </Link>
        </li>
        <li>
          <button type="button" onClick={() => setConfirming(true)}>
            <LogOut className="size-4" /> Sign out
          </button>
        </li>
      </Dropdown>

      <Modal
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Sign out?"
        actions={
          <>
            <Button variant="ghost" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button variant="error" loading={signingOut} onClick={() => void confirmSignOut()}>
              Sign out
            </Button>
          </>
        }
      >
        <p className="py-4 text-sm">
          You&apos;re signed in as <span className="font-semibold">{name}</span>. Signing out stops
          playback, and you&apos;ll need to sign in again to use the app.
        </p>
      </Modal>
    </>
  )
}

export { AccountMenu }
