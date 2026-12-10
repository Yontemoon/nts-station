import { useEffect, useRef, type DialogHTMLAttributes, type ReactNode } from 'react'

// Full class names are spelled out so Tailwind's source scanner can find them.
const POSITIONS = {
  top: 'modal-top',
  middle: 'modal-middle',
  bottom: 'modal-bottom',
  start: 'modal-start',
  end: 'modal-end'
} as const

// `title` is a string-only native attribute; here it's the heading and takes any node.
type ModalProps = Omit<DialogHTMLAttributes<HTMLDialogElement>, 'open' | 'onClose' | 'title'> & {
  open: boolean
  onClose: () => void
  title?: ReactNode
  actions?: ReactNode
  position?: keyof typeof POSITIONS
}

function Modal({
  open,
  onClose,
  title,
  actions,
  position = 'middle',
  className = '',
  children,
  ...props
}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)

  // showModal() rather than the `open` attribute: only it puts the dialog in the
  // top layer, traps focus and makes Esc close it.
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open])

  // A dialog covers the window but still inherits dragging from its DOM parent, so one rendered
  // inside the title strip would have its clicks taken as window drags. app-no-drag opts out.
  const classes = ['modal app-no-drag', POSITIONS[position], className].filter(Boolean).join(' ')

  return (
    // onClose fires for every way the dialog shuts (Esc, backdrop, close()), keeping `open` in sync.
    <dialog ref={ref} className={classes} onClose={onClose} {...props}>
      <div className="modal-box">
        {title && <h3 className="text-lg font-bold">{title}</h3>}
        {children}
        {actions && <div className="modal-action">{actions}</div>}
      </div>
      <form method="dialog" className="modal-backdrop">
        <button aria-label="Close">close</button>
      </form>
    </dialog>
  )
}

export { Modal }
