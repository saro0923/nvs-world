import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { shop } from '../data/shop'
import { useTheme } from '../utils/useTheme'
import { MoonIcon, SocialIcon, SunIcon } from './Icons'

function Socials({ className }) {
  if (!shop.socialLinks.length) return null
  return (
    <ul className={className} aria-label="Social media">
      {shop.socialLinks.map((s) => (
        <li key={s.url}>
          <a href={s.url} target="_blank" rel="noopener noreferrer" aria-label={`${s.label} (opens in a new tab)`}>
            <SocialIcon label={s.label} url={s.url} />
          </a>
        </li>
      ))}
    </ul>
  )
}

export function Header() {
  const { theme, toggle } = useTheme()
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const menuButton = useRef(null)
  const next = theme === 'dark' ? 'light' : 'dark'

  useEffect(() => setOpen(false), [location.pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        menuButton.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header className="header">
      <div className="header__inner">
        <div className="header__left">
          <button
            ref={menuButton}
            type="button"
            className="icon-button menu-button"
            aria-expanded={open}
            aria-controls="menu"
            aria-label={open ? 'Close menu' : 'Menu'}
            onClick={() => setOpen((v) => !v)}
          >
            <span className={`bars${open ? ' is-open' : ''}`} aria-hidden="true" />
          </button>
          <Link to="/" className="brand" aria-label={`${shop.name}, home`}>
            {shop.logo ? <img src={shop.logo} alt="" className="brand__logo" width="57" height="44" /> : null}
            <span className="brand__name">{shop.name}</span>
          </Link>
        </div>

        <nav id="menu" className={`nav${open ? ' is-open' : ''}`} aria-label="Main">
          <ul>
            <li>
              <Link to="/">Shop</Link>
            </li>
            <li>
              <a href="#contact">Contact</a>
            </li>
          </ul>
          <Socials className="socials socials--menu" />
        </nav>

        <div className="header__right">
          <Socials className="socials socials--header" />
          <button type="button" className="icon-button" onClick={toggle} aria-label={`Switch to ${next} theme`} title={`Switch to ${next} theme`}>
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
        </div>
      </div>
    </header>
  )
}
