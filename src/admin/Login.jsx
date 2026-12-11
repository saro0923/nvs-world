import { useState } from 'react'
import { apiResult } from '../lib/api'

export function Login({ onSignedIn }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const signIn = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    const result = await apiResult('/api/admin/login', 'POST', { email: email.trim(), password })
    setBusy(false)
    if (result.error) setError(result.error.message)
    else onSignedIn(email.trim().toLowerCase())
  }

  return (
    <section className="admin-panel admin-narrow">
      <h1>Admin sign in</h1>
      <form onSubmit={signIn} className="admin-form">
        <label className="field">
          <span>Email</span>
          <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field">
          <span>Password</span>
          <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error ? (
          <p className="admin-message admin-message--error" role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" className="button" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </section>
  )
}
