import type { HTMLAttributes } from 'react'

type FabProps = HTMLAttributes<HTMLDivElement> & {
  // Fans the extra actions out in a quarter circle instead of a vertical stack.
  flower?: boolean
}

// DaisyUI treats the first child as the trigger; any further children are the
// speed-dial actions, revealed while the trigger has focus.
function Fab({ flower = false, className = '', ...props }: FabProps) {
  const classes = ['fab', flower && 'fab-flower', className].filter(Boolean).join(' ')

  return <div className={classes} {...props} />
}

export { Fab }
