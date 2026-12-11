import { shop } from '../data/shop'

export function formatPrice(amount) {
  let currency = (shop.currency || 'INR').toUpperCase()
  try {
    new Intl.NumberFormat('en', { style: 'currency', currency })
  } catch {
    currency = 'INR'
  }
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en', {
    style: 'currency',
    currency,
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount)
}

/** Splits a price into its currency symbol and number, so the symbol can be styled separately. */
export function priceParts(amount) {
  const text = formatPrice(amount)
  const match = text.match(/^(\D*?)\s*(\d.*)$/)
  return match ? { symbol: match[1], number: match[2] } : { symbol: '', number: text }
}

/** Whole-number discount percent, or 0 when there is no real discount. */
export function discountPercent(price, originalPrice) {
  if (!Number.isFinite(originalPrice) || originalPrice <= price || originalPrice <= 0) return 0
  return Math.round((1 - price / originalPrice) * 100)
}

export function siteOrigin() {
  return (shop.siteUrl || window.location.origin).replace(/\/+$/, '')
}
