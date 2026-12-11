import { useCatalog } from '../lib/catalog'

/** Shows loading or error UI until the catalog is ready, then renders children. */
export function CatalogStatus({ children }) {
  const catalog = useCatalog()
  if (catalog.status === 'loading') {
    return (
      <div role="status" aria-live="polite">
        <ul className="grid" aria-hidden="true">
          {Array.from({ length: 8 }, (_, i) => (
            <li key={i} className="card card--skeleton">
              <div className="photo skeleton" style={{ aspectRatio: '1 / 1' }} />
              <div className="skeleton skeleton--line" />
              <div className="skeleton skeleton--line skeleton--short" />
            </li>
          ))}
        </ul>
        <span className="visually-hidden">Loading products…</span>
      </div>
    )
  }
  if (catalog.status === 'error') {
    return (
      <div className="notice" role="alert">
        <h1>The products didn’t load</h1>
        <p>Check your internet connection and try again.</p>
        <button type="button" className="button button--inline" onClick={catalog.retry}>
          Try again
        </button>
      </div>
    )
  }
  return children
}
