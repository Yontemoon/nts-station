import type { LabelHTMLAttributes } from 'react'

function Label({ className = '', ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={`label ${className}`} {...props} />
}

export { Label }
