import { createFileRoute } from '@tanstack/react-router'
import { isAdmin } from '~/server/session.server'
import { isImagePrivate, readImage } from '~/server/works.server'

/**
 * Serves uploaded pictures. Every upload gets a new id, so they can be cached for good.
 * Images of hidden and trashed pictures are only for the artist, and are not cached.
 */
export const Route = createFileRoute('/media/$id')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const [bytes, hidden] = await Promise.all([readImage(params.id), isImagePrivate(params.id)])
        if (!bytes || (hidden && !isAdmin())) return new Response('Not found', { status: 404 })
        return new Response(bytes, {
          headers: {
            'Content-Type': 'image/jpeg',
            'Cache-Control': hidden ? 'private, no-store' : 'public, max-age=31536000, immutable',
            'X-Content-Type-Options': 'nosniff',
          },
        })
      },
    },
  },
})
