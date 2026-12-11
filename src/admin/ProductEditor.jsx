import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { deleteProductImages } from '../lib/images'
import { slugify } from '../lib/slug'
import { apiResult } from '../lib/api'
import { ImageBoxes } from './ImageBoxes'
import { AGE_GROUPS, PETS } from '../data/pets'

const EMPTY = {
  name: '',
  code: '',
  slug: '',
  price: '',
  original_price: '',
  category_id: '',
  pet_type: '',
  brand: '',
  pack_size: '',
  age_group: '',
  description: '',
  variants: [],
  images: [],
  sold_out: false,
  featured: false,
  published: true,
  sort_order: 0,
}

function friendlyError(error) {
  const text = `${error?.message ?? ''} ${error?.details ?? ''}`
  if (error?.code === '23505' && text.includes('code')) return 'Another product already uses this product code.'
  if (error?.code === '23505' && text.includes('slug')) return 'Another product already uses this web address. Change the web address.'
  if (text.includes('products_slug_check')) return 'The web address may only use lowercase letters, numbers and dashes.'
  if (text.includes('products_price_check')) return 'The price can’t be negative.'
  return error?.message || 'Something went wrong. Please try again.'
}

export function ProductEditor() {
  const { id } = useParams()
  const isNew = !id
  const navigate = useNavigate()
  const [form, setForm] = useState(EMPTY)
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [slugTouched, setSlugTouched] = useState(!isNew)
  const originalPaths = useRef([]) // photos saved before this edit
  const sessionUploads = useRef(new Set()) // photos uploaded in this edit, not saved yet
  const saved = useRef(false)
  const mounted = useRef(false)
  const busy = useRef(false)
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    apiResult('/api/admin/categories').then(({ data }) => setCategories(data ?? []))
    if (isNew) return
    apiResult('/api/admin/products/' + id)
      .then(({ data, error: err }) => {
        setLoading(false)
        if (err || !data) {
          setError(err ? err.message : 'This product no longer exists.')
          return
        }
        originalPaths.current = (data.images ?? []).map((i) => i.path)
        setForm({ ...EMPTY, ...data, price: String(data.price), original_price: data.original_price == null ? '' : String(data.original_price), category_id: data.category_id ?? '', variants: (data.variants ?? []).map((v) => ({ ...v, useSwatch: Boolean(v.hex) })), pet_type: data.pet_type ?? '', brand: data.brand ?? '', pack_size: data.pack_size ?? '', age_group: data.age_group ?? '', description: data.description ?? '' })
      })
  }, [id, isNew])

  // Leaving without saving: delete photos uploaded during this edit.
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      if (!saved.current && !busy.current) deleteProductImages([...sessionUploads.current])
    }
  }, [])

  useEffect(() => {
    document.title = isNew ? 'Add product | Admin' : `${form.name || 'Edit product'} | Admin`
  }, [isNew, form.name])

  const set = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((f) => {
      const next = { ...f, [field]: value }
      if (field === 'name' && !slugTouched) next.slug = slugify(value)
      return next
    })
  }

  const setImages = (updater) => setForm((f) => ({ ...f, images: typeof updater === 'function' ? updater(f.images) : updater }))
  const setVariant = (index, key, value) => setForm((f) => ({ ...f, variants: f.variants.map((v, i) => (i === index ? { ...v, [key]: value } : v)) }))

  const save = async (e) => {
    e.preventDefault()
    if (uploading || busy.current) return
    setError('')
    const price = Number(form.price)
    const slug = slugify(form.slug || form.name)
    const originalPrice = form.original_price === '' ? null : Number(form.original_price)
    if (originalPrice !== null && (!Number.isFinite(originalPrice) || originalPrice < 0)) return setError('Enter an original price of 0 or more, or leave it empty.')
    if (!form.name.trim()) return setError('Enter the product name.')
    if (!form.code.trim()) return setError('Enter a product code.')
    if (form.price === '' || !Number.isFinite(price) || price < 0) return setError('Enter a price of 0 or more.')
    if (!slug) return setError('Enter a web address.')
    const variants = form.variants.map((v) => ({ name: v.name.trim(), hex: v.useSwatch ? v.hex || null : null })).filter((v) => v.name)
    const names = variants.map((v) => v.name.toLowerCase())
    if (new Set(names).size !== names.length) return setError('Each option name must be different.')

    const row = {
      name: form.name.trim(),
      code: form.code.trim(),
      slug,
      price,
      original_price: originalPrice,
      category_id: form.category_id || null,
      pet_type: form.pet_type || null,
      brand: form.brand.trim() || null,
      pack_size: form.pack_size.trim() || null,
      age_group: form.age_group.trim() || null,
      description: form.description.trim() || null,
      variants,
      images: form.images.map((img, i) => ({ path: img.path, alt: img.alt.trim() || `${form.name.trim()} photo ${i + 1}` })),
      sold_out: form.sold_out,
      featured: form.featured,
      published: form.published,
      sort_order: Number.parseInt(form.sort_order, 10) || 0,
    }

    busy.current = true
    setSaving(true)
    const result = await apiResult(isNew ? '/api/admin/products' : '/api/admin/products/' + id, isNew ? 'POST' : 'PUT', row)
    if (result.error) {
      busy.current = false
      setSaving(false)
      if (!mounted.current) await deleteProductImages([...sessionUploads.current])
      return setError(friendlyError(result.error))
    }
    saved.current = true

    // Saved: delete photo files that were removed from this product.
    const keep = new Set(row.images.map((i) => i.path))
    await deleteProductImages(originalPaths.current.filter((p) => !keep.has(p)))
    await deleteProductImages([...sessionUploads.current].filter((p) => !keep.has(p)))
    saved.current = true
    sessionUploads.current.clear()
    navigate('/admin', { state: { flash: `${row.name} saved.` } })
  }

  const remove = async () => {
    if (uploading || busy.current) return
    if (!window.confirm(`Delete “${form.name}” and its photos? This can’t be undone.`)) return
    busy.current = true
    setSaving(true)
    const { error: err } = await apiResult('/api/admin/products/' + id, 'DELETE')
    if (err) {
      busy.current = false
      setSaving(false)
      if (!mounted.current) await deleteProductImages([...sessionUploads.current])
      return setError(friendlyError(err))
    }
    saved.current = true
    await deleteProductImages([...originalPaths.current, ...sessionUploads.current])
    saved.current = true
    navigate('/admin', { state: { flash: `${form.name} deleted.` } })
  }

  if (loading) return <p className="admin-loading">Loading product…</p>

  return (
    <form onSubmit={save} className="admin-editor" noValidate>
      <div className="admin-head">
        <h1>{isNew ? 'Add product' : `Edit ${form.name || 'product'}`}</h1>
        <Link to="/admin" className="admin-link-button">
          Back to products
        </Link>
      </div>

      <section className="admin-panel">
        <h2>Photos</h2>
        <ImageBoxes images={form.images} onChange={setImages} disabled={saving} onBusy={setUploading} onUploaded={(path) => {
          if (mounted.current) sessionUploads.current.add(path)
          else deleteProductImages([path])
        }} productName={form.name} />
      </section>

      <section className="admin-panel admin-grid">
        <h2>Details</h2>
        <label className="field">
          <span>Product name *</span>
          <input value={form.name} onChange={set('name')} required maxLength={120} />
        </label>
        <label className="field">
          <span>Product code *</span>
          <input value={form.code} onChange={set('code')} required maxLength={40} placeholder="e.g. NVS-DF01" />
        </label>
        <label className="field">
          <span>Price *</span>
          <input type="number" inputMode="decimal" min="0" step="0.01" value={form.price} onChange={set('price')} required />
        </label>
        <label className="field">
          <span>Original price (optional)</span>
          <input type="number" inputMode="decimal" min="0" step="0.01" value={form.original_price} onChange={set('original_price')} />
          <small>The old price, shown struck out with the % off. Must be higher than the price.</small>
        </label>
        <label className="field">
          <span>Pet</span>
          <select value={form.pet_type} onChange={set('pet_type')}>
            <option value="">All pets</option>
            {PETS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
          <small>Shows the product under “Shop by pet”. “All pets” shows it under every pet.</small>
        </label>
        <label className="field">
          <span>Category</span>
          <select value={form.category_id} onChange={set('category_id')}>
            <option value="">No category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field field--wide">
          <span>Web address</span>
          <div className="slug-input">
            <span>/products/</span>
            <input
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true)
                setForm((f) => ({ ...f, slug: e.target.value.toLowerCase() }))
              }}
              onBlur={() => setForm((f) => ({ ...f, slug: slugify(f.slug) }))}
              maxLength={80}
            />
          </div>
        </label>
        <label className="field field--wide">
          <span>Description</span>
          <textarea rows={4} value={form.description} onChange={set('description')} />
        </label>
        <label className="field">
          <span>Brand</span>
          <input value={form.brand} onChange={set('brand')} maxLength={80} placeholder="Optional, e.g. Pedigree" />
        </label>
        <label className="field">
          <span>Pack size</span>
          <input value={form.pack_size} onChange={set('pack_size')} maxLength={60} placeholder="Optional, e.g. 3 kg or Medium" />
        </label>
        <label className="field">
          <span>Age group</span>
          <input value={form.age_group} onChange={set('age_group')} maxLength={60} list="age-groups" placeholder="Optional, e.g. Puppy" />
          <datalist id="age-groups">
            {AGE_GROUPS.map((a) => (
              <option key={a} value={a} />
            ))}
          </datalist>
        </label>
      </section>

      <section className="admin-panel">
        <h2>Options</h2>
        <p className="admin-muted">Sizes, flavours or colours the customer picks before ordering, e.g. “Small”, “Chicken”, “Red”. Leave empty if there is only one.</p>
        <ul className="color-rows">
          {form.variants.map((v, i) => (
            <li key={i}>
              <label className="switch">
                <input type="checkbox" checked={Boolean(v.useSwatch)} onChange={(e) => setVariant(i, 'useSwatch', e.target.checked)} />
                <span>Colour</span>
              </label>
              {v.useSwatch ? (
                <input type="color" value={v.hex || '#888888'} onChange={(e) => setVariant(i, 'hex', e.target.value)} aria-label={`Swatch for option ${i + 1}`} />
              ) : null}
              <input type="text" value={v.name} placeholder="Option name" maxLength={60} onChange={(e) => setVariant(i, 'name', e.target.value)} aria-label={`Name of option ${i + 1}`} />
              <button type="button" className="admin-link-button danger" onClick={() => setForm((f) => ({ ...f, variants: f.variants.filter((_, j) => j !== i) }))}>
                Remove
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="admin-link-button" onClick={() => setForm((f) => ({ ...f, variants: [...f.variants, { name: '', hex: '#888888', useSwatch: false }] }))}>
          + Add option
        </button>
      </section>

      <section className="admin-panel admin-grid">
        <h2>On the shop</h2>
        <label className="switch">
          <input type="checkbox" checked={form.published} onChange={set('published')} />
          <span>Visible on the shop</span>
        </label>
        <label className="switch">
          <input type="checkbox" checked={form.sold_out} onChange={set('sold_out')} />
          <span>Out of stock (turns ordering off)</span>
        </label>
        <label className="switch">
          <input type="checkbox" checked={form.featured} onChange={set('featured')} />
          <span>Featured (shown first)</span>
        </label>
        <label className="field">
          <span>Display order</span>
          <input type="number" step="1" value={form.sort_order} onChange={set('sort_order')} />
        </label>
      </section>

      {error ? (
        <p className="admin-message admin-message--error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="admin-actions">
        <button type="submit" className="button button--inline" disabled={saving || uploading}>
          {saving ? 'Saving…' : 'Save product'}
        </button>
        <Link to="/admin" className="admin-link-button">
          Cancel
        </Link>
        {!isNew ? (
          <button type="button" className="admin-link-button danger" onClick={remove} disabled={saving || uploading}>
            Delete product
          </button>
        ) : null}
      </div>
    </form>
  )
}
