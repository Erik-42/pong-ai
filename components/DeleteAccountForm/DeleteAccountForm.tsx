'use client'

import { useState, type FormEvent } from 'react'
import { signOut, useSession } from 'next-auth/react'
import ConfirmDialog from '@/components/ConfirmDialog/ConfirmDialog'
import './DeleteAccountForm.css'

/**
 * Suppression définitive du compte (mot de passe + confirmation).
 */
export default function DeleteAccountForm() {
  const { data: session } = useSession()
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)

  if (!session?.user?.id) {
    return (
      <p className="delete-account-form__hint">
        Connecte-toi pour supprimer ton compte.
      </p>
    )
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (password.length < 8) {
      setError('Saisis ton mot de passe pour confirmer.')
      return
    }
    setConfirmOpen(true)
  }

  const onConfirmDelete = async () => {
    setConfirmOpen(false)
    setBusy(true)
    setError(null)
    try {
      const res = await fetch('/api/user/me', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        setError(data.error ?? 'Suppression impossible.')
        return
      }
      await signOut({ callbackUrl: '/play' })
    } catch {
      setError('Suppression impossible.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <form
        className="delete-account-form"
        onSubmit={onSubmit}
      >
        <p className="delete-account-form__warning">
          Cette action est définitive : profil, classement et accès au compte
          seront effacés. L’historique des parties reste anonymisé.
        </p>

        <label className="delete-account-form__field">
          <span className="delete-account-form__label">
            Mot de passe pour confirmer
          </span>
          <input
            className="delete-account-form__input"
            name="password"
            type="password"
            autoComplete="current-password"
            minLength={8}
            required
            disabled={busy}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>

        {error ? (
          <p className="delete-account-form__error">{error}</p>
        ) : null}

        <button
          type="submit"
          className="delete-account-form__submit"
          disabled={busy}
        >
          {busy ? 'Suppression…' : 'Supprimer mon compte'}
        </button>
      </form>

      <ConfirmDialog
        open={confirmOpen}
        title="Supprimer le compte ?"
        message="Es-tu sûr de vouloir supprimer définitivement ton compte Pong AI ?"
        cancelLabel="Annuler"
        confirmLabel="Supprimer"
        danger
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void onConfirmDelete()}
      />
    </>
  )
}
