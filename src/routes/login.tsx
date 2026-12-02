import { createFileRoute, redirect, useHydrated, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState, type FormEvent } from 'react'
import { Field } from '~/components/field'
import { getAdminStatus, signIn } from '~/functions/admin.functions'
import { site } from '~/lib/site'

export const Route = createFileRoute('/login')({
  ssr: true,
  loader: async () => {
    const status = await getAdminStatus()
    if (status.signedIn) throw redirect({ to: '/admin' })
    return status
  },
  head: () => ({
    meta: [{ title: `Sign in | ${site.name}` }, { name: 'robots', content: 'noindex' }],
  }),
  component: Login,
})

function Login() {
  const { configured } = Route.useLoaderData()
  const router = useRouter()
  const hydrated = useHydrated()
  const submitPassword = useServerFn(signIn)
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const password = String(new FormData(event.currentTarget).get('password'))
    setBusy(true)
    setError(undefined)
    try {
      const { ok } = await submitPassword({ data: { password } })
      if (ok) {
        await router.invalidate()
        await router.navigate({ to: '/admin' })
        return
      }
      setError('That password is not right.')
    } catch {
      setError('Could not sign in. Check your connection and try again.')
    }
    setBusy(false)
  }

  if (!configured) {
    return (
      <div className="message">
        <h1>Set a password first</h1>
        <p>
          Set <code>ADMIN_PASSWORD</code> (at least 12 characters) and <code>SESSION_SECRET</code> (at
          least 32) on the server, then restart it.
        </p>
      </div>
    )
  }

  return (
    <form className="login" onSubmit={submit} method="post">
      <h1>Manage pictures</h1>
      <Field label="Password" error={error}>
        {(props) => (
          <input {...props} type="password" name="password" autoComplete="current-password" required />
        )}
      </Field>
      <button className="button" disabled={!hydrated || busy}>
        {busy ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  )
}
