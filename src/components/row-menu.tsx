import { MoreHorizontalIcon } from '@hugeicons/core-free-icons'
import { useId, useRef, type ReactNode } from 'react'
import { Icon } from './icon'

const GAP = 4
const ROOM_BELOW = 160

/** A “⋯” button that opens a small list of links. The browser closes it on Escape or a click outside. */
export function RowMenu({ label, children }: { label: string; children: ReactNode }) {
  const id = useId()
  const button = useRef<HTMLButtonElement>(null)

  return (
    <>
      <button ref={button} type="button" className="icon-button" popoverTarget={id} aria-label={label} title="More actions">
        <Icon icon={MoreHorizontalIcon} />
      </button>
      <div
        id={id}
        popover="auto"
        className="row-menu"
        onBeforeToggle={(event) => {
          if (event.newState !== 'open' || !button.current) return
          // Page coordinates, so the menu scrolls along with its row.
          const { top, bottom, right } = button.current.getBoundingClientRect()
          const above = bottom + ROOM_BELOW > window.innerHeight
          const { style } = event.currentTarget
          style.top = `${window.scrollY + (above ? top - GAP : bottom + GAP)}px`
          style.right = `${document.documentElement.clientWidth - right}px`
          style.transform = above ? 'translateY(-100%)' : ''
        }}
      >
        {children}
      </div>
    </>
  )
}
