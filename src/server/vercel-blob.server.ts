import { del, get, head, list, put } from '@vercel/blob'

/**
 * Nitro KV driver for a private Vercel Blob store, used only for builds on Vercel.
 * The stock unstorage driver reads through the CDN cache and refuses to overwrite.
 * The catalogue is rewritten on every change, so it needs fresh reads and overwrites.
 */
export default function vercelBlobDriver({ base }: { base: string }) {
  const access = 'private'
  const path = (key: string) => `${base}/${key.replaceAll(':', '/')}`

  async function read(key: string) {
    const result = await get(path(key), { access, useCache: false })
    return result?.stream ? new Response(result.stream) : null
  }
  async function write(key: string, value: string | Uint8Array) {
    const body = typeof value === 'string' ? value : Buffer.from(value)
    await put(path(key), body, { access, addRandomSuffix: false, allowOverwrite: true })
  }

  return {
    name: 'vercel-blob-fresh',
    hasItem: (key: string) =>
      head(path(key)).then(
        () => true,
        () => false,
      ),
    getItem: async (key: string) => (await (await read(key))?.text()) ?? null,
    getItemRaw: async (key: string) => (await (await read(key))?.arrayBuffer()) ?? null,
    setItem: write,
    setItemRaw: write,
    removeItem: (key: string) => del(path(key)),
    async getKeys() {
      const keys: string[] = []
      let cursor: string | undefined
      do {
        const page = await list({ prefix: `${base}/`, cursor })
        keys.push(...page.blobs.map((blob) => blob.pathname.slice(base.length + 1)))
        cursor = page.cursor
      } while (cursor)
      return keys
    },
  }
}
