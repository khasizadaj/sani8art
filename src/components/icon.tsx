import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'

/** A Hugeicons icon (hugeicons.com), sized in CSS. Decorative: the text or label next to it says what it means. */
export function Icon({ icon }: { icon: IconSvgElement }) {
  return <HugeiconsIcon icon={icon} className="icon" strokeWidth={2} aria-hidden="true" />
}
