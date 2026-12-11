import { discountPercent, formatPrice, priceParts } from '../utils/format'

/** Price in the "₹1,659  ₹3,790  (56% off)" style: big price, struck-out old price, discount. */
export function PriceTag({ price, originalPrice, size = 'card' }) {
  const percent = discountPercent(price, originalPrice)
  const { symbol, number } = priceParts(price)
  return (
    <p className={`price price--${size}`}>
      <span className="price__now">
        <span className="price__symbol">{symbol}</span>
        <span className="price__number">{number}</span>
      </span>
      {percent > 0 ? (
        <>
          <span className="price__was">
            <span className="visually-hidden">Original price </span>
            <s>{formatPrice(originalPrice)}</s>
          </span>
          <span className="price__off">({percent}% off)</span>
        </>
      ) : null}
    </p>
  )
}
