import { createFileRoute, Link } from '@tanstack/react-router'
import { Breadcrumbs } from '~/components/breadcrumbs'
import { WorkEditor } from '~/components/work-editor'
import { getWorkToEdit } from '~/functions/admin.functions'

export const Route = createFileRoute('/admin/$slug')({
  loader: ({ params }) => getWorkToEdit({ data: { slug: params.slug } }),
  component: EditWork,
})

function EditWork() {
  const work = Route.useLoaderData()
  return (
    <div className="admin">
      <Breadcrumbs current={work.title}>
        <Link to="/admin">Pictures</Link>
      </Breadcrumbs>
      <h1>Edit “{work.title}”</h1>
      <WorkEditor key={work.slug} work={work} />
    </div>
  )
}
