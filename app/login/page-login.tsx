'use client'

import Link from 'next/link'
import { signIn } from 'next-auth/react'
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

    const result = await signIn('credentials', {
      email,
      password,
      redirect: false,
    })

    setIsLoading(false)
    if (result?.error) {
      setError('Identifiants invalides.')
      return
    }
    router.push('/play')
  }

  return (
    <main className="auth-page">
      <form className="auth-page__form" onSubmit={onSubmit}>
        <h1 className="auth-page__title">Connexion</h1>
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
