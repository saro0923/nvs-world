import { useEffect, useRef, useState } from 'react'
import { BackButton } from './BackButton'
import { ArrowLeftIcon, ArrowRightIcon } from './Icons'
import { Photo } from './Photo'

const SLIDE_MS = 3500

/** A product's photos. With more than one, they advance on their own and have arrows. */
export function Gallery({ images, name }) {
  const [index, setIndex] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const thumbs = useRef(null)
  const many = images.length > 1
  const current = Math.min(index, Math.max(0, images.length - 1))
  const step = (by) => setIndex((current + by + images.length) % images.length)

  // Move on after a pause. Choosing a photo restarts the wait, and it holds
  // still while someone points at it, tabs through it, or prefers less motion.
  useEffect(() => {
    if (!many || hovered || focused) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const timer = setTimeout(() => setIndex((current + 1) % images.length), SLIDE_MS)
    return () => clearTimeout(timer)
  }, [many, hovered, focused, current, images.length])

  // Keep the selected thumbnail in view without moving the page.
  useEffect(() => {
    const list = thumbs.current
    const item = list?.children[current]
    if (!item) return
    list.scrollTo({ left: item.offsetLeft - list.offsetLeft - (list.clientWidth - item.offsetWidth) / 2, behavior: 'smooth' })
  }, [current])

  const onKeyDown = (e, i) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const next = (i + (e.key === 'ArrowRight' ? 1 : -1) + images.length) % images.length
    setIndex(next)
    thumbs.current?.querySelectorAll('button')[next]?.focus()
  }

  return (
    <div className="gallery">
      <BackButton />
      <div
        onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onFocus={(e) => setFocused(e.target.matches(':focus-visible'))}
        onBlur={() => setFocused(false)}
      >
        <div className="gallery__stage">
          {many ? (
            images.map((img, i) => (
              <div key={img.src} className={`gallery__slide${i === current ? ' is-active' : ''}`} aria-hidden={i !== current}>
                <Photo image={img} priority={i === 0} />
              </div>
            ))
          ) : (
            <Photo image={images[0]} priority />
          )}
          {many ? (
            <>
              <button type="button" className="gallery__arrow gallery__arrow--prev" aria-label="Previous photo" onClick={() => step(-1)}>
                <ArrowLeftIcon />
              </button>
              <button type="button" className="gallery__arrow gallery__arrow--next" aria-label="Next photo" onClick={() => step(1)}>
                <ArrowRightIcon />
              </button>
            </>
          ) : null}
        </div>
        {many ? (
          <ul ref={thumbs} className="gallery__thumbs" aria-label={`${name} photos`}>
            {images.map((img, i) => (
              <li key={img.src}>
                <button
                  type="button"
                  className="gallery__thumb"
                  aria-pressed={i === current}
                  aria-label={`Show photo ${i + 1} of ${images.length}`}
                  onClick={() => setIndex(i)}
                  onKeyDown={(e) => onKeyDown(e, i)}
                >
                  <Photo image={img} alt="" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  )
}
