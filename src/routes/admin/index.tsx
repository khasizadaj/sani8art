import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { z } from 'zod'
import { reorderWork, signOut } from '~/functions/admin.functions'
import { listWorks } from '~/functions/works.functions'
import { formatSize, slugSchema, statuses, statusLabels } from '~/lib/work'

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
        <div>
          <h1>Pictures</h1>
          <p className="admin-summary">
            {statuses
              .map((status) => {
                const count = works.filter((work) => work.status === status).length
                return `${count} ${statusLabels[status].toLowerCase()}`
              })
              .join(', ')}
          </p>
        </div>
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
        <table className="admin-table">
          <thead>
            <tr>
              <th scope="col" className="wide-cell">
                No.
              </th>
              <th scope="col">Picture</th>
              <th scope="col">Title</th>
              <th scope="col" className="wide-cell">
                Medium
              </th>
              <th scope="col" className="wide-cell">
                Size
              </th>
              <th scope="col" className="wide-cell">
                Frame
              </th>
              <th scope="col" className="wide-cell">
                Year
              </th>
              <th scope="col" className="wide-cell">
                Price
              </th>
              <th scope="col" className="wide-cell">
                Status
              </th>
              <th scope="col">Order</th>
            </tr>
          </thead>
          <tbody>
            {works.map((work, index) => (
              <tr key={work.slug}>
                <td className="wide-cell number">{index + 1}</td>
                <td className="admin-thumb">
                  <img src={work.image.src} alt="" width={88} height={88} loading="lazy" />
                </td>
                <td>
                  <Link to="/admin/$slug" params={{ slug: work.slug }} className="admin-title">
                    {work.title}
                  </Link>
                  <p className="admin-links">
                    <Link to="/admin/$slug" params={{ slug: work.slug }} aria-label={`Edit ${work.title}`}>
                      Edit
                    </Link>
                    <Link
                      to="/works/$slug"
                      params={{ slug: work.slug }}
                      aria-label={`View ${work.title} in the gallery`}
                    >
                      View
                    </Link>
                  </p>
                  {/* The columns that do not fit on a phone. */}
                  <p className="narrow-only">
                    {work.medium}, {formatSize(work)}, {work.year}
                    <br />
                    {work.price || 'No price'}, {statusLabels[work.status].toLowerCase()}
                  </p>
                </td>
                <td className="wide-cell">{work.medium}</td>
                <td className="wide-cell number">{formatSize(work)}</td>
                <td className="wide-cell capitalize">{work.frame}</td>
                <td className="wide-cell number">{work.year}</td>
                <td className="wide-cell number">
                  {work.price || <span className="unset">No price</span>}
                </td>
                <td className="wide-cell">
                  <span className="status" data-status={work.status}>
                    {statusLabels[work.status]}
                  </span>
                </td>
                <td>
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
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
