'use client'

import Link from 'next/link'
import { getSession, signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { FormEvent, useState } from 'react'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      const result = await signIn('credentials', {
        email: email.trim(),
        password,
        redirect: false,
      })

      if (result?.error) {
        setError('Identifiants invalides.')
        return
      }

      // Force le refresh du cookie / session avant d’afficher le menu.
      await getSession()
      router.replace('/play')
      router.refresh()
    } catch {
      setError('Connexion impossible. Réessaie.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <form className="auth-page__form" onSubmit={(e) => void onSubmit(e)}>
        <h1 className="auth-page__title">Connexion</h1>
        <label className="auth-page__label">
          Email ou pseudo
          <input
            className="auth-page__input"
            type="text"
            autoComplete="username"
            inputMode="email"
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
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
        {error ? <p className="auth-page__error">{error}</p> : null}
        <button className="auth-page__button" type="submit" disabled={isLoading}>
          {isLoading ? 'Connexion...' : 'Se connecter'}
        </button>
        <p className="auth-page__hint">
          Pas de compte ? <Link href="/register">Créer un compte</Link>
        </p>
      </form>
    </main>
  )
}
