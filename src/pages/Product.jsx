import { useEffect } from 'react'
import { Link, useParams } from 'react-router'
import { Gallery } from '../components/Gallery'
import { OrderPanel } from '../components/OrderPanel'
import { ProductCard } from '../components/ProductCard'
import { CatalogStatus } from '../components/CatalogStatus'
import { useCatalog } from '../lib/catalog'
import { shop } from '../data/shop'
import { PriceTag } from '../components/PriceTag'
import { NotFound } from './NotFound'
import { petLabel } from '../data/pets'

export function Product() {
  return (
    <CatalogStatus>
      <ProductDetail />
    </CatalogStatus>
  )
}

function ProductDetail() {
  const { categories, products } = useCatalog()
  const { slug } = useParams()
  const product = products.find((p) => p.slug === slug)

  useEffect(() => {
    document.title = product ? `${product.name} | ${shop.name}` : `Not found | ${shop.name}`
  }, [product])

  if (!product) return <NotFound title="This product isn’t available" />

  const category = categories.find((c) => c.slug === product.category)
  const related = products
    .filter((p) => p.slug !== product.slug)
    .sort((a, b) => (b.petType === product.petType) - (a.petType === product.petType) || (b.category === product.category) - (a.category === product.category) || a.soldOut - b.soldOut)
    .slice(0, 4)

  const details = [
    ['Code', product.code],
    ['For', product.petType ? petLabel(product.petType) : 'All pets'],
    ['Category', category?.name],
    ['Brand', product.brand],
    ['Pack size', product.packSize],
    ['Age group', product.ageGroup],
    ['Options', (product.variants ?? []).map((v) => v.name).join(', ')],
    ['Availability', product.soldOut ? 'Out of stock' : 'In stock'],
  ].filter(([, value]) => value)

  return (
    <>
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <ol>
          <li>
            <Link to="/">Shop</Link>
          </li>
          {product.petType ? (
            <li>
              <Link to={`/?pet=${product.petType}`}>{petLabel(product.petType)}</Link>
            </li>
          ) : null}
          {category ? (
            <li>
              <Link to={`/?category=${category.slug}`}>{category.name}</Link>
            </li>
          ) : null}
          <li aria-current="page">{product.name}</li>
        </ol>
      </nav>

      <article className="product">
        <Gallery key={product.slug} images={product.images} name={product.name} />
        <div className="product__info">
          <h1 className="product__name">{product.name}</h1>
          <div className="product__price">
            <PriceTag price={product.price} originalPrice={product.originalPrice} size="page" />
            <span className={product.soldOut ? 'status status--sold' : 'status status--ok'}>{product.soldOut ? 'Out of stock' : 'In stock'}</span>
          </div>
          <OrderPanel key={product.slug} product={product} />
          {product.description ? <p className="product__description">{product.description}</p> : null}
          <dl className="details">
            {details.map(([term, value]) => (
              <div key={term}>
                <dt>{term}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </article>

      {related.length ? (
        <section className="related" aria-labelledby="related-title">
          <h2 id="related-title">Pet parents also liked</h2>
          <ul className="grid">
            {related.map((p) => (
              <li key={p.id ?? p.slug}>
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  )
}
