import { createFileRoute } from '@tanstack/react-router'
import { WorkEditor } from '~/components/work-editor'
import { getWork } from '~/functions/works.functions'

export const Route = createFileRoute('/admin/$slug')({
  loader: ({ params }) => getWork({ data: { slug: params.slug } }),
  component: EditWork,
})

function EditWork() {
  const work = Route.useLoaderData()
  return (
    <div className="admin">
      <h1>Edit “{work.title}”</h1>
      <WorkEditor key={work.slug} work={work} />
    </div>
  )
}
