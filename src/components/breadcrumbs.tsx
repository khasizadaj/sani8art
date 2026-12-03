import { Children, type ReactNode } from 'react'

/** The links to the pages above, as children, then the current page. */
export function Breadcrumbs({ children, current }: { children: ReactNode; current: string }) {
  return (
    <nav className="breadcrumbs" aria-label="Breadcrumbs">
      <ol>
        {Children.map(children, (link) => (
          <li>{link}</li>
        ))}
        <li>
          <span aria-current="page">{current}</span>
        </li>
      </ol>
    </nav>
  )
}
