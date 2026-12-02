import type { CSSProperties } from 'react'
import type { Work } from '~/lib/work'
import { WorkCell } from './work-cell'

export function WorkGrid({
  works,
  whatsapp,
  columns = 4,
  cellStyle,
  priorityCount = 0,
}: {
  works: Work[]
  whatsapp: string | null
  columns?: 3 | 4
  /** Colours for every cell. They win over a picture's own colours. */
  cellStyle?: CSSProperties
  /** How many pictures to load straight away. */
  priorityCount?: number
}) {
  return (
    <ul className="grid" data-columns={columns}>
      {works.map((work, index) => (
        <WorkCell
          key={work.slug}
          work={work}
          whatsapp={whatsapp}
          style={cellStyle}
          priority={index < priorityCount}
        />
      ))}
    </ul>
  )
}
