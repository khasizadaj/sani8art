import { ArrowDown02Icon, ArrowUp02Icon, ViewIcon, ViewOffIcon } from '@hugeicons/core-free-icons'
import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { z } from 'zod'
import { Icon } from '~/components/icon'
import { RowMenu } from '~/components/row-menu'
import { hideWork, listAllWorks, listTrash, reorderWork, signOut } from '~/functions/admin.functions'
import { formatPrice, formatSize, slugSchema, statuses, statusLabels, TRASH_DAYS } from '~/lib/work'

export const Route = createFileRoute('/admin/')({
  validateSearch: z.object({
    saved: slugSchema.optional().catch(undefined),
    trashed: slugSchema.optional().catch(undefined),
  }),
  loader: async () => {
    const [works, trash] = await Promise.all([listAllWorks(), listTrash()])
    return { works, trash }
  },
  component: AdminList,
})

function AdminList() {
  const { works, trash } = Route.useLoaderData()
  const { saved, trashed } = Route.useSearch()
  const router = useRouter()
  const reorder = useServerFn(reorderWork)
  const hide = useServerFn(hideWork)
  const leave = useServerFn(signOut)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string>()
  const savedWork = works.find((work) => work.slug === saved)
  const trashedWork = trash.find((work) => work.slug === trashed)

  const hiddenCount = works.filter((work) => work.hidden).length

  async function change(action: () => Promise<unknown>) {
    setBusy(true)
    setFailure(undefined)
    try {
      await action()
      await router.invalidate()
    } catch (cause) {
      setFailure(cause instanceof Error ? cause.message : 'The change could not be saved. Try again.')
    }
    setBusy(false)
  }

  const move = (slug: string, by: -1 | 1) => change(() => reorder({ data: { slug, by } }))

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
            {hiddenCount > 0 && ` (${hiddenCount} hidden from visitors)`}
          </p>
        </div>
        <div className="actions">
          <Link to="/admin/new" className="button">
            Add a picture
          </Link>
          <Link to="/admin/trash" className="button button-quiet">
            Trash ({trash.length})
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
          {savedWork.hidden ? (
            'It is hidden from visitors.'
          ) : (
            <Link to="/works/$slug" params={{ slug: savedWork.slug }}>
              See it in the gallery
            </Link>
          )}
        </p>
      )}
      {trashedWork && (
        <p className="notice" role="status">
          “{trashedWork.title}” is in the trash and will be deleted in {TRASH_DAYS} days.{' '}
          <Link to="/admin/trash">Open the trash to restore it</Link>
        </p>
      )}
      {failure && (
        <p className="error" role="alert">
          {failure}
        </p>
      )}

      {works.length === 0 ? (
        <p>The gallery is empty. Add a picture to open it.</p>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th scope="col">Order</th>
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
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {works.map((work, index) => (
              <tr key={work.slug} data-hidden={work.hidden || undefined}>
                <td>
                  <div className="admin-move">
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Move ${work.title} earlier`}
                      disabled={busy || index === 0}
                      onClick={() => move(work.slug, -1)}
                    >
                      <Icon icon={ArrowUp02Icon} />
                    </button>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Move ${work.title} later`}
                      disabled={busy || index === works.length - 1}
                      onClick={() => move(work.slug, 1)}
                    >
                      <Icon icon={ArrowDown02Icon} />
                    </button>
                  </div>
                </td>
                <td className="wide-cell number">{index + 1}</td>
                <td className="admin-thumb">
                  <img src={work.image.src} alt="" width={88} height={88} loading="lazy" />
                </td>
                <td>
                  <Link to="/admin/$slug" params={{ slug: work.slug }} className="admin-title">
                    {work.title}
                  </Link>
                  {work.hidden && <span className="hidden-tag">Hidden</span>}
                  {/* The columns that do not fit on a phone. */}
                  <p className="narrow-only">
                    {work.medium}, {formatSize(work)}, {work.year}
                    <br />
                    {formatPrice(work) || 'No price'}, {statusLabels[work.status].toLowerCase()}
                  </p>
                </td>
                <td className="wide-cell">{work.medium}</td>
                <td className="wide-cell number">{formatSize(work)}</td>
                <td className="wide-cell capitalize">{work.frame}</td>
                <td className="wide-cell number">{work.year}</td>
                <td className="wide-cell number">
                  {formatPrice(work) || <span className="unset">No price</span>}
                </td>
                <td className="wide-cell">
                  <span className="status" data-status={work.status}>
                    {statusLabels[work.status]}
                  </span>
                </td>
                <td>
                  <div className="admin-actions">
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={work.hidden ? `Show ${work.title} to visitors` : `Hide ${work.title} from visitors`}
                      title={work.hidden ? 'Hidden. Show to visitors' : 'Visible. Hide from visitors'}
                      disabled={busy}
                      onClick={() => change(() => hide({ data: { slug: work.slug, hidden: !work.hidden } }))}
                    >
                      <Icon icon={work.hidden ? ViewOffIcon : ViewIcon} />
                    </button>
                    <RowMenu label={`More actions for ${work.title}`}>
                      <Link to="/admin/$slug" params={{ slug: work.slug }}>
                        Edit
                      </Link>
                      {!work.hidden && (
                        <Link to="/works/$slug" params={{ slug: work.slug }}>
                          View
                        </Link>
                      )}
                      <Link to="/admin/new" search={{ from: work.slug }}>
                        Duplicate
                      </Link>
                    </RowMenu>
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
