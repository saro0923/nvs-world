import { Link } from 'react-router'
import { shop } from '../data/shop'
import { formatPrice, siteOrigin } from '../utils/format'
import { orderMessage, whatsappUrl } from '../utils/whatsapp'
import { WhatsAppIcon } from './Icons'
import { PriceTag } from './PriceTag'
import { Photo } from './Photo'
import { petSingle } from '../data/pets'

export function ProductCard({ product, priority }) {
  const variants = product.variants ?? []
  const order = product.soldOut
    ? null
    : whatsappUrl(
        shop.whatsappNumber,
        orderMessage({
          name: product.name,
          code: product.code,
          price: formatPrice(product.price),
          url: `${siteOrigin()}/products/${product.slug}`,
        }),
      )

  return (
    <article className={`card${product.soldOut ? ' is-sold-out' : ''}`}>
      <Link to={`/products/${product.slug}`} className="card__link">
        <div className="card__media">
          <Photo image={product.images[0]} aspect={1} priority={priority} />
          {product.soldOut ? (
            <span className="badge badge--sold" aria-hidden="true">
              Out of stock
            </span>
          ) : null}
        </div>
        <p className="card__pet">{[petSingle(product.petType), product.packSize].filter(Boolean).join(' · ')}</p>
        <h2 className="card__name">{product.name}</h2>
      </Link>
      {variants.length > 1 ? <p className="card__colors">{variants.length} options</p> : null}
      <PriceTag price={product.price} originalPrice={product.originalPrice} size="card" />
      <div className="card__actions">
        {product.soldOut ? (
          <p className="card__status">Out of stock</p>
        ) : order ? (
          <a className="card__order" href={order} target="_blank" rel="noopener noreferrer" aria-label={`Order ${product.name} on WhatsApp`}>
            <WhatsAppIcon size={16} /> Order
          </a>
        ) : null}
      </div>
    </article>
  )
}
