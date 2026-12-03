import { WhatsappIcon } from '@hugeicons/core-free-icons'
import {
  createRootRoute,
  HeadContent,
  Link,
  Outlet,
  Scripts,
  useRouter,
  type ErrorComponentProps,
} from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { Icon } from '~/components/icon'
import { getAdminStatus } from '~/functions/admin.functions'
import { getContact } from '~/functions/works.functions'
import { site } from '~/lib/site'
import { whatsappLink } from '~/lib/whatsapp'
import styles from '~/styles.css?url'

export const Route = createRootRoute({
  loader: async () => {
    const [{ whatsapp }, { signedIn }] = await Promise.all([getContact(), getAdminStatus()])
    return { whatsapp, signedIn }
  },
  // Signing in or out invalidates the router, which loads this again.
  staleTime: Infinity,
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: site.name },
      { name: 'description', content: site.tagline },
      { name: 'theme-color', content: '#ffffff' },
    ],
    links: [
      { rel: 'stylesheet', href: styles },
      { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
    ],
  }),
  shellComponent: Document,
  component: Layout,
  notFoundComponent: NotFound,
  errorComponent: ErrorPage,
})

function Document({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}

function Layout() {
  const { whatsapp, signedIn } = Route.useLoaderData()
  const contact = (
    <a href={whatsappLink(whatsapp, 'Hello, I have a question about your work.')} target="_blank" rel="noreferrer">
      <Icon icon={WhatsappIcon} />
      WhatsApp
    </a>
  )
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <Link to="/" className="wordmark">
          {site.name}
        </Link>
        <nav aria-label="Main">
          <Link to="/" activeOptions={{ exact: true, includeSearch: false }}>
            Works
          </Link>
          <Link to="/commission">Commission</Link>
          <Link to="/about">About</Link>
          <span className="wide-only">{contact}</span>
          {signedIn && (
            <span className="owner-links">
              <Link to="/" activeOptions={{ exact: true, includeSearch: false }}>
                Gallery
              </Link>
              <Link to="/admin">Admin</Link>
            </span>
          )}
        </nav>
      </header>
      <main id="main">
        <Outlet />
      </main>
      <footer className="site-footer">
        <span>{site.name}</span>
        {contact}
      </footer>
    </>
  )
}

function NotFound() {
  return (
    <div className="message">
      <h1>There is nothing on this wall</h1>
      <p>The page may have moved, or the picture may have been taken down.</p>
      <Link to="/" className="button">
        See all works
      </Link>
    </div>
  )
}

function ErrorPage({ reset }: ErrorComponentProps) {
  const router = useRouter()
  return (
    <div className="message">
      <h1>This page could not be loaded</h1>
      <p>Check your connection and try again.</p>
      <button
        type="button"
        className="button"
        onClick={async () => {
          await router.invalidate()
          reset()
        }}
      >
        Try again
      </button>
    </div>
  )
}
