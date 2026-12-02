import type { CSSProperties } from 'react'
import type { Frame, Medium, WorkImage } from '~/lib/work'

/**
 * A picture in its frame, sized so that the longest side always fills the same share
 * of the surrounding .stage. Works on paper get a mat, paintings on canvas do not.
 */
export function FramedPicture({
  image,
  alt,
  frame,
  medium,
  priority = false,
}: {
  image: WorkImage
  alt: string
  frame: Frame
  medium: Medium
  priority?: boolean
}) {
  return (
    <div
      className="frame"
      data-frame={frame}
      data-mat={medium !== 'Oil'}
      style={{ '--ratio': image.width / image.height } as CSSProperties}
    >
      <img
        src={image.src}
        width={image.width}
        height={image.height}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
      />
    </div>
  )
}
