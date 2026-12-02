import type { Hex } from '~/lib/cell-style'

/** Pick one of the gallery colours, any other colour, or none to follow the gallery. */
export function ColorField({
  label,
  presets,
  value,
  onChange,
}: {
  label: string
  presets: Record<string, Hex>
  value: Hex | undefined
  onChange: (value: Hex | undefined) => void
}) {
  const [fallback = '#ffffff'] = Object.values(presets)
  return (
    <fieldset className="field">
      <legend>{label}</legend>
      <div className="control">
        <button
          type="button"
          className="chip"
          aria-pressed={!value}
          data-selected={!value}
          onClick={() => onChange(undefined)}
        >
          Same as gallery
        </button>
        {Object.entries(presets).map(([name, hex]) => (
          <button
            key={name}
            type="button"
            className="swatch"
            style={{ background: hex }}
            aria-label={name}
            title={name}
            aria-pressed={hex === value}
            data-selected={hex === value}
            onClick={() => onChange(hex)}
          />
        ))}
        <label className="custom-color">
          <input
            type="color"
            value={value ?? fallback}
            onChange={(event) => onChange(event.target.value as Hex)}
          />
          Other
        </label>
      </div>
    </fieldset>
  )
}
