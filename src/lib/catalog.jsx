import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { categories as sampleCategories, products as sampleProducts } from '../data/products'
import { imageUrl } from './images'
import { api } from './api'

const CatalogContext = createContext(null)
export const liveCatalog = import.meta.env.VITE_CATALOG_MODE !== 'sample'
const sampleCatalog = { status: 'ready', categories: sampleCategories, products: sampleProducts }

/** Converts a products row from the catalog service into the shape the pages use. */
export function mapProduct(row, categories) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    code: row.code,
    price: Number(row.price),
    originalPrice: row.original_price == null ? null : Number(row.original_price),
    category: categories.find((c) => c.id === row.category_id)?.slug ?? null,
    petType: row.pet_type ?? null,
    brand: row.brand ?? '',
    packSize: row.pack_size ?? '',
    ageGroup: row.age_group ?? '',
    description: row.description ?? '',
    variants: Array.isArray(row.variants) ? row.variants.filter((v) => v?.name) : [],
    images: (Array.isArray(row.images) ? row.images : []).filter((i) => i?.path).map((i) => ({ path: i.path, src: imageUrl(i.path), alt: i.alt ?? '' })),
    soldOut: Boolean(row.sold_out),
    featured: Boolean(row.featured),
    // "YYYY-MM-DD HH:MM:SS" in UTC, as the database stores it.
    createdAt: row.created_at ?? null,
  }
}

export async function fetchCatalog() {
  const { categories, products } = await api('/api/catalog')
  return { categories, products: products.map((row) => mapProduct(row, categories)) }
}

/**
 * Loads categories and pet products once per visit.
 */
export function CatalogProvider({ children }) {
  const [state, setState] = useState(liveCatalog ? { status: 'loading' } : sampleCatalog)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!liveCatalog) return
    let cancelled = false
    setState({ status: 'loading' })
    fetchCatalog()
      .then((data) => !cancelled && setState({ status: 'ready', ...data }))
      .catch((error) => {
        console.error('Could not load the catalog', error)
        if (!cancelled) setState({ status: 'error' })
      })
    return () => {
      cancelled = true
    }
  }, [attempt])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  return <CatalogContext.Provider value={{ ...state, retry }}>{children}</CatalogContext.Provider>
}

export function useCatalog() {
  return useContext(CatalogContext)
}
