'use client'

import { useState, type FormEvent } from 'react'
import { useSession } from 'next-auth/react'
import './PasswordForm.css'

/**
 * Formulaire de changement de mot de passe.
 */
export default function PasswordForm() {
  const { data: session } = useSession()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  if (!session?.user?.id) {
    return (
      <p className="password-form__hint">
        Connecte-toi pour changer ton mot de passe.
      </p>
    )
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setMessage(null)

    if (newPassword !== confirmPassword) {
      setError('Les nouveaux mots de passe ne correspondent pas.')
      return
    }

    setBusy(true)
    try {
      const res = await fetch('/api/user/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        setError(data.error ?? 'Changement impossible.')
        return
      }
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setMessage('Mot de passe mis à jour.')
    } catch {
      setError('Changement impossible.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="password-form" onSubmit={(e) => void onSubmit(e)}>
      <label className="password-form__field">
        <span className="password-form__label">Mot de passe actuel</span>
        <input
          className="password-form__input"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          minLength={8}
          required
          disabled={busy}
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
        />
      </label>

      <label className="password-form__field">
        <span className="password-form__label">Nouveau mot de passe</span>
        <input
          className="password-form__input"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          disabled={busy}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />
      </label>

      <label className="password-form__field">
        <span className="password-form__label">Confirmer</span>
        <input
          className="password-form__input"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          disabled={busy}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />
      </label>

      {error ? <p className="password-form__error">{error}</p> : null}
      {message ? <p className="password-form__success">{message}</p> : null}

      <button type="submit" className="password-form__submit" disabled={busy}>
        {busy ? 'Mise à jour…' : 'Changer le mot de passe'}
      </button>
    </form>
  )
}
