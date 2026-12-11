import { useEffect } from 'react'
import { Link } from 'react-router'
import { shop } from '../data/shop'

export function NotFound({ title = 'We couldn’t find that page' }) {
  useEffect(() => {
    if (title === 'We couldn’t find that page') document.title = `Not found | ${shop.name}`
  }, [title])
  return (
    <div className="not-found">
      <h1>{title}</h1>
      <p>The link may be mistyped, or the page has moved.</p>
      <Link to="/" className="button button--inline">
        Back to the shop
      </Link>
    </div>
  )
}
