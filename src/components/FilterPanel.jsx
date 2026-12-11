import { useEffect, useId, useState } from 'react'
import { formatPrice } from '../utils/format'
import { PETS } from '../data/pets'

/**
 * Price, category and availability filters. Used in the side column on wide
 * screens and inside the Filters sheet on phones; changes apply straight away.
 */
export function FilterPanel({ filters, onChange, categories, products, bounds }) {
  const id = useId()
  const set = (patch) => onChange({ ...filters, ...patch })
  const soldOut = products.filter((p) => p.soldOut).length

  const togglePet = (value) =>
    set({ pets: filters.pets.includes(value) ? filters.pets.filter((v) => v !== value) : [...filters.pets, value] })
  const pets = PETS.filter((pet) => products.some((p) => p.petType === pet.value))

  const toggleCategory = (slug) =>
    set({
      categories: filters.categories.includes(slug)
        ? filters.categories.filter((s) => s !== slug)
        : [...filters.categories, slug],
    })

  return (
    <div className="filters">
      <details className="filter" open>
        <summary>Price</summary>
        <PriceFilter filters={filters} set={set} bounds={bounds} />
      </details>

      {pets.length ? (
        <details className="filter" open>
          <summary>Pet</summary>
          <ul className="filter__list">
            {pets.map((pet) => (
              <li key={pet.value}>
                <input type="checkbox" id={`${id}-pet-${pet.value}`} checked={filters.pets.includes(pet.value)} onChange={() => togglePet(pet.value)} />
                <label htmlFor={`${id}-pet-${pet.value}`}>
                  <span>{pet.label}</span>
                  <span className="filter__count">{products.filter((p) => p.petType === pet.value).length}</span>
                </label>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      <details className="filter" open>
        <summary>Category</summary>
        <ul className="filter__list">
          {categories.map((c) => (
            <li key={c.slug}>
              <input
                type="checkbox"
                id={`${id}-cat-${c.slug}`}
                checked={filters.categories.includes(c.slug)}
                onChange={() => toggleCategory(c.slug)}
              />
              <label htmlFor={`${id}-cat-${c.slug}`}>
                <span>{c.name}</span>
                <span className="filter__count">{products.filter((p) => p.category === c.slug).length}</span>
              </label>
            </li>
          ))}
        </ul>
      </details>

      <details className="filter" open>
        <summary>Availability</summary>
        <ul className="filter__list">
          <li>
            <input type="checkbox" id={`${id}-stock`} checked={filters.inStock} onChange={(e) => set({ inStock: e.target.checked })} />
            <label htmlFor={`${id}-stock`}>
              <span>Hide out of stock</span>
              <span className="filter__count">{soldOut}</span>
            </label>
          </li>
        </ul>
      </details>
    </div>
  )
}

function PriceFilter({ filters, set, bounds }) {
  const id = useId()
  const low = filters.min ?? bounds.low
  const high = filters.max ?? bounds.high
  const span = Math.max(bounds.high - bounds.low, 1)

  // The typed boxes keep their own text so a half-typed number isn't applied.
  const [typed, setTyped] = useState({ min: String(low), max: String(high) })
  useEffect(() => setTyped({ min: String(low), max: String(high) }), [low, high])

  // A value at the edge of the range means "no limit", so new products aren't hidden later.
  const commit = (nextLow, nextHigh) => {
    let a = Math.min(Math.max(nextLow, bounds.low), bounds.high)
    let b = Math.min(Math.max(nextHigh, bounds.low), bounds.high)
    if (a > b) [a, b] = [b, a]
    set({ min: a <= bounds.low ? null : a, max: b >= bounds.high ? null : b })
  }

  const commitTyped = () => {
    const a = Number(typed.min)
    const b = Number(typed.max)
    if (Number.isFinite(a) && Number.isFinite(b) && typed.min !== '' && typed.max !== '') commit(a, b)
    else setTyped({ min: String(low), max: String(high) })
  }

  return (
    <div className="pricefilter">
      <p className="pricefilter__summary">
        {formatPrice(low)} to {formatPrice(high)}
      </p>
      <div
        className="range"
        style={{ '--from': `${((low - bounds.low) / span) * 100}%`, '--to': `${((high - bounds.low) / span) * 100}%` }}
      >
        <input
          type="range"
          aria-label="Lowest price"
          min={bounds.low}
          max={bounds.high}
          step={50}
          value={low}
          onChange={(e) => commit(Math.min(Number(e.target.value), high), high)}
        />
        <input
          type="range"
          aria-label="Highest price"
          min={bounds.low}
          max={bounds.high}
          step={50}
          value={high}
          onChange={(e) => commit(low, Math.max(Number(e.target.value), low))}
        />
      </div>
      <div className="pricefilter__boxes">
        {['min', 'max'].map((key) => (
          <div key={key}>
            <label htmlFor={`${id}-${key}`}>{key === 'min' ? 'Minimum' : 'Maximum'}</label>
            <div className="pricefilter__box">
              <span aria-hidden="true">₹</span>
              <input
                id={`${id}-${key}`}
                type="number"
                inputMode="numeric"
                min={bounds.low}
                max={bounds.high}
                value={typed[key]}
                onChange={(e) => setTyped({ ...typed, [key]: e.target.value })}
                onBlur={commitTyped}
                onKeyDown={(e) => e.key === 'Enter' && commitTyped()}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
