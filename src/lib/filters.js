/**
 * Front-page filters, kept in the address bar so a filtered list can be shared
 * and Back returns to it: ?pet=dog&category=food,toys&min=300&max=1500&stock=1&sort=price-asc
 */

export const SORTS = [
  { value: '', label: 'Most relevant' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'newest', label: 'Newest first' },
]

const number = (value) => {
  if (value === null || value === '') return null
  const n = Number(value)
  return Number.isFinite(n) && n >= 0 ? n : null
}

export function readFilters(params) {
  const sort = params.get('sort') ?? ''
  return {
    pets: (params.get('pet') ?? '').split(',').filter(Boolean),
    categories: (params.get('category') ?? '').split(',').filter(Boolean),
    min: number(params.get('min')),
    max: number(params.get('max')),
    inStock: params.get('stock') === '1',
    sort: SORTS.some((s) => s.value === sort) ? sort : '',
  }
}

export function writeFilters(filters) {
  const out = {}
  if (filters.pets.length) out.pet = filters.pets.join(',')
  if (filters.categories.length) out.category = filters.categories.join(',')
  if (filters.min !== null) out.min = String(filters.min)
  if (filters.max !== null) out.max = String(filters.max)
  if (filters.inStock) out.stock = '1'
  if (filters.sort) out.sort = filters.sort
  return out
}

/** How many filters are on (sorting doesn't count). */
export function countFilters(filters) {
  return filters.pets.length + filters.categories.length + (filters.min !== null || filters.max !== null ? 1 : 0) + (filters.inStock ? 1 : 0)
}

export function applyFilters(products, filters) {
  const list = products.filter(
    (p) =>
      // A product with no pet type suits every pet, so it shows under each one.
      (!filters.pets.length || !p.petType || filters.pets.includes(p.petType)) &&
      (!filters.categories.length || filters.categories.includes(p.category)) &&
      (filters.min === null || p.price >= filters.min) &&
      (filters.max === null || p.price <= filters.max) &&
      (!filters.inStock || !p.soldOut),
  )
  if (filters.sort === 'price-asc') return [...list].sort((a, b) => a.price - b.price)
  if (filters.sort === 'price-desc') return [...list].sort((a, b) => b.price - a.price)
  if (filters.sort === 'newest') return [...list].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
  return list
}

/** Lowest and highest price in the catalog, rounded out to the nearest 50 for the slider. */
export function priceBounds(products) {
  if (!products.length) return { low: 0, high: 0 }
  const prices = products.map((p) => p.price)
  return { low: Math.floor(Math.min(...prices) / 50) * 50, high: Math.ceil(Math.max(...prices) / 50) * 50 }
}
