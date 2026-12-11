import { lazy, Suspense, useEffect, useLayoutEffect, useRef } from 'react'
import { Outlet, Route, Routes, useLocation, useNavigationType } from 'react-router'
import { Brands } from './components/Brands'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { CatalogProvider, liveCatalog } from './lib/catalog'
import { Home } from './pages/Home'
import { NotFound } from './pages/NotFound'
import { Product } from './pages/Product'

// The admin area is loaded only when someone opens /admin.
const AdminApp = lazy(() => import('./admin/AdminApp'))

/**
 * New pages open at the top; Back and Forward return to where you were.
 * The jump happens before the page is drawn, so nothing slides or flickers.
 */
function ScrollManager() {
  const { key, pathname, search } = useLocation()
  const navigationType = useNavigationType()
  const positions = useRef(new Map())
  const previousPath = useRef(pathname)

  useEffect(() => {
    window.history.scrollRestoration = 'manual'
  }, [])

  useLayoutEffect(() => {
    const entry = `${key}|${pathname}${search}`
    // Same page (category filter, #contact link): leave the scroll alone.
    if (previousPath.current !== pathname) {
      previousPath.current = pathname
      const top = navigationType === 'POP' ? (positions.current.get(entry) ?? 0) : 0
      window.scrollTo({ top, left: 0, behavior: 'instant' })
    }
    const save = () => positions.current.set(entry, window.scrollY)
    save()
    window.addEventListener('scroll', save, { passive: true })
    return () => window.removeEventListener('scroll', save)
  }, [key, pathname, search, navigationType])
  return null
}

function ShopLayout() {
  return (
    <CatalogProvider>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      {!liveCatalog ? <p className="sample-banner" role="note">Sample catalog</p> : null}
      <Header />
      <main id="main">
        <Outlet />
      </main>
      <Brands />
      <Footer />
    </CatalogProvider>
  )
}

export function App() {
  return (
    <>
      <ScrollManager />
      <Routes>
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={<p className="admin-loading">Loading admin…</p>}>
              <AdminApp />
            </Suspense>
          }
        />
        <Route element={<ShopLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/products/:slug" element={<Product />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  )
}
