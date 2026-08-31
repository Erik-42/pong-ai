'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { FormEvent, useState } from 'react'

export default function RegisterPage() {
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setIsLoading(true)

    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password }),
    })

    setIsLoading(false)
    if (!response.ok) {
      setError('Impossible de créer le compte.')
      return
    }

    router.push('/login')
  }

  return (
    <main className="auth-page">
      <form className="auth-page__form" onSubmit={onSubmit}>
        <h1 className="auth-page__title">Créer un compte</h1>
        <label className="auth-page__label">
          Pseudo
          <input
            className="auth-page__input"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
          />
        </label>
        <label className="auth-page__label">
          Email
          <input
            className="auth-page__input"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>
        <label className="auth-page__label">
          Mot de passe
          <input
            className="auth-page__input"
            type="password"
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
        {error ? <p className="auth-page__error">{error}</p> : null}
        <button className="auth-page__button" type="submit" disabled={isLoading}>
          {isLoading ? 'Création...' : 'Créer le compte'}
        </button>
        <p className="auth-page__hint">
          Déjà inscrit ? <Link href="/login">Se connecter</Link>
        </p>
      </form>
    </main>
  )
}
