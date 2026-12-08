import type { FieldsetHTMLAttributes, HTMLAttributes, ReactNode } from 'react'

type FieldsetProps = FieldsetHTMLAttributes<HTMLFieldSetElement> & {
  legend?: ReactNode
  bordered?: boolean
}

export function Fieldset({
  legend,
  bordered = false,
  className = '',
  children,
  ...props
}: FieldsetProps) {
  const classes = [
    'fieldset',
    bordered && 'bg-base-200 border-base-300 rounded-box border p-4',
    className
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <fieldset className={classes} {...props}>
      {legend && <FieldsetLegend>{legend}</FieldsetLegend>}
      {children}
    </fieldset>
  )
}

export function FieldsetLegend({ className = '', ...props }: HTMLAttributes<HTMLLegendElement>) {
  return <legend className={`fieldset-legend ${className}`} {...props} />
}

export function FieldsetLabel({ className = '', ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={`label ${className}`} {...props} />
}
