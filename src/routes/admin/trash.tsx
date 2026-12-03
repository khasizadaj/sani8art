import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { Breadcrumbs } from '~/components/breadcrumbs'
import { listTrash, putBackWork } from '~/functions/admin.functions'
import { formatSize, TRASH_DAYS, trashDaysLeft, type Work } from '~/lib/work'

export const Route = createFileRoute('/admin/trash')({
  loader: () => listTrash(),
  component: Trash,
})

function Trash() {
  const works = Route.useLoaderData()
  const router = useRouter()
  const putBack = useServerFn(putBackWork)
  const [restoring, setRestoring] = useState<string>()
  const [restored, setRestored] = useState<Work>()
  const [failure, setFailure] = useState<string>()

  async function restore(slug: string) {
    setRestoring(slug)
    setRestored(undefined)
    setFailure(undefined)
    try {
      setRestored(await putBack({ data: { slug } }))
    } catch (cause) {
      setFailure(cause instanceof Error ? cause.message : 'The picture could not be restored. Try again.')
    }
    await router.invalidate()
    setRestoring(undefined)
  }

  return (
    <div className="admin">
      <Breadcrumbs current="Trash">
        <Link to="/admin">Pictures</Link>
      </Breadcrumbs>
      <div className="admin-head">
        <div>
          <h1>Trash</h1>
          <p className="admin-summary">
            Visitors cannot see these pictures. Each one is deleted for good after {TRASH_DAYS} days.
          </p>
        </div>
      </div>

      {restored && (
        <p className="notice" role="status">
          “{restored.title}” is restored{restored.hidden ? ' and still hidden from visitors' : ' to the gallery'}.{' '}
          <Link to="/admin/$slug" params={{ slug: restored.slug }}>
            Open it
          </Link>
        </p>
      )}
      {failure && (
        <p className="error" role="alert">
          {failure}
        </p>
      )}

      {works.length === 0 ? (
        <p>The trash is empty.</p>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th scope="col">Picture</th>
              <th scope="col">Title</th>
              <th scope="col" className="wide-cell">
                Details
              </th>
              <th scope="col">Time left</th>
              <th scope="col">Restore</th>
            </tr>
          </thead>
          <tbody>
            {works.map((work) => {
              const days = trashDaysLeft(work.deletedAt)
              return (
                <tr key={work.slug}>
                  <td className="admin-thumb">
                    <img src={work.image.src} alt="" width={88} height={88} loading="lazy" />
                  </td>
                  <td className="admin-title">{work.title}</td>
                  <td className="wide-cell">
                    {work.medium}, {formatSize(work)}, {work.year}
                  </td>
                  <td className="number">{days === 1 ? '1 day' : `${days} days`}</td>
                  <td>
                    <button
                      type="button"
                      className="button button-quiet"
                      aria-label={`Restore ${work.title}`}
                      disabled={!!restoring}
                      onClick={() => restore(work.slug)}
                    >
                      {restoring === work.slug ? 'Restoring…' : 'Restore'}
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </div>
  )
}
