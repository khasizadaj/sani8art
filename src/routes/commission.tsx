import { WhatsappIcon } from '@hugeicons/core-free-icons'
import { createFileRoute, useHydrated } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState, type FormEvent } from 'react'
import { z } from 'zod'
import { Field } from '~/components/field'
import { Icon } from '~/components/icon'
import { createCommissionLink, listWorks } from '~/functions/works.functions'
import { commissionSchema, commissionSizes } from '~/lib/commission'
import { site } from '~/lib/site'
import { fieldErrors, mediums, slugSchema } from '~/lib/work'

export const Route = createFileRoute('/commission')({
  ssr: true,
  // ?like=<slug> arrives from a sold picture: "one like this".
  validateSearch: z.object({ like: slugSchema.optional().catch(undefined) }),
  loaderDeps: ({ search }) => ({ like: search.like }),
  loader: async ({ deps }) => {
    if (!deps.like) return { like: null }
    // A picture that has since been removed should not break the form.
    const works = await listWorks({ data: {} })
    return { like: works.find((work) => work.slug === deps.like) ?? null }
  },
  head: () => ({
    meta: [
      { title: `Commission a picture | ${site.name}` },
      { name: 'description', content: `Ask ${site.artist} to draw or paint something for you.` },
    ],
  }),
  component: CommissionPage,
})

function CommissionPage() {
  const { like } = Route.useLoaderData()
  const hydrated = useHydrated()
  const createLink = useServerFn(createCommissionLink)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [status, setStatus] = useState<'idle' | 'sending' | 'failed'>('idle')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const parsed = commissionSchema.safeParse({
      ...Object.fromEntries(new FormData(form)),
      like: like?.title,
    })
    if (!parsed.success) {
      const found = fieldErrors(parsed.error)
      setErrors(found)
      form.querySelector<HTMLElement>(`[name="${Object.keys(found)[0]}"]`)?.focus()
      return
    }
    setErrors({})
    setStatus('sending')
    try {
      const { href } = await createLink({ data: parsed.data })
      window.location.assign(href)
      setStatus('idle')
    } catch {
      setStatus('failed')
    }
  }

  return (
    <div className="form-page">
      <div className="prose">
        <h1>Commission a picture</h1>
        <p>
          Describe what you want drawn. WhatsApp will open with your message ready, so you can read it
          over, add photographs and send it to {site.artist}.
        </p>
        {like && (
          <p className="like">
            <img src={like.image.src} alt="" width={like.image.width} height={like.image.height} />
            <span>
              Similar to <strong>{like.title}</strong>
            </span>
          </p>
        )}
      </div>
      <form onSubmit={submit} noValidate>
        <Field label="What should it show?" error={errors.subject}>
          {(props) => <textarea {...props} name="subject" rows={5} />}
        </Field>
        <Field label="Medium" error={errors.medium}>
          {(props) => (
            <select {...props} name="medium">
              {['Not sure yet', ...mediums].map((medium) => (
                <option key={medium}>{medium}</option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Size, longest side" error={errors.size}>
          {(props) => (
            <select {...props} name="size">
              {commissionSizes.map((size) => (
                <option key={size}>{size}</option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Your name" error={errors.name}>
          {(props) => <input {...props} name="name" autoComplete="name" />}
        </Field>
        {status === 'failed' && (
          <p className="error" role="alert">
            The message could not be prepared. Check your connection and try again.
          </p>
        )}
        <button className="button" disabled={!hydrated || status === 'sending'}>
          <Icon icon={WhatsappIcon} />
          {status === 'sending' ? 'Opening WhatsApp…' : 'Continue on WhatsApp'}
        </button>
      </form>
    </div>
  )
}
