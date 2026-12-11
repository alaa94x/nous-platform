'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function LoginPage() {
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState('')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { error: authError } = await supabase.auth.signInWithPassword({ email, password })

    if (authError) {
      setError(authError.message)
      setLoading(false)
      return
    }

    window.location.href = '/dashboard'
  }

  return (
    <main style={{
      minHeight: '100dvh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '0 24px',
      background: 'var(--bg)',
    }}>
      <div style={{ width: '100%', maxWidth: 360 }}>
        {/* Logo / title */}
        <div style={{ marginBottom: 40, textAlign: 'center' }}>
          <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-.01em', color: 'var(--accent)', marginBottom: 6 }}>
            nous.
          </div>
          <div style={{ fontSize: 14, color: 'var(--muted)', letterSpacing: 'normal', textTransform: 'none' }}>
            Admin Portal
          </div>
        </div>

        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={{ display: 'block', fontSize: 13, color: 'var(--muted)', letterSpacing: 'normal', textTransform: 'none', marginBottom: 6 }}>
              Email
            </label>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              placeholder="admin@nous.qa"
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 13, color: 'var(--muted)', letterSpacing: 'normal', textTransform: 'none', marginBottom: 6 }}>
              Password
            </label>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p style={{ fontSize: 14, color: 'var(--danger)', letterSpacing: 'normal' }}>{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: 8,
              padding: '12px 0',
              minHeight: 46,
              borderRadius: 999,
              background: 'var(--accent)',
              color: '#FFFFFF',
              border: 'none',
              fontSize: 14,
              fontWeight: 600,
              letterSpacing: 'normal',
              textTransform: 'none',
              opacity: loading ? .5 : 1,
              transition: 'opacity .2s',
            }}
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p style={{ marginTop: 24, textAlign: 'center', fontSize: 13, color: 'var(--muted)', letterSpacing: 'normal', opacity: .5 }}>
          Restricted to authorised Nous team members.
        </p>
      </div>
    </main>
  )
}
