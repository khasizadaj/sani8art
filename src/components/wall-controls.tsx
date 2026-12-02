import { Link } from '@tanstack/react-router'
import { borderColors, borderNames, wallColors, wallNames } from '~/lib/cell-style'

const [defaultWall] = wallNames
const [defaultBorder] = borderNames

/** Lets visitors try the pictures on another wall. The choice lives in the URL. */
export function WallControls({ wall, border }: { wall?: string; border?: string }) {
  return (
    <>
      <div className="control" role="group" aria-label="Wall colour">
        <span className="control-name">Wall</span>
        {wallNames.map((name) => (
          <Link
            key={name}
            to="."
            search={(prev) => ({ ...prev, wall: name === defaultWall ? undefined : name })}
            replace
            resetScroll={false}
            className="swatch"
            style={{ background: wallColors[name] }}
            aria-label={`${name} wall`}
            title={name}
            data-selected={name === (wall ?? defaultWall)}
          />
        ))}
      </div>
      <div className="control" role="group" aria-label="Border colour">
        <span className="control-name">Border</span>
        {borderNames.map((name) => (
          <Link
            key={name}
            to="."
            search={(prev) => ({ ...prev, border: name === defaultBorder ? undefined : name })}
            replace
            resetScroll={false}
            className="swatch"
            style={{ borderColor: borderColors[name], borderWidth: 5 }}
            aria-label={`${name} border`}
            title={name}
            data-selected={name === (border ?? defaultBorder)}
          />
        ))}
      </div>
    </>
  )
}
