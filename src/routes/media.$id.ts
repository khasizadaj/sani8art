import { createFileRoute } from '@tanstack/react-router'
import { readImage } from '~/server/works.server'

/** Serves uploaded pictures. Every upload gets a new id, so they can be cached for good. */
export const Route = createFileRoute('/media/$id')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const bytes = await readImage(params.id)
        if (!bytes) return new Response('Not found', { status: 404 })
        return new Response(bytes, {
          headers: {
            'Content-Type': 'image/jpeg',
            'Cache-Control': 'public, max-age=31536000, immutable',
            'X-Content-Type-Options': 'nosniff',
          },
        })
      },
    },
  },
})
