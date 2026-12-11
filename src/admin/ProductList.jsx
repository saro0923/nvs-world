import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { imageUrl } from '../lib/images'
import { apiResult } from '../lib/api'
import { formatPrice } from '../utils/format'
import { petSingle } from '../data/pets'

export function ProductList() {
  const location = useLocation()
  const [rows, setRows] = useState(null)
  const [categories, setCategories] = useState([])
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [flash, setFlash] = useState(location.state?.flash ?? '')

  const load = async () => {
    setError('')
    const [prods, cats] = await Promise.all([
      apiResult('/api/admin/products'),
      apiResult('/api/admin/categories'),
    ])
    if (prods.error || cats.error) {
      setError((prods.error || cats.error).message)
      setRows([])
      return
    }
    setRows(prods.data)
    setCategories(cats.data)
  }

  useEffect(() => {
    load()
    document.title = 'Products | Admin'
  }, [])

  useEffect(() => {
    if (!flash) return
    const t = setTimeout(() => setFlash(''), 4000)
    return () => clearTimeout(t)
  }, [flash])

  const toggle = async (row, field) => {
    const value = !row[field]
    setRows((list) => list.map((r) => (r.id === row.id ? { ...r, [field]: value } : r)))
    const { error: err } = await apiResult('/api/admin/products/' + row.id, 'PATCH', { [field]: value })
    if (err) {
      setRows((list) => list.map((r) => (r.id === row.id ? { ...r, [field]: !value } : r)))
      setError(err.message)
    } else {
      setFlash(field === 'sold_out' ? (value ? `${row.name} marked sold out.` : `${row.name} is available again.`) : value ? `${row.name} is now visible on the shop.` : `${row.name} is hidden from the shop.`)
    }
  }

  const q = query.trim().toLowerCase()
  const visible = (rows ?? []).filter((r) => !q || r.name.toLowerCase().includes(q) || r.code.toLowerCase().includes(q))

  return (
    <section>
      <div className="admin-head">
        <h1>Products</h1>
        <Link to="/admin/products/new" className="button button--inline">
          + Add product
        </Link>
      </div>

      {flash ? (
        <p className="admin-message admin-message--ok" role="status">
          {flash}
        </p>
      ) : null}
      {error ? (
        <p className="admin-message admin-message--error" role="alert">
          {error}
        </p>
      ) : null}

      {rows === null ? (
        <p className="admin-loading">Loading products…</p>
      ) : rows.length === 0 ? (
        <div className="admin-panel admin-empty">
          <p>No products yet. Add your first product and upload its photos.</p>
          <Link to="/admin/products/new" className="button button--inline">
            + Add product
          </Link>
        </div>
      ) : (
        <>
          <label className="field admin-search">
            <span>Search</span>
            <input type="search" placeholder="Name or code" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <ul className="admin-list">
            {visible.map((row) => {
              const first = Array.isArray(row.images) ? row.images[0] : null
              const category = categories.find((c) => c.id === row.category_id)
              return (
                <li key={row.id} className="admin-row">
                  <Link to={`/admin/products/${row.id}`} className="admin-row__thumb" aria-label={`Edit ${row.name}`}>
                    {first ? <img src={imageUrl(first.path, true)} alt="" loading="lazy" /> : <span>No photo</span>}
                  </Link>
                  <div className="admin-row__main">
                    <Link to={`/admin/products/${row.id}`} className="admin-row__name">
                      {row.name}
                    </Link>
                    <p className="admin-row__meta">
                      {row.code} · {formatPrice(Number(row.price))} · {petSingle(row.pet_type)}
                      {category ? ` · ${category.name}` : ''}
                      {` · ${(row.images ?? []).length} photo${(row.images ?? []).length === 1 ? '' : 's'}`}
                    </p>
                  </div>
                  <div className="admin-row__toggles">
                    <label className="switch">
                      <input type="checkbox" checked={row.sold_out} onChange={() => toggle(row, 'sold_out')} />
                      <span>Sold out</span>
                    </label>
                    <label className="switch">
                      <input type="checkbox" checked={row.published} onChange={() => toggle(row, 'published')} />
                      <span>Visible</span>
                    </label>
                  </div>
                  <Link to={`/admin/products/${row.id}`} className="admin-link-button">
                    Edit
                  </Link>
                </li>
              )
            })}
          </ul>
          {visible.length === 0 ? <p className="admin-muted">No products match “{query}”.</p> : null}
        </>
      )}
    </section>
  )
}
