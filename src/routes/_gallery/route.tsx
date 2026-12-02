import { createFileRoute, Outlet } from '@tanstack/react-router'
import { getWall } from '~/functions/works.functions'

// Shared by the grid and the picture pages, so the saved override applies to both.
export const Route = createFileRoute('/_gallery')({
  loader: () => getWall(),
  component: Outlet,
})
