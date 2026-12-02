import { useState, type DragEvent } from 'react'
import { prepareImage, type PreparedImage } from '~/lib/prepare-image'

export function ImagePicker({
  hasImage,
  error,
  onPick,
}: {
  hasImage: boolean
  error?: string
  onPick: (image: PreparedImage) => void
}) {
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [failure, setFailure] = useState<string>()
  const message = failure ?? error

  async function pick(file: File | undefined) {
    if (!file) return
    setBusy(true)
    setFailure(undefined)
    try {
      onPick(await prepareImage(file))
    } catch (cause) {
      setFailure(cause instanceof Error ? cause.message : 'This image could not be opened.')
    } finally {
      setBusy(false)
    }
  }

  function drop(event: DragEvent) {
    event.preventDefault()
    setDragging(false)
    void pick(event.dataTransfer.files[0])
  }

  return (
    <div className="field">
      <label
        className="dropzone"
        data-dragging={dragging}
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={drop}
      >
        <input
          type="file"
          name="image"
          accept="image/*"
          className="visually-hidden"
          aria-describedby={message ? 'image-error' : undefined}
          aria-invalid={!!message}
          onChange={(event) => {
            void pick(event.target.files?.[0])
            event.target.value = '' // so the same file can be picked again
          }}
        />
        <strong>{busy ? 'Preparing image…' : hasImage ? 'Replace the image' : 'Choose an image'}</strong>
        <span className="hint">
          Or drop it here. Photograph only the picture: the frame is added for you.
        </span>
      </label>
      {message && (
        <p className="error" id="image-error" role="alert">
          {message}
        </p>
      )}
    </div>
  )
}
