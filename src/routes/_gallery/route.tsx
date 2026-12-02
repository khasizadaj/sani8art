import { createFileRoute, Outlet, retainSearchParams } from '@tanstack/react-router'
import { z } from 'zod'
import { borderNames, wallNames } from '~/lib/cell-style'

// Shared by the grid and the picture pages, so a chosen wall follows the visitor.
const wallSearch = z.object({
  wall: z.enum(wallNames).optional().catch(undefined),
  border: z.enum(borderNames).optional().catch(undefined),
})

export const Route = createFileRoute('/_gallery')({
  validateSearch: wallSearch,
  search: { middlewares: [retainSearchParams(['wall', 'border'])] },
  component: Outlet,
})
