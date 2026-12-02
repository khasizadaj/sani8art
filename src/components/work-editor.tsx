import { getRouteApi, Link, useBlocker, useNavigate, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { removeWork, saveWork } from '~/functions/admin.functions'
import { borderColors, cellStyle, wallColors } from '~/lib/cell-style'
import {
  fieldErrors,
  formatSize,
  frames,
  mediums,
  statuses,
  statusLabels,
  workDetailsSchema,
  type Work,
  type WorkDetails,
} from '~/lib/work'
import { ColorField } from './color-field'
import { Field } from './field'
import { FramedPicture } from './framed-picture'
import { ImagePicker } from './image-picker'

const adminRoute = getRouteApi('/admin')

/** Number inputs hold text while being edited, so that they can be empty. */
type Draft = Omit<WorkDetails, 'year' | 'widthCm' | 'heightCm'> & {
  year: string
  widthCm: string
  heightCm: string
}

function toDraft(work: Work | undefined): Draft {
  if (!work) {
    return {
      title: '',
      year: String(new Date().getFullYear()),
      medium: 'Ink',
      widthCm: '',
      heightCm: '',
      frame: 'oak',
      status: 'available',
      price: '',
      description: '',
      alt: '',
      cell: {},
    }
  }
  const { slug: _slug, image: _image, ...details } = work
  return {
    ...details,
    year: String(work.year),
    widthCm: String(work.widthCm),
    heightCm: String(work.heightCm),
  }
}

const toNumber = (text: string) => (text.trim() ? Number(text.replace(',', '.')) : undefined)

/** Adds a picture, or edits one when `work` is given, with a live preview of its cell. */
export function WorkEditor({ work }: { work?: Work }) {
  const router = useRouter()
  const { wall } = adminRoute.useLoaderData()
  const navigate = useNavigate()
  const save = useServerFn(saveWork)
  const remove = useServerFn(removeWork)

  const [draft, setDraft] = useState(() => toDraft(work))
  const [newImage, setNewImage] = useState<{ blob: Blob; src: string; width: number; height: number }>()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [failure, setFailure] = useState<string>()
  const [busy, setBusy] = useState<'saving' | 'deleting'>()
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const unsaved = useRef(false)

  useBlocker({
    shouldBlockFn: () => unsaved.current && !window.confirm('Leave without saving your changes?'),
    enableBeforeUnload: () => unsaved.current,
  })

  const previewUrl = newImage?.src
  useEffect(() => () => void (previewUrl && URL.revokeObjectURL(previewUrl)), [previewUrl])

  const image = newImage ?? work?.image

  function touch(field: string) {
    unsaved.current = true
    setErrors(({ [field]: _fixed, ...rest }) => rest)
  }

  function set<Key extends keyof Draft>(key: Key, value: Draft[Key]) {
    touch(key)
    setDraft((current) => ({ ...current, [key]: value }))
  }

  function setCell(colors: Draft['cell']) {
    touch('cell')
    setDraft((current) => ({ ...current, cell: { ...current.cell, ...colors } }))
  }

  async function finish(saved?: string) {
    unsaved.current = false
    await router.invalidate()
    await navigate({ to: '/admin', search: { saved } })
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const parsed = workDetailsSchema.safeParse({
      ...draft,
      year: toNumber(draft.year),
      widthCm: toNumber(draft.widthCm),
      heightCm: toNumber(draft.heightCm),
    })
    const found = {
      ...(image ? {} : { image: 'Choose an image first' }),
      ...(parsed.success ? {} : fieldErrors(parsed.error)),
    }
    setErrors(found)
    setFailure(undefined)
    const [firstInvalid] = Object.keys(found)
    if (firstInvalid || !parsed.success) {
      form.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus()
      return
    }

    const body = new FormData()
    body.set('details', JSON.stringify(parsed.data))
    if (work) body.set('slug', work.slug)
    if (newImage) body.set('image', new File([newImage.blob], 'picture.jpg', { type: 'image/jpeg' }))
    setBusy('saving')
    try {
      const saved = await save({ data: body })
      await finish(saved.slug)
    } catch (cause) {
      setFailure(cause instanceof Error ? cause.message : 'The picture could not be saved. Try again.')
      setBusy(undefined)
    }
  }

  async function confirmDelete() {
    if (!work) return
    setBusy('deleting')
    setFailure(undefined)
    try {
      await remove({ data: { slug: work.slug } })
      await finish()
    } catch (cause) {
      setFailure(cause instanceof Error ? cause.message : 'The picture could not be deleted. Try again.')
      setBusy(undefined)
    }
  }

  return (
    <form className="editor" onSubmit={submit} noValidate>
      <div className="editor-preview">
        <div className="cell" style={cellStyle(draft.cell)}>
          <div className="stage">
            {image ? (
              <FramedPicture
                image={image}
                alt={draft.alt || 'Preview'}
                frame={draft.frame}
                medium={draft.medium}
                priority
              />
            ) : (
              <div className="frame frame-empty" data-frame={draft.frame} />
            )}
          </div>
          <div className="label">
            <h3>{draft.title || 'Untitled'}</h3>
            <p className="label-meta">
              {draft.medium}
              {draft.widthCm && draft.heightCm && `, ${formatSize({
                widthCm: toNumber(draft.widthCm) ?? 0,
                heightCm: toNumber(draft.heightCm) ?? 0,
              })}`}
            </p>
            {draft.price && <p>{draft.price}</p>}
            <p className="label-action">{statusLabels[draft.status]}</p>
          </div>
        </div>
      </div>

      <div className="editor-fields">
        <ImagePicker
          hasImage={!!image}
          error={errors.image}
          onPick={({ blob, width, height }) => {
            touch('image')
            setNewImage({ blob, width, height, src: URL.createObjectURL(blob) })
          }}
        />

        <ColorField
          label="Background colour"
          presets={wallColors}
          value={draft.cell.background}
          onChange={(background) => setCell({ background })}
        />
        <ColorField
          label="Border colour"
          presets={borderColors}
          value={draft.cell.border}
          onChange={(border) => setCell({ border })}
        />
        {(wall.background || wall.border) && (
          <p className="override-note">
            An override for all pictures is on, so the gallery will not show this picture’s own{' '}
            {[wall.background && 'background', wall.border && 'border'].filter(Boolean).join(' or ')}{' '}
            colour. Turn it off above the pictures on the Works page.
          </p>
        )}

        <Field label="Title" error={errors.title}>
          {(props) => (
            <input
              {...props}
              name="title"
              value={draft.title}
              onChange={(event) => set('title', event.target.value)}
            />
          )}
        </Field>

        <div className="field-row">
          {(
            [
              ['widthCm', 'Width, cm'],
              ['heightCm', 'Height, cm'],
              ['year', 'Year'],
            ] as const
          ).map(([name, label]) => (
            <Field key={name} label={label} error={errors[name]}>
              {(props) => (
                <input
                  {...props}
                  name={name}
                  inputMode={name === 'year' ? 'numeric' : 'decimal'}
                  value={draft[name]}
                  onChange={(event) => set(name, event.target.value)}
                />
              )}
            </Field>
          ))}
        </div>

        <div className="field-row">
          <Field label="Medium">
            {(props) => (
              <select
                {...props}
                value={draft.medium}
                onChange={(event) => set('medium', event.target.value as Draft['medium'])}
              >
                {mediums.map((medium) => (
                  <option key={medium}>{medium}</option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Frame">
            {(props) => (
              <select
                {...props}
                className="capitalize"
                value={draft.frame}
                onChange={(event) => set('frame', event.target.value as Draft['frame'])}
              >
                {frames.map((frame) => (
                  <option key={frame}>{frame}</option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Status">
            {(props) => (
              <select
                {...props}
                value={draft.status}
                onChange={(event) => set('status', event.target.value as Draft['status'])}
              >
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {statusLabels[status]}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>

        <Field
          label="Price (optional)"
          hint="Shown exactly as typed, such as €450. Leave empty to agree it on WhatsApp."
          error={errors.price}
        >
          {(props) => (
            <input
              {...props}
              name="price"
              value={draft.price}
              onChange={(event) => set('price', event.target.value)}
            />
          )}
        </Field>

        <Field label="Description (optional)" error={errors.description}>
          {(props) => (
            <textarea
              {...props}
              name="description"
              rows={4}
              value={draft.description}
              onChange={(event) => set('description', event.target.value)}
            />
          )}
        </Field>

        <Field
          label="What the picture shows"
          hint="One plain sentence, read aloud to visitors who cannot see the picture."
          error={errors.alt}
        >
          {(props) => (
            <input
              {...props}
              name="alt"
              value={draft.alt}
              onChange={(event) => set('alt', event.target.value)}
            />
          )}
        </Field>

        {failure && (
          <p className="error" role="alert">
            {failure}
          </p>
        )}

        <div className="actions">
          <button className="button" disabled={!!busy}>
            {busy === 'saving' ? 'Saving…' : work ? 'Save changes' : 'Add picture'}
          </button>
          <Link to="/admin" className="button button-quiet">
            Cancel
          </Link>
        </div>

        {work && (
          <div className="delete">
            {confirmingDelete ? (
              <>
                <p>Delete “{work.title}” and its image? This cannot be undone.</p>
                <div className="actions">
                  <button
                    type="button"
                    className="button"
                    disabled={!!busy}
                    onClick={confirmDelete}
                  >
                    {busy === 'deleting' ? 'Deleting…' : 'Delete picture'}
                  </button>
                  <button
                    type="button"
                    className="button button-quiet"
                    disabled={!!busy}
                    onClick={() => setConfirmingDelete(false)}
                  >
                    Keep it
                  </button>
                </div>
              </>
            ) : (
              <button type="button" className="text-button" onClick={() => setConfirmingDelete(true)}>
                Delete picture
              </button>
            )}
          </div>
        )}
      </div>
    </form>
  )
}
