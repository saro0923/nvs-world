import { useEffect, useMemo, useRef } from 'react'
import { useSearchParams } from 'react-router'
import { ProductCard } from '../components/ProductCard'
import { CatalogStatus } from '../components/CatalogStatus'
import { FilterPanel } from '../components/FilterPanel'
import { useCatalog } from '../lib/catalog'
import { SORTS, applyFilters, countFilters, priceBounds, readFilters, writeFilters } from '../lib/filters'
import { formatPrice } from '../utils/format'
import { shop } from '../data/shop'
import { PETS } from '../data/pets'

/** Front page: "Shop by pet" buttons, category buttons, a Filters button (opens a side sheet) and sorting, then the photo grid. */
export function Home() {
  return (
    <CatalogStatus>
      <HomeGrid />
    </CatalogStatus>
  )
}

function HomeGrid() {
  const { categories, products } = useCatalog()
  const [params, setParams] = useSearchParams()
  const sheet = useRef(null)

  const used = useMemo(() => categories.filter((c) => products.some((p) => p.category === c.slug)), [categories, products])
  const names = useMemo(() => Object.fromEntries(categories.map((c) => [c.slug, c.name])), [categories])
  const bounds = useMemo(() => priceBounds(products), [products])
  const pets = useMemo(() => PETS.filter((pet) => products.some((p) => p.petType === pet.value)), [products])
  const filters = readFilters(params)
  filters.pets = filters.pets.filter((value) => pets.some((pet) => pet.value === value))
  filters.categories = filters.categories.filter((slug) => used.some((c) => c.slug === slug))
  const visible = applyFilters(products, filters)
  const count = countFilters(filters)
  const petName = filters.pets.length === 1 ? pets.find((p) => p.value === filters.pets[0])?.label : null
  const categoryName = filters.categories.length === 1 ? names[filters.categories[0]] : null
  const single = petName && categoryName ? `${categoryName} for ${petName.toLowerCase()}` : (categoryName ?? petName)

  useEffect(() => {
    document.title = single ? `${single} | ${shop.name}` : shop.name
  }, [single])

  const update = (next) => setParams(writeFilters(next), { replace: true })
  const clearAll = () => update({ pets: [], categories: [], min: null, max: null, inStock: false, sort: filters.sort })

  const chips = [
    ...filters.pets.map((value) => ({
      key: `pet-${value}`,
      label: pets.find((p) => p.value === value)?.label,
      remove: () => update({ ...filters, pets: filters.pets.filter((v) => v !== value) }),
    })),
    ...filters.categories.map((slug) => ({
      key: slug,
      label: names[slug],
      remove: () => update({ ...filters, categories: filters.categories.filter((s) => s !== slug) }),
    })),
    filters.min !== null || filters.max !== null
      ? {
          key: 'price',
          label: `${formatPrice(filters.min ?? bounds.low)} to ${formatPrice(filters.max ?? bounds.high)}`,
          remove: () => update({ ...filters, min: null, max: null }),
        }
      : null,
    filters.inStock ? { key: 'stock', label: 'Hide out of stock', remove: () => update({ ...filters, inStock: false }) } : null,
  ].filter(Boolean)

  const panel = <FilterPanel filters={filters} onChange={update} categories={used} products={products} bounds={bounds} />
  const itemsText = visible.length === 1 ? '1 product' : `${visible.length} products`

  return (
    <>
      <header className="page-title">
        <h1>{single ?? 'Everything for your pet'}</h1>
        {!single && shop.tagline ? <p className="page-title__lead">{shop.tagline}</p> : null}
      </header>

      {pets.length > 1 ? (
        <nav className="categories categories--pets" aria-label="Shop by pet">
          <ul>
            <li>
              <button type="button" className="category" aria-pressed={!filters.pets.length} onClick={() => update({ ...filters, pets: [] })}>
                All pets
              </button>
            </li>
            {pets.map((pet) => (
              <li key={pet.value}>
                <button
                  type="button"
                  className="category"
                  aria-pressed={filters.pets.includes(pet.value)}
                  onClick={() => update({ ...filters, pets: [pet.value] })}
                >
                  {pet.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}

      {used.length > 1 ? (
        <nav className="categories" aria-label="Categories">
          <ul>
            <li>
              <button type="button" className="category" aria-pressed={!filters.categories.length} onClick={() => update({ ...filters, categories: [] })}>
                All products
              </button>
            </li>
            {used.map((c) => (
              <li key={c.slug}>
                <button
                  type="button"
                  className="category"
                  aria-pressed={filters.categories.includes(c.slug)}
                  onClick={() => update({ ...filters, categories: [c.slug] })}
                >
                  {c.name}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}

      <div className="shop">
        <section className="shop__results" aria-label="Products">
          <div className="toolbar">
            <button type="button" className="toolbar__filter" onClick={() => sheet.current?.showModal()}>
              <FilterIcon /> Filters{count ? ` (${count})` : ''}
            </button>
            <p className="result-count" aria-live="polite">
              {itemsText}
            </p>
            <label className="sort">
              <span className="visually-hidden">Sort by</span>
              <select value={filters.sort} onChange={(e) => update({ ...filters, sort: e.target.value })}>
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {chips.length ? (
            <ul className="chips" aria-label="Filters in use">
              {chips.map((c) => (
                <li key={c.key}>
                  <button type="button" className="chip" onClick={c.remove} aria-label={`Remove filter: ${c.label}`}>
                    {c.label} <CloseIcon />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          {visible.length ? (
            <ul className="grid">
              {visible.map((p, i) => (
                <li key={p.id ?? p.slug}>
                  <ProductCard product={p} priority={i < 4} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="empty">
              <p>{products.length ? 'No products match these filters.' : 'No products here yet. Check back soon.'}</p>
              {count ? (
                <button type="button" className="button button--inline" onClick={clearAll}>
                  Clear filters
                </button>
              ) : null}
            </div>
          )}
        </section>
      </div>

      <dialog
        ref={sheet}
        className="sheet"
        aria-label="Filters"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      >
        <div className="sheet__head">
          <h2>Filters{count ? ` (${count})` : ''}</h2>
          <button type="button" className="icon-button" aria-label="Close filters" onClick={() => sheet.current?.close()}>
            <CloseIcon size={22} />
          </button>
        </div>
        <div className="sheet__body">{panel}</div>
        <div className="sheet__foot">
          <button type="button" className="button button--ghost" onClick={clearAll} disabled={!count}>
            Clear all
          </button>
          <button type="button" className="button" onClick={() => sheet.current?.close()}>
            Show {itemsText}
          </button>
        </div>
      </dialog>
    </>
  )
}

function FilterIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" />
      <circle cx="16" cy="6" r="2" />
      <circle cx="10" cy="12" r="2" />
      <circle cx="18" cy="18" r="2" />
    </svg>
  )
}

function CloseIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}
