import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { z } from 'zod'
import { reorderWork, signOut } from '~/functions/admin.functions'
import { listWorks } from '~/functions/works.functions'
import { formatSize, slugSchema, statusLabels } from '~/lib/work'

export const Route = createFileRoute('/admin/')({
  validateSearch: z.object({ saved: slugSchema.optional().catch(undefined) }),
  loader: () => listWorks({ data: {} }),
  component: AdminList,
})

function AdminList() {
  const works = Route.useLoaderData()
  const { saved } = Route.useSearch()
  const router = useRouter()
  const reorder = useServerFn(reorderWork)
  const leave = useServerFn(signOut)
  const [moving, setMoving] = useState(false)
  const [failure, setFailure] = useState<string>()
  const savedWork = works.find((work) => work.slug === saved)

  async function move(slug: string, by: -1 | 1) {
    setMoving(true)
    setFailure(undefined)
    try {
      await reorder({ data: { slug, by } })
      await router.invalidate()
    } catch (cause) {
      setFailure(cause instanceof Error ? cause.message : 'The order could not be changed. Try again.')
    }
    setMoving(false)
  }

  return (
    <div className="admin">
      <div className="admin-head">
        <h1>Pictures</h1>
        <div className="actions">
          <Link to="/admin/new" className="button">
            Add a picture
          </Link>
          <button
            type="button"
            className="button button-quiet"
            onClick={async () => {
              await leave()
              await router.invalidate()
              await router.navigate({ to: '/' })
            }}
          >
            Sign out
          </button>
        </div>
      </div>

      {savedWork && (
        <p className="notice" role="status">
          “{savedWork.title}” is saved.{' '}
          <Link to="/works/$slug" params={{ slug: savedWork.slug }}>
            See it in the gallery
          </Link>
        </p>
      )}
      {failure && (
        <p className="error" role="alert">
          {failure}
        </p>
      )}

      {works.length === 0 ? (
        <p>The gallery is empty. Add the first picture to open it.</p>
      ) : (
        <ol className="admin-list">
          {works.map((work, index) => (
            <li key={work.slug}>
              <img src={work.image.src} alt="" width={72} height={72} loading="lazy" />
              <div className="admin-item">
                <Link to="/admin/$slug" params={{ slug: work.slug }}>
                  {work.title}
                </Link>
                <span>
                  {work.medium}, {formatSize(work)}
                </span>
              </div>
              <span className="status" data-status={work.status}>
                {statusLabels[work.status]}
              </span>
              <div className="admin-move">
                <button
                  type="button"
                  aria-label={`Move ${work.title} earlier`}
                  disabled={moving || index === 0}
                  onClick={() => move(work.slug, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  aria-label={`Move ${work.title} later`}
                  disabled={moving || index === works.length - 1}
                  onClick={() => move(work.slug, 1)}
                >
                  ↓
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
