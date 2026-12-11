import { shop } from '../data/shop'

function BrandLogo({ brand }) {
  return (
    <span className="brand-logo">
      {brand.logo ? <img src={brand.logo} alt="" /> : <span className="brand-logo__text">{brand.name}</span>}
    </span>
  )
}

/**
 * "Brands available" strip above the footer: the logos run endlessly from
 * right to left (paused while the mouse is over them). The list is drawn
 * twice so the loop has no gap. Speed is set by --marquee-duration in styles.css.
 * Screen readers get a plain list; reduced-motion users see the logos standing still.
 */
export function Brands() {
  const brands = shop.brands ?? []
  if (!brands.length) return null

  return (
    <section className="brands-section" aria-labelledby="brands-title">
      <div className="brands-section__inner">
        <h2 id="brands-title" className="brands-section__title">
          Brands available
        </h2>
        <p className="brands-section__lead">Pet food and supplies from these brands are available at our shop{shop.city ? ` in ${shop.city}` : ''}.</p>

        <ul className="visually-hidden">
          {brands.map((b) => (
            <li key={b.name}>{b.name}</li>
          ))}
        </ul>

        <div className="marquee" aria-hidden="true">
          <ul className="marquee__track">
            {[...brands, ...brands].map((b, i) => (
              <li key={`${b.name}-${i}`} className={`brand-slot${i >= brands.length ? ' marquee__copy' : ''}`}>
                <BrandLogo brand={b} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
