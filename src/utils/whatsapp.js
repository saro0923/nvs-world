/**
 * Turns "+91 98765 43210" into "919876543210" (what wa.me needs).
 * Returns null if it isn't a valid international number.
 */
export function normalizeWhatsAppNumber(input) {
  if (typeof input !== 'string') return null
  let value = input.trim().replace(/[\s\-().]/g, '')
  if (value.startsWith('+')) value = value.slice(1)
  else if (value.startsWith('00')) value = value.slice(2)
  if (!/^\d{8,15}$/.test(value) || value.startsWith('0')) return null
  return value
}

export function orderMessage({ name, code, option, price, url }) {
  const optionPart = option ? `, option: ${option}` : ''
  return `Hi! I'd like to order ${name}, code ${code}${optionPart}, listed at ${price}. Is it in stock? ${url}`
}

export function whatsappUrl(number, message) {
  const digits = normalizeWhatsAppNumber(number)
  if (!digits) return null
  return message ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}` : `https://wa.me/${digits}`
}
