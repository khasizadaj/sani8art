import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'
import { getAdminStatus } from '~/functions/admin.functions'
import { getWall } from '~/functions/works.functions'
import { site } from '~/lib/site'

export const Route = createFileRoute('/admin')({
  // The login check and the data run on the server, so signed-out visitors get a real
  // redirect. The editor itself needs canvas and file access and has no use for SEO, so
  // it renders in the browser. Child routes inherit this.
  ssr: 'data-only',
  // For navigation only. Every write checks the login again in its server function.
  beforeLoad: async () => {
    const { signedIn } = await getAdminStatus()
    if (!signedIn) throw redirect({ to: '/login' })
  },
  loader: () => getWall(),
  head: () => ({
    meta: [{ title: `Manage pictures | ${site.name}` }, { name: 'robots', content: 'noindex' }],
  }),
  pendingComponent: () => <p className="loading">Loading pictures…</p>,
  component: Outlet,
})
