import { getRouteApi, Link, useBlocker, useNavigate, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { removeWork, saveWork } from '~/functions/admin.functions'
import { borderColors, cellStyle, wallColors } from '~/lib/cell-style'
import { prepareImage } from '~/lib/prepare-image'
import {
  currencies,
  currencySymbol,
  fieldErrors,
  formatPrice,
  formatSize,
  frames,
  mediums,
  statuses,
  statusLabels,
  TRASH_DAYS,
  workDetailsSchema,
  type Work,
  type WorkDetails,
  type WorkImage,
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
      currency: currencies[0],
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

function toDuplicate(original: Work): Draft {
  return { ...toDraft(original), title: `${original.title.slice(0, 113)} (copy)` }
}

/** A duplicate gets an image file of its own, so deleting one picture never affects the other. */
async function copyImage({ src }: WorkImage): Promise<Blob> {
  const response = await fetch(src)
  if (!response.ok) throw new Error('The image could not be copied. Choose an image instead.')
  const blob = await response.blob()
  // Uploaded pictures are already prepared. The samples are WebP and still need converting.
  return blob.type === 'image/jpeg' ? blob : (await prepareImage(blob)).blob
}

/**
 * Adds a picture, or edits one when `work` is given, with a live preview of its cell.
 * A new picture starts out as a copy of `original`, if there is one.
 */
export function WorkEditor({ work, original }: { work?: Work; original?: Work }) {
  const router = useRouter()
  const { wall } = adminRoute.useLoaderData()
  const navigate = useNavigate()
  const save = useServerFn(saveWork)
  const remove = useServerFn(removeWork)

  const [draft, setDraft] = useState(() => (original ? toDuplicate(original) : toDraft(work)))
  const [newImage, setNewImage] = useState<{ blob: Blob; src: string; width: number; height: number }>()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [failure, setFailure] = useState<string>()
  const [busy, setBusy] = useState<'saving' | 'deleting'>()
  const unsaved = useRef(false)

  useBlocker({
    shouldBlockFn: () => unsaved.current && !window.confirm('Leave without saving your changes?'),
    enableBeforeUnload: () => unsaved.current,
  })

  const previewUrl = newImage?.src
  useEffect(() => () => void (previewUrl && URL.revokeObjectURL(previewUrl)), [previewUrl])

  const image = newImage ?? work?.image ?? original?.image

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

  async function finish(search: { saved?: string; trashed?: string }) {
    unsaved.current = false
    await router.invalidate()
    await navigate({ to: '/admin', search })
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
    setBusy('saving')
    try {
      const upload = newImage?.blob ?? (original && (await copyImage(original.image)))
      if (upload) body.set('image', new File([upload], 'picture.jpg', { type: 'image/jpeg' }))
      const saved = await save({ data: body })
      await finish({ saved: saved.slug })
    } catch (cause) {
      setFailure(cause instanceof Error ? cause.message : 'The picture could not be saved. Try again.')
      setBusy(undefined)
    }
  }

  async function moveToTrash() {
    if (!work) return
    setBusy('deleting')
    setFailure(undefined)
    try {
      await remove({ data: { slug: work.slug } })
      await finish({ trashed: work.slug })
    } catch (cause) {
      setFailure(cause instanceof Error ? cause.message : 'The picture could not be moved to the trash. Try again.')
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
            {draft.price && <p>{formatPrice({ ...draft, price: draft.price.trim() })}</p>}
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

        <div className="field-row price-row">
          <Field
            label="Price (optional)"
            hint="Just the number, such as 450. Leave empty to agree it on WhatsApp."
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
          <Field label="Currency">
            {(props) => (
              <select
                {...props}
                value={draft.currency ?? currencies[0]}
                onChange={(event) => set('currency', event.target.value as Draft['currency'])}
              >
                {currencies.map((currency) => (
                  <option key={currency} value={currency}>
                    {currency} ({currencySymbol(currency)})
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>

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
            <button type="button" className="text-button" disabled={!!busy} onClick={moveToTrash}>
              {busy === 'deleting' ? 'Moving to trash…' : 'Move to trash'}
            </button>
            <p>Hides the picture from the gallery. You can restore it for {TRASH_DAYS} days.</p>
          </div>
        )}
      </div>
    </form>
  )
}
