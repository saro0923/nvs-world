import { api } from './api'

/** Public URL for a photo stored in the product-images bucket. */
export function imageUrl(path, admin = false) {
  if (!path) return ''
  if (/^(https?:)?\//.test(path)) return path // sample images like /images/x.svg
  return (admin ? '/api/admin/photos/' : '/api/photos/') + encodeURIComponent(path)
}

const MAX_SIDE = 1600

/**
 * Shrinks a photo in the browser before upload (max 1600px on the longest
 * side, WebP), which keeps uploads fast and well inside the free storage.
 * Falls back to the original file if the browser can't convert it.
 */
export async function compressImage(file) {
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
    const width = Math.round(bitmap.width * scale)
    const height = Math.round(bitmap.height * scale)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    canvas.getContext('2d').drawImage(bitmap, 0, 0, width, height)
    bitmap.close?.()
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.85))
    if (blob && blob.type === 'image/webp' && blob.size < file.size) return { blob, ext: 'webp', type: 'image/webp' }
  } catch {
    /* use the original below */
  }
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
  return { blob: file, ext, type: file.type || 'image/jpeg' }
}

export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024

/** Uploads one photo and returns its storage path. */
export async function uploadProductImage(file) {
  if (!ACCEPTED_TYPES.includes(file.type)) throw new Error(`${file.name}: use a JPG, PNG or WebP photo.`)
  const { blob, type } = await compressImage(file)
  if (blob.size > MAX_UPLOAD_BYTES) throw new Error(`${file.name} is larger than 5 MB even after shrinking.`)
  const { path } = await api('/api/admin/photos', { method: 'POST', headers: { 'Content-Type': type }, body: blob })
  return path
}

/** Deletes stored photos (ignores sample images). */
export async function deleteProductImages(paths) {
  const stored = paths.filter((p) => p && !/^(https?:)?\//.test(p))
  if (!stored.length) return
  await Promise.allSettled(stored.map((path) => api('/api/admin/photos/' + encodeURIComponent(path), { method: 'DELETE' })))
}
