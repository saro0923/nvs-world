import { useEffect, useState } from 'react'
import { slugify } from '../lib/slug'
import { apiResult } from '../lib/api'

export function Categories() {
  const [rows, setRows] = useState(null)
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [flash, setFlash] = useState('')

  const load = async () => {
    const { data, error: err } = await apiResult('/api/admin/categories')
    if (err) setError(err.message)
    setRows(data ?? [])
  }

  useEffect(() => {
    load()
    document.title = 'Categories | Admin'
  }, [])

  const explain = (err) => (err?.code === '23505' ? 'A category with that name already exists.' : err?.message)

  const add = async (e) => {
    e.preventDefault()
    setError('')
    const slug = slugify(name)
    if (!slug) return setError('Enter a category name.')
    const { error: err } = await apiResult('/api/admin/categories', 'POST', { name: name.trim(), slug, sort_order: (rows?.length ?? 0) + 1 })
    if (err) return setError(explain(err))
    setName('')
    setFlash(`${name.trim()} added.`)
    load()
  }

  const update = async (row, changes) => {
    setError('')
    const { error: err } = await apiResult('/api/admin/categories/' + row.id, 'PATCH', changes)
    if (err) {
      setError(explain(err))
      load()
    } else {
      setRows((list) => list.map((r) => (r.id === row.id ? { ...r, ...changes } : r)))
      setFlash('Saved.')
    }
  }

  const remove = async (row) => {
    if (!window.confirm(`Delete the “${row.name}” category? Products in it stay, but lose their category.`)) return
    const { error: err } = await apiResult('/api/admin/categories/' + row.id, 'DELETE')
    if (err) return setError(explain(err))
    setFlash(`${row.name} deleted.`)
    load()
  }

  return (
    <section>
      <div className="admin-head">
        <h1>Categories</h1>
      </div>
      <p className="admin-muted">These show as the options at the top of the shop. Categories with no visible products are hidden there.</p>

      <form onSubmit={add} className="admin-panel admin-inline-form">
        <label className="field">
          <span>New category</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Totes" maxLength={60} />
        </label>
        <button type="submit" className="button button--inline">
          Add
        </button>
      </form>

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
        <p className="admin-loading">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="admin-muted">No categories yet.</p>
      ) : (
        <ul className="admin-list">
          {rows.map((row) => (
            <li key={row.id} className="admin-row admin-row--category">
              <label className="field">
                <span>Name</span>
                <input
                  defaultValue={row.name}
                  maxLength={60}
                  onBlur={(e) => {
                    const value = e.target.value.trim()
                    if (value && value !== row.name) update(row, { name: value, slug: slugify(value) })
                  }}
                />
              </label>
              <label className="field field--small">
                <span>Order</span>
                <input
                  type="number"
                  defaultValue={row.sort_order}
                  onBlur={(e) => {
                    const value = Number.parseInt(e.target.value, 10) || 0
                    if (value !== row.sort_order) update(row, { sort_order: value })
                  }}
                />
              </label>
              <button type="button" className="admin-link-button danger" onClick={() => remove(row)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
