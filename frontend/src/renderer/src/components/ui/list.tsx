import type { HTMLAttributes, LiHTMLAttributes } from 'react'

type ListProps = HTMLAttributes<HTMLUListElement> & {
  // The rounded base-200 panel the app's lists sit on.
  boxed?: boolean
}

function List({ boxed = true, className = '', ...props }: ListProps) {
  const classes = ['list', boxed && 'rounded-box bg-base-200', className].filter(Boolean).join(' ')
  return <ul className={classes} {...props} />
}

// A row is a grid: DaisyUI grows the second child by default. Put `list-col-grow` on another
// child to grow that one instead, or `list-col-wrap` to push a child onto its own line.
function ListRow({ className = '', ...props }: LiHTMLAttributes<HTMLLIElement>) {
  const classes = ['list-row', className].filter(Boolean).join(' ')
  return <li className={classes} {...props} />
}

function ListHeader({ className = '', ...props }: LiHTMLAttributes<HTMLLIElement>) {
  const classes = ['p-4 pb-2 text-xs tracking-wide opacity-60', className].filter(Boolean).join(' ')
  return <li className={classes} {...props} />
}

export { List, ListRow, ListHeader }
