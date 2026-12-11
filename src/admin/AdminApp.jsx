import { useEffect, useState } from 'react'
import { Link, NavLink, Route, Routes } from 'react-router'
import { shop } from '../data/shop'
import { api } from '../lib/api'
import { liveCatalog } from '../lib/catalog'
import { useTheme } from '../utils/useTheme'
import { MoonIcon, SunIcon } from '../components/Icons'
import { Categories } from './Categories'
import { Login } from './Login'
import { ProductEditor } from './ProductEditor'
import { ProductList } from './ProductList'
import './admin.css'

function AdminShell({ onSignOut, children }) {
  const { theme, toggle } = useTheme()
  useEffect(() => {
    document.title = `Admin | ${shop.name}`
  }, [])
  return (
    <div className="admin">
      <header className="admin-bar">
        <div className="admin-bar__inner">
          <Link to="/admin" className="admin-bar__brand">
            {shop.name} <span>Admin</span>
          </Link>
          <nav aria-label="Admin">
            <NavLink to="/admin" end>
              Products
            </NavLink>
            <NavLink to="/admin/categories">Categories</NavLink>
            <a href="/" target="_blank" rel="noopener noreferrer">
              View shop
            </a>
          </nav>
          <div className="admin-bar__right">
            <button type="button" className="icon-button" onClick={toggle} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>
            {onSignOut ? (
              <button type="button" className="admin-link-button" onClick={onSignOut}>
                Sign out
              </button>
            ) : null}
          </div>
        </div>
      </header>
      <main className="admin-main">{children}</main>
    </div>
  )
}

export default function AdminApp() {
  const [email, setEmail] = useState(null)
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(true)
  const [signingOut, setSigningOut] = useState(false)
  useEffect(() => {
    if (!liveCatalog) return
    let active = true
    api('/api/admin/session')
      .then((session) => { if (active) setEmail(session.email) })
      .catch((err) => { if (active) setError(err.status === 401 || err.status === 403 ? '' : err.message) })
      .finally(() => { if (active) setChecking(false) })
    return () => { active = false }
  }, [])

  if (!liveCatalog) return <AdminShell><h1>Admin unavailable in demo mode</h1><p>Connect a catalog service to manage products.</p></AdminShell>
  if (checking) return <p className="admin-loading">Checking access…</p>
  if (!email) return (
    <AdminShell>
      {error ? <p role="alert">{error}</p> : null}
      <Login onSignedIn={(value) => { setError(''); setEmail(value) }} />
    </AdminShell>
  )

  const signOut = async () => {
    if (signingOut) return
    setSigningOut(true)
    setError('')
    try {
      await api('/api/admin/logout', { method: 'POST' })
      setEmail(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <AdminShell onSignOut={signOut}>
      {error ? <p role="alert">{error}</p> : null}
      <Routes>
        <Route index element={<ProductList />} />
        <Route path="products/new" element={<ProductEditor />} />
        <Route path="products/:id" element={<ProductEditor />} />
        <Route path="categories" element={<Categories />} />
        <Route
          path="*"
          element={
            <p>
              That admin page doesn’t exist. <Link to="/admin">Go to products</Link>
            </p>
          }
        />
      </Routes>
    </AdminShell>
  )
}
