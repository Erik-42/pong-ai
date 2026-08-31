'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { useSession } from 'next-auth/react'
import './ProfileForm.css'

/**
 * Formulaire de mise à jour du profil (username, e-mail).
 */
export default function ProfileForm() {
  const { data: session, update } = useSession()
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const res = await fetch('/api/user/me')
        const data = (await res.json()) as {
          user?: { username: string; email: string }
          error?: string
        }
        if (cancelled) return
        if (!res.ok) {
          setError(data.error ?? 'Impossible de charger le profil.')
          return
        }
        setUsername(data.user?.username ?? '')
        setEmail(data.user?.email ?? '')
        setLoaded(true)
      } catch {
        if (!cancelled) setError('Impossible de charger le profil.')
      }
    }
    if (session?.user?.id) {
      void load()
    }
    return () => {
      cancelled = true
    }
  }, [session?.user?.id])

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      const res = await fetch('/api/user/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email }),
      })
      const data = (await res.json()) as {
        user?: { username: string; email: string }
        error?: string
      }
      if (!res.ok) {
        setError(data.error ?? 'Mise à jour impossible.')
        return
      }
      if (data.user) {
        setUsername(data.user.username)
        setEmail(data.user.email)
        await update({
          name: data.user.username,
          email: data.user.email,
        })
      }
      setMessage('Profil mis à jour.')
    } catch {
      setError('Mise à jour impossible.')
    } finally {
      setBusy(false)
    }
  }

  if (!session?.user?.id) {
    return (
      <p className="profile-form__hint">
        Connecte-toi pour modifier ton profil.
      </p>
    )
  }

  return (
    <form className="profile-form" onSubmit={(e) => void onSubmit(e)}>
      <label className="profile-form__field">
        <span className="profile-form__label">Nom d’utilisateur</span>
        <input
          className="profile-form__input"
          name="username"
          autoComplete="username"
          minLength={3}
          maxLength={20}
          required
          disabled={!loaded || busy}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
      </label>

      <label className="profile-form__field">
        <span className="profile-form__label">E-mail</span>
        <input
          className="profile-form__input"
          name="email"
          type="email"
          autoComplete="email"
          required
          disabled={!loaded || busy}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>

      {error ? <p className="profile-form__error">{error}</p> : null}
      {message ? <p className="profile-form__success">{message}</p> : null}

      <button
        type="submit"
        className="profile-form__submit"
        disabled={!loaded || busy}
      >
        {busy ? 'Enregistrement…' : 'Enregistrer'}
      </button>
    </form>
  )
}
