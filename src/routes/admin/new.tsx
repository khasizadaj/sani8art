import { createFileRoute, Link } from '@tanstack/react-router'
import { z } from 'zod'
import { Breadcrumbs } from '~/components/breadcrumbs'
import { WorkEditor } from '~/components/work-editor'
import { getWorkToEdit } from '~/functions/admin.functions'
import { slugSchema } from '~/lib/work'

export const Route = createFileRoute('/admin/new')({
  // `from` is the picture to duplicate.
  validateSearch: z.object({ from: slugSchema.optional().catch(undefined) }),
  loaderDeps: ({ search: { from } }) => ({ from }),
  loader: async ({ deps: { from } }) => ({
    original: from ? await getWorkToEdit({ data: { slug: from } }) : undefined,
  }),
  component: NewWork,
})

function NewWork() {
  const { original } = Route.useLoaderData()
  return (
    <div className="admin">
      <Breadcrumbs current="Add a picture">
        <Link to="/admin">Pictures</Link>
      </Breadcrumbs>
      <h1>Add a picture</h1>
      {original && (
        <p className="admin-summary">
          Filled in from “{original.title}”, image included. Nothing is saved until you add it.
        </p>
      )}
      <WorkEditor key={original?.slug} original={original} />
    </div>
  )
}
