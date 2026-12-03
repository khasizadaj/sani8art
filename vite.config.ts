import { fileURLToPath } from 'node:url'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import { nitro } from 'nitro/vite'
import { defineConfig, loadEnv } from 'vite'

const onVercel = !!process.env.VERCEL || process.env.NITRO_PRESET === 'vercel'

export default defineConfig(({ mode, command }) => {
  // `vite dev` does not put .env values on process.env, where the server reads them.
  // In production they come from the host (or `pnpm start`, which reads .env).
  if (command === 'serve') {
    for (const [key, value] of Object.entries(loadEnv(mode, process.cwd(), ''))) {
      process.env[key] ??= value
    }
  }

  return {
    resolve: { tsconfigPaths: true },
    plugins: [
      tanstackStart(),
      nitro({
        // The deployment target is picked by NITRO_PRESET (or detected on the
        // host). Application code never refers to it.
        //
        // Pictures and their details live in this key-value store: a folder on disk
        // by default, a private Blob store on Vercel, which has no permanent disk.
        kv: {
          saniart: onVercel
            ? {
                driver: fileURLToPath(new URL('./src/server/vercel-blob.server.ts', import.meta.url)),
                base: 'saniart',
              }
            : { driver: 'fs', base: './.data/saniart' },
        },
        // Empties expired pictures from the trash every night. A timer inside the server by
        // default, a cron job on Vercel.
        experimental: { tasks: true },
        tasks: {
          'trash:purge': {
            handler: fileURLToPath(new URL('./src/server/purge-trash.task.ts', import.meta.url)),
          },
        },
        scheduledTasks: { '0 3 * * *': 'trash:purge' },
        // Same region as the Blob store (Frankfurt).
        vercel: { functions: { regions: ['fra1'] } },
      }),
      viteReact(),
    ],
  }
})
