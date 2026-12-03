import { WhatsappIcon } from '@hugeicons/core-free-icons'
import type { CSSProperties } from 'react'
import { Link } from '@tanstack/react-router'
import { cellStyle } from '~/lib/cell-style'
import { buyMessage, whatsappLink } from '~/lib/whatsapp'
import { formatPrice, formatSize, statusLabels, type Work } from '~/lib/work'
import { FramedPicture } from './framed-picture'
import { Icon } from './icon'

/** One cell of the grid: the framed picture centred in a square, its label below. */
export function WorkCell({
  work,
  whatsapp,
  style,
  priority,
}: {
  work: Work
  whatsapp: string | null
  style?: CSSProperties
  priority?: boolean
}) {
  return (
    <li className="cell" style={{ ...cellStyle(work.cell), ...style }}>
      <div className="stage">
        <FramedPicture {...work} priority={priority} />
      </div>
      <div className="label">
        <h3>
          <Link to="/works/$slug" params={{ slug: work.slug }} className="cell-link">
            {work.title}
          </Link>
        </h3>
        <p className="label-meta">
          {work.medium}, {formatSize(work)}
        </p>
        {work.price && <p>{formatPrice(work)}</p>}
        {work.status === 'available' ? (
          <a
            className="label-action"
            href={whatsappLink(whatsapp, buyMessage(work))}
            target="_blank"
            rel="noreferrer"
            aria-label={`Buy ${work.title} on WhatsApp`}
          >
            <Icon icon={WhatsappIcon} />
            Buy
          </a>
        ) : (
          <p className="label-action">{statusLabels[work.status]}</p>
        )}
      </div>
    </li>
  )
}
