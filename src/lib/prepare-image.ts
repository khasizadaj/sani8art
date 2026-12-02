const MAX_SIDE = 2000
const MAX_BYTES = 4 * 1024 * 1024

export type PreparedImage = { blob: Blob; width: number; height: number }

/**
 * Turns a photo straight from a phone into a web-sized JPEG, in the browser. This keeps
 * uploads small and drops the metadata, including where the photo was taken.
 */
export async function prepareImage(file: File): Promise<PreparedImage> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('This file could not be opened as an image. Try a JPEG, PNG or WebP file.')
  })
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('This browser cannot process images.')
  context.fillStyle = '#ffffff' // JPEG has no transparency
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.imageSmoothingQuality = 'high'
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  for (const quality of [0.88, 0.75, 0.6]) {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', quality),
    )
    if (blob && blob.size <= MAX_BYTES) return { blob, width: canvas.width, height: canvas.height }
  }
  throw new Error('This image is too detailed to upload. Try a smaller version of it.')
}
