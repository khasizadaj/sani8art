import { defineTask } from 'nitro/task'
import { purgeTrash } from './works.server'

/** Scheduled in `vite.config.ts`. Safe to run at any time: it only removes expired pictures. */
export default defineTask({
  meta: { description: 'Delete pictures that have been in the trash for 30 days' },
  run: async () => ({ result: { deleted: await purgeTrash() } }),
})
