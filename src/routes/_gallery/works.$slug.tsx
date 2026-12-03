import { PencilEdit02Icon, WhatsappIcon } from '@hugeicons/core-free-icons'
import { Await, createFileRoute, Link } from '@tanstack/react-router'
import { Suspense } from 'react'
import { Breadcrumbs } from '~/components/breadcrumbs'
import { CommissionCta } from '~/components/commission-cta'
import { FramedPicture } from '~/components/framed-picture'
import { Icon } from '~/components/icon'
import { WorkGrid } from '~/components/work-grid'
import { getRelatedWorks, getWork } from '~/functions/works.functions'
import { cellStyle } from '~/lib/cell-style'
import { site } from '~/lib/site'
import { buyMessage, whatsappLink } from '~/lib/whatsapp'
import { formatPrice, formatSize, statusLabels } from '~/lib/work'
import { Route as RootRoute } from '../__root'
import { Route as GalleryRoute } from './route'

export const Route = createFileRoute('/_gallery/works/$slug')({
  // Public and shared as links: the picture and its details must be in the HTML.
  ssr: true,
  loader: async ({ params }) => {
    // Not awaited on purpose. The page is sent as soon as the picture is ready and
    // the related works stream into the same response.
    const related = getRelatedWorks({ data: { slug: params.slug } })
    related.catch(() => {}) // a missing picture is reported by getWork below
    const work = await getWork({ data: { slug: params.slug } })
    return { work, related }
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {}
    const { work } = loaderData
    const description = work.description || `${work.medium}, ${formatSize(work)}, ${work.year}.`
    return {
      meta: [
        { title: `${work.title} | ${site.name}` },
        { name: 'description', content: description },
        { property: 'og:title', content: work.title },
        { property: 'og:description', content: description },
      ],
    }
  },
  component: WorkPage,
})

function WorkPage() {
  const { work, related } = Route.useLoaderData()
  const { whatsapp, signedIn } = RootRoute.useLoaderData()
  const { wall } = GalleryRoute.useLoaderData()
  const override = cellStyle(wall)

  return (
    <>
      <div className="work-top">
        <Breadcrumbs current={work.title}>
          <Link to="/">Gallery</Link>
          <Link to="/" search={{ medium: work.medium }}>
            {work.medium}
          </Link>
        </Breadcrumbs>
        {signedIn && (
          <Link to="/admin/$slug" params={{ slug: work.slug }} className="button button-quiet">
            <Icon icon={PencilEdit02Icon} />
            Edit picture
          </Link>
        )}
      </div>
      <article className="work">
        <div className="cell work-stage" style={{ ...cellStyle(work.cell), ...override }}>
          <div className="stage">
            <FramedPicture {...work} priority />
          </div>
        </div>
        <div className="work-details">
          <h1>{work.title}</h1>
          {work.description && <p className="work-description">{work.description}</p>}
          <dl>
            <dt>Medium</dt>
            <dd>{work.medium}</dd>
            <dt>Size</dt>
            <dd>{formatSize(work)}</dd>
            <dt>Frame</dt>
            <dd className="capitalize">{work.frame}</dd>
            <dt>Year</dt>
            <dd>{work.year}</dd>
            <dt>Status</dt>
            <dd>{statusLabels[work.status]}</dd>
            {work.price && (
              <>
                <dt>Price</dt>
                <dd>{formatPrice(work)}</dd>
              </>
            )}
          </dl>
          <div className="actions">
            {work.status === 'available' ? (
              <a
                className="button"
                href={whatsappLink(whatsapp, buyMessage(work))}
                target="_blank"
                rel="noreferrer"
              >
                <Icon icon={WhatsappIcon} />
                Buy on WhatsApp
              </a>
            ) : (
              <Link to="/commission" search={{ like: work.slug }} className="button">
                Commission one like this
              </Link>
            )}
          </div>
        </div>
      </article>

      <section className="related" aria-labelledby="related-title">
        <h2 id="related-title">More works</h2>
        <Suspense fallback={<p className="loading">Loading more works…</p>}>
          <Await promise={related}>
            {(works) => <WorkGrid works={works} whatsapp={whatsapp} cellStyle={override} />}
          </Await>
        </Suspense>
      </section>

      <CommissionCta whatsapp={whatsapp} />
    </>
  )
}
