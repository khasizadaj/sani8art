import { createFileRoute, Link, stripSearchParams } from '@tanstack/react-router'
import { z } from 'zod'
import { CommissionCta } from '~/components/commission-cta'
import { WallControls } from '~/components/wall-controls'
import { WorkGrid } from '~/components/work-grid'
import { listWorks } from '~/functions/works.functions'
import { cellStyle } from '~/lib/cell-style'
import { site } from '~/lib/site'
import { mediums } from '~/lib/work'
import { Route as RootRoute } from '../__root'
import { Route as GalleryRoute } from './route'

const gallerySearch = z.object({
  medium: z.enum(mediums).optional().catch(undefined),
  available: z.boolean().optional().catch(undefined),
  columns: z.union([z.literal(3), z.literal(4)]).default(4).catch(4),
})

export const Route = createFileRoute('/_gallery/')({
  // Public and indexable: render the full document on the server.
  ssr: true,
  validateSearch: gallerySearch,
  search: { middlewares: [stripSearchParams({ columns: 4 })] },
  // Only the filters reach the server. Columns change without a request.
  loaderDeps: ({ search: { medium, available } }) => ({ medium, available }),
  loader: ({ deps }) => listWorks({ data: deps }),
  head: () => ({
    meta: [
      { title: `${site.name}: drawings and paintings` },
      { name: 'description', content: site.tagline },
      { property: 'og:title', content: site.name },
      { property: 'og:description', content: site.tagline },
    ],
  }),
  component: Gallery,
})

function Gallery() {
  const works = Route.useLoaderData()
  const { whatsapp } = RootRoute.useLoaderData()
  const { medium, available, columns } = Route.useSearch()
  const { wall, canEdit } = GalleryRoute.useLoaderData()

  return (
    <>
      <h1 className="intro">{site.tagline}</h1>

      {canEdit && <WallControls wall={wall} />}

      <div className="toolbar">
        <div className="control" role="group" aria-label="Filter pictures">
          {[undefined, ...mediums].map((option) => (
            <Link
              key={option ?? 'all'}
              from={Route.fullPath}
              search={(prev) => ({ ...prev, medium: option })}
              resetScroll={false}
              className="chip"
              data-selected={option === medium}
            >
              {option ?? 'All'}
            </Link>
          ))}
          <Link
            from={Route.fullPath}
            search={(prev) => ({ ...prev, available: available ? undefined : true })}
            resetScroll={false}
            className="chip"
            data-selected={!!available}
          >
            For sale only
          </Link>
        </div>
        <div className="toolbar-view">
          <div className="control wide-only" role="group" aria-label="Columns">
            <span className="control-name">Columns</span>
            {([3, 4] as const).map((count) => (
              <Link
                key={count}
                from={Route.fullPath}
                search={(prev) => ({ ...prev, columns: count })}
                replace
                resetScroll={false}
                className="chip"
                aria-label={`${count} columns`}
                data-selected={count === columns}
              >
                {count}
              </Link>
            ))}
          </div>
        </div>
      </div>

      <h2 className="visually-hidden">Works</h2>
      {works.length > 0 ? (
        <WorkGrid
          works={works}
          whatsapp={whatsapp}
          columns={columns}
          cellStyle={cellStyle(wall)}
          priorityCount={columns * 2}
        />
      ) : (
        <div className="message">
          <p>No pictures match these filters right now.</p>
          <Link to="/" className="button">
            Show all works
          </Link>
        </div>
      )}

      <CommissionCta whatsapp={whatsapp} />
    </>
  )
}
