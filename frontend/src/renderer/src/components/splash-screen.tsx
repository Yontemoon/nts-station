import { useState } from 'react'

// Colour and stagger for each bar of the equaliser, left to right.
const BARS = [
  { color: 'bg-primary', delay: '0ms' },
  { color: 'bg-secondary', delay: '80ms' },
  { color: 'bg-accent', delay: '160ms' },
  { color: 'bg-secondary', delay: '240ms' },
  { color: 'bg-primary', delay: '320ms' }
] as const

// Plays once per launch, over the app rather than before it, so the session and live
// schedule load behind it. With the system's reduced-motion setting on, the logo stays still
// and only the fade plays.
function SplashScreen() {
  const [visible, setVisible] = useState(true)
  if (!visible) return null

  return (
    <div
      aria-hidden
      className="fixed inset-0 z-100 flex animate-splash-out flex-col items-center justify-center gap-6 bg-base-100"
      onAnimationEnd={(e) => {
        // The bars' and title's animations bubble up here too.
        if (e.target === e.currentTarget) setVisible(false)
      }}
    >
      <div className="flex h-16 items-center gap-2">
        {BARS.map(({ color, delay }) => (
          <span
            key={delay}
            className={`h-full w-2 scale-y-70 rounded-full motion-safe:animate-splash-bar ${color}`}
            style={{ animationDelay: delay }}
          />
        ))}
      </div>
      <p className="text-2xl font-bold motion-safe:animate-splash-title">NTS Station</p>
    </div>
  )
}

export { SplashScreen }
