import type { CSSProperties } from 'react'

/**
 * Colour utilities for the grid cells.
 *
 * Cells read three CSS variables (--cell-bg, --cell-fg, --cell-border). These functions
 * return those variables as a style, for a single cell or for a whole grid:
 *
 *   <WorkGrid cellStyle={cellStyle({ background: 'ash', border: '#e6001a' })} />
 *   <div className="cell" style={cellBorder('red')} />
 */

/** The first colour of each list is the default and matches src/styles.css. */
export const wallColors = {
  white: '#ffffff',
  mist: '#eeeeee',
  ash: '#bdbdbd',
  red: '#e6001a',
  black: '#000000',
} as const

export const borderColors = {
  red: '#e6001a',
  black: '#000000',
  smoke: '#767676',
  ash: '#c4c4c4',
} as const

export type WallName = keyof typeof wallColors
export type BorderName = keyof typeof borderColors
export type Hex = `#${string}`

/** The owner's override for every cell. Anything left out follows each picture's own colour. */
export type Wall = { background?: WallName | undefined; border?: BorderName | undefined }

export const wallNames = Object.keys(wallColors) as [WallName, ...WallName[]]
export const borderNames = Object.keys(borderColors) as [BorderName, ...BorderName[]]

export const hexPattern = /^#[0-9a-f]{6}$/i

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const darkText = '#000000'
const lightText = '#ffffff'

/** Dark or light text, whichever has more contrast on the given background. */
export function readableTextOn(background: string): typeof darkText | typeof lightText {
  const l = luminance(background) + 0.05
  const light = (luminance(lightText) + 0.05) / l
  const dark = l / (luminance(darkText) + 0.05)
  return dark > light ? darkText : lightText
}

/** Change the background colour of a cell. The caption colour follows along. */
export function cellBackground(color: WallName | Hex): CSSProperties {
  const hex = color in wallColors ? wallColors[color as WallName] : color
  if (!hexPattern.test(hex)) return {}
  return { '--cell-bg': hex, '--cell-fg': readableTextOn(hex) } as CSSProperties
}

/** Change the border colour of a cell. */
export function cellBorder(color: BorderName | Hex): CSSProperties {
  const hex = color in borderColors ? borderColors[color as BorderName] : color
  if (!hexPattern.test(hex)) return {}
  return { '--cell-border': hex } as CSSProperties
}

/** Change both. Anything left out keeps its current colour. */
export function cellStyle(colors: {
  background?: WallName | Hex | undefined
  border?: BorderName | Hex | undefined
}): CSSProperties {
  return {
    ...(colors.background && cellBackground(colors.background)),
    ...(colors.border && cellBorder(colors.border)),
  }
}
