import { useId, useRef, useState } from 'react'
import { imageUrl, uploadProductImage } from '../lib/images'

export const MAX_PHOTOS = 8

/**
 * Photo boxes for one product. Filled boxes show the photo with its description,
 * move and remove buttons; the empty box uploads new photos (click or drop).
 * The first photo is the main one on the shop.
 */
export function ImageBoxes({ images, onChange, onUploaded, productName, onBusy, disabled }) {
  const inputId = useId()
  const inputRef = useRef(null)
  const batchActive = useRef(false)
  const [uploading, setUploading] = useState(0)
  const [errors, setErrors] = useState([])
  const [dragging, setDragging] = useState(false)

  const addFiles = async (fileList) => {
    if (disabled || batchActive.current) return
    const files = Array.from(fileList ?? [])
    if (!files.length) return
    const room = MAX_PHOTOS - images.length
    const chosen = files.slice(0, Math.max(0, room))
    const problems = files.length > room ? [`Only ${MAX_PHOTOS} photos per product; ${files.length - room} not added.`] : []
    batchActive.current = true
    onBusy(true)
    setErrors(problems)
    setUploading((n) => n + chosen.length)
    const added = []
    for (const file of chosen) {
      try {
        const path = await uploadProductImage(file)
        added.push({ path, alt: '' })
        onUploaded(path)
      } catch (err) {
        problems.push(err.message)
      } finally {
        setUploading((n) => n - 1)
      }
    }
    setErrors([...problems])
    if (added.length) onChange((current) => [...current, ...added])
    if (inputRef.current) inputRef.current.value = ''
    batchActive.current = false
    onBusy(false)
  }

  const move = (from, to) =>
    onChange((current) => {
      const next = [...current]
      const [item] = next.splice(from, 1)
      next.splice(to, 0, item)
      return next
    })

  const remove = (index) => onChange((current) => current.filter((_, i) => i !== index))
  const setAlt = (index, alt) => onChange((current) => current.map((img, i) => (i === index ? { ...img, alt } : img)))

  return (
    <div>
      <ul className="image-boxes" aria-label="Photos">
        {images.map((img, i) => (
          <li key={img.path} className="image-box">
            <div className="image-box__photo">
              <img src={imageUrl(img.path, true)} alt={img.alt || `${productName || 'Product'} photo ${i + 1}`} />
              {i === 0 ? <span className="image-box__main">Main photo</span> : null}
            </div>
            <label className="image-box__alt">
              <span className="visually-hidden">Description of photo {i + 1}</span>
              <input type="text" placeholder="Describe the photo (e.g. front view)" value={img.alt} maxLength={200} onChange={(e) => setAlt(i, e.target.value)} />
            </label>
            <div className="image-box__actions">
              <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`Move photo ${i + 1} left`}>
                ←
              </button>
              <button type="button" onClick={() => move(i, 0)} disabled={i === 0} aria-label={`Make photo ${i + 1} the main photo`}>
                Main
              </button>
              <button type="button" onClick={() => move(i, i + 1)} disabled={i === images.length - 1} aria-label={`Move photo ${i + 1} right`}>
                →
              </button>
              <button type="button" className="danger" onClick={() => remove(i)} aria-label={`Remove photo ${i + 1}`}>
                Remove
              </button>
            </div>
          </li>
        ))}

        {Array.from({ length: uploading }, (_, i) => (
          <li key={`uploading-${i}`} className="image-box image-box--uploading" aria-live="polite">
            <div className="image-box__photo">
              <span className="spinner" aria-hidden="true" />
              <span>Uploading…</span>
            </div>
          </li>
        ))}

        {!disabled && !uploading && images.length < MAX_PHOTOS ? (
          <li className="image-box image-box--add">
            <label
              htmlFor={inputId}
              className={`image-box__drop${dragging ? ' is-dragging' : ''}`}
              onDragOver={(e) => {
                e.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDragging(false)
                addFiles(e.dataTransfer.files)
              }}
            >
              <span className="image-box__plus" aria-hidden="true">
                +
              </span>
              <span>Add photos</span>
              <span className="admin-muted">Click or drop JPG, PNG or WebP</span>
            </label>
            <input
              ref={inputRef}
              id={inputId}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="visually-hidden"
              onChange={(e) => addFiles(e.target.files)}
            />
          </li>
        ) : null}
      </ul>
      <p className="admin-muted">
        {images.length}/{MAX_PHOTOS} photos. The first photo is the main one. Photos are shrunk automatically before uploading.
      </p>
      {errors.length ? (
        <ul className="admin-message admin-message--error" role="alert">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
