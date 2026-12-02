import { useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { saveWall } from '~/functions/admin.functions'
import { borderColors, borderNames, wallColors, wallNames, type Wall } from '~/lib/cell-style'

/** For the signed-in owner: one colour for every cell, saved for all visitors. */
export function WallControls({ wall }: { wall: Wall }) {
  const router = useRouter()
  const save = useServerFn(saveWall)
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState<string>()

  async function change(colors: Wall) {
    setSaving(true)
    setFailure(undefined)
    try {
      await save({ data: { ...wall, ...colors } })
      await router.invalidate()
    } catch (cause) {
      setFailure(cause instanceof Error ? cause.message : 'The colour could not be saved. Try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="wall-controls" aria-label="Colours for all pictures">
      <p>
        <strong>Override all pictures.</strong> Saved for every visitor. Choose “Off” to show each
        picture’s own colour. Only you can see these controls.
      </p>
      <div className="control" role="group" aria-label="Background for all pictures">
        <span className="control-name">Background</span>
        <button
          type="button"
          className="chip"
          disabled={saving}
          aria-pressed={!wall.background}
          data-selected={!wall.background}
          onClick={() => change({ background: undefined })}
        >
          Off
        </button>
        {wallNames.map((name) => (
          <button
            key={name}
            type="button"
            className="swatch"
            style={{ background: wallColors[name] }}
            disabled={saving}
            aria-label={`${name} background`}
            title={name}
            aria-pressed={name === wall.background}
            data-selected={name === wall.background}
            onClick={() => change({ background: name })}
          />
        ))}
      </div>
      <div className="control" role="group" aria-label="Border for all pictures">
        <span className="control-name">Border</span>
        <button
          type="button"
          className="chip"
          disabled={saving}
          aria-pressed={!wall.border}
          data-selected={!wall.border}
          onClick={() => change({ border: undefined })}
        >
          Off
        </button>
        {borderNames.map((name) => (
          <button
            key={name}
            type="button"
            className="swatch"
            style={{ borderColor: borderColors[name], borderWidth: 5 }}
            disabled={saving}
            aria-label={`${name} border`}
            title={name}
            aria-pressed={name === wall.border}
            data-selected={name === wall.border}
            onClick={() => change({ border: name })}
          />
        ))}
      </div>
      {failure && (
        <p className="error" role="alert">
          {failure}
        </p>
      )}
    </section>
  )
}
