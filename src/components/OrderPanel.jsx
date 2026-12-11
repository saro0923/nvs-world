import { useId, useState } from 'react'
import { shop } from '../data/shop'
import { formatPrice, siteOrigin } from '../utils/format'
import { normalizeWhatsAppNumber, orderMessage, whatsappUrl } from '../utils/whatsapp'
import { WhatsAppIcon } from './Icons'

export function OrderPanel({ product }) {
  const variants = product.variants ?? []
  const [option, setOption] = useState(variants.length === 1 ? variants[0].name : null)
  const group = useId()
  const hintId = useId()
  const hasNumber = normalizeWhatsAppNumber(shop.whatsappNumber) !== null
  const needsOption = variants.length > 0 && !option

  const href =
    !product.soldOut && !needsOption
      ? whatsappUrl(
          shop.whatsappNumber,
          orderMessage({
            name: product.name,
            code: product.code,
            option,
            price: formatPrice(product.price),
            url: `${siteOrigin()}/products/${product.slug}`,
          }),
        )
      : null

  let hint
  if (product.soldOut) hint = 'This product is out of stock, so ordering is closed.'
  else if (!hasNumber) hint = 'WhatsApp ordering is off until the shop adds its WhatsApp number.'
  else if (needsOption) hint = 'Choose an option to order.'
  else hint = 'Opens WhatsApp with your message ready. Press Send there. Availability, delivery and payment are confirmed in the chat.'

  return (
    <div className="order">
      {variants.length ? (
        <fieldset className="colors">
          <legend>
            Option{option ? <span className="colors__current">: {option}</span> : null}
          </legend>
          <div className="colors__options">
            {variants.map((c, i) => (
              <div key={c.name} className="color">
                <input
                  type="radio"
                  id={`${group}-${i}`}
                  name={group}
                  checked={option === c.name}
                  onChange={() => setOption(c.name)}
                  disabled={product.soldOut}
                />
                <label htmlFor={`${group}-${i}`}>
                  {c.hex ? <span className="swatch" style={{ background: c.hex }} aria-hidden="true" /> : null}
                  {c.name}
                </label>
              </div>
            ))}
          </div>
        </fieldset>
      ) : null}

      {href ? (
        <a className="button" href={href} target="_blank" rel="noopener noreferrer" aria-describedby={hintId}>
          <WhatsAppIcon /> Order on WhatsApp
        </a>
      ) : (
        <button type="button" className="button" disabled aria-describedby={hintId}>
          <WhatsAppIcon /> {product.soldOut ? 'Out of stock' : 'Order on WhatsApp'}
        </button>
      )}
      <p id={hintId} className={`order__hint${!hasNumber && !product.soldOut ? ' is-warning' : ''}`} aria-live="polite">
        {hint}
      </p>
    </div>
  )
}
