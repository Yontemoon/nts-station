import { useId, type ComponentProps, type HTMLAttributes, type ReactNode } from 'react'
import { Button } from './button'

// Full class names are spelled out so Tailwind's source scanner can find them.
const ALIGNS = {
  start: 'dropdown-start',
  center: 'dropdown-center',
  end: 'dropdown-end'
} as const

const POSITIONS = {
  top: 'dropdown-top',
  bottom: 'dropdown-bottom',
  left: 'dropdown-left',
  right: 'dropdown-right'
} as const

type DropdownProps = Omit<HTMLAttributes<HTMLUListElement>, 'id' | 'popover'> & {
  // The trigger button's content; its variant, size, label, etc. go in `triggerProps`.
  trigger: ReactNode
  triggerProps?: Omit<ComponentProps<typeof Button>, 'popoverTarget' | 'children'>
  align?: keyof typeof ALIGNS
  position?: keyof typeof POSITIONS
}

// Children are DaisyUI menu rows: an <li> around a link or button.
// Built on the native popover, which closes on Esc and outside clicks, hands focus back to
// the trigger, and draws above everything else without z-index.
function Dropdown({
  trigger,
  triggerProps,
  align = 'start',
  position = 'bottom',
  className = '',
  style,
  onClick,
  ...props
}: DropdownProps) {
  const id = useId()
  const anchor = `--dropdown-${id}`
  const classes = [
    'dropdown',
    ALIGNS[align],
    POSITIONS[position],
    'menu w-56 rounded-box border border-base-300 bg-base-200 shadow-lg',
    className
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <>
      <Button
        {...triggerProps}
        popoverTarget={id}
        style={{ ...triggerProps?.style, anchorName: anchor }}
      >
        {trigger}
      </Button>
      <ul
        id={id}
        popover="auto"
        className={classes}
        style={{ ...style, positionAnchor: anchor }}
        onClick={(e) => {
          onClick?.(e)
          // A popover stays open for clicks inside it, but choosing an item should close it.
          if ((e.target as Element).closest('a, button')) e.currentTarget.hidePopover()
        }}
        {...props}
      />
    </>
  )
}

function DropdownHeader({ className = '', ...props }: HTMLAttributes<HTMLLIElement>) {
  const classes = ['menu-title', className].filter(Boolean).join(' ')
  return <li className={classes} {...props} />
}

export { Dropdown, DropdownHeader }
