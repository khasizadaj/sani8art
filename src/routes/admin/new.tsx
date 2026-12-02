import { createFileRoute } from '@tanstack/react-router'
import { WorkEditor } from '~/components/work-editor'

export const Route = createFileRoute('/admin/new')({
  component: () => (
    <div className="admin">
      <h1>Add a picture</h1>
      <WorkEditor />
    </div>
  ),
})
