import { useState } from 'react'

/** Fixed-shape photo frame (no layout jumps) with a fallback if the image is missing. */
export function Photo({ image, aspect = 4 / 5, priority = false, alt }) {
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const style = { aspectRatio: String(aspect) }
  if (!image?.src || failed) {
    return (
      <div className="photo photo--empty" style={style} role="img" aria-label={image?.alt || 'Photo not available'}>
        <span>{failed ? 'Photo could not load' : 'Photo coming soon'}</span>
      </div>
    )
  }
  return (
    <div className={`photo${loaded ? ' is-loaded' : ''}`} style={style}>
      <img
        src={image.src}
        alt={alt ?? image.alt ?? ''}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
      />
    </div>
  )
}
