'use client'

import { useCallback, useEffect, useState } from 'react'
import ConfirmDialog from '@/components/ConfirmDialog/ConfirmDialog'
import './AdminUsersPanel.css'

type AdminUserRow = {
  id: string
  username: string
  email: string
  role: 'PLAYER' | 'ADMIN'
  blocked: boolean
  blockedAt: string | null
  createdAt: string
  points: number
  wins: number
  losses: number
  isSelf: boolean
  isAdmin: boolean
}

type PendingAction =
  | { type: 'block' | 'unblock' | 'delete'; user: AdminUserRow }
  | { type: 'reset'; user: AdminUserRow }
  | null

/**
 * Panneau admin : lister, bloquer, supprimer, réinitialiser MDP.
 */
export default function AdminUsersPanel() {
  const [users, setUsers] = useState<AdminUserRow[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [pending, setPending] = useState<PendingAction>(null)

  const loadUsers = useCallback(async (q: string) => {
    setLoading(true)
    setError(null)
    try {
      const params = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''
      const res = await fetch(`/api/admin/users${params}`)
      const data = (await res.json()) as {
        users?: AdminUserRow[]
        error?: string
      }
      if (!res.ok) {
        setError(data.error ?? 'Chargement impossible.')
        setUsers([])
        return
      }
      setUsers(data.users ?? [])
    } catch {
      setError('Chargement impossible.')
      setUsers([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadUsers('')
  }, [loadUsers])

  const runConfirmed = async () => {
    if (!pending) return
    const { user, type } = pending
    setPending(null)
    setBusyId(user.id)
    setError(null)
    setMessage(null)

    try {
      if (type === 'block' || type === 'unblock') {
        const res = await fetch(`/api/admin/users/${user.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: type }),
        })
        const data = (await res.json()) as { error?: string }
        if (!res.ok) {
          setError(data.error ?? 'Action impossible.')
          return
        }
        setMessage(
          type === 'block'
            ? `Compte « ${user.username} » bloqué.`
            : `Compte « ${user.username} » débloqué.`
        )
      } else if (type === 'delete') {
        const res = await fetch(`/api/admin/users/${user.id}`, {
          method: 'DELETE',
        })
        const data = (await res.json()) as { error?: string }
        if (!res.ok) {
          setError(data.error ?? 'Suppression impossible.')
          return
        }
        setMessage(`Compte « ${user.username} » supprimé.`)
      } else if (type === 'reset') {
        const res = await fetch(`/api/admin/users/${user.id}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'reset-password' }),
        })
        const data = (await res.json()) as {
          error?: string
          temporaryPassword?: string
        }
        if (!res.ok) {
          setError(data.error ?? 'Réinitialisation impossible.')
          return
        }
        setMessage(
          `Nouveau mot de passe pour « ${user.username} » : ${data.temporaryPassword}`
        )
      }
      await loadUsers(query)
    } catch {
      setError('Action impossible.')
    } finally {
      setBusyId(null)
    }
  }

  const confirmCopy = (() => {
    if (!pending) {
      return { title: '', message: '', confirmLabel: 'OK', danger: false }
    }
    if (pending.type === 'block') {
      return {
        title: 'Bloquer le compte ?',
        message: `Bloquer « ${pending.user.username} » ? Le joueur ne pourra plus se connecter.`,
        confirmLabel: 'Bloquer',
        danger: true,
      }
    }
    if (pending.type === 'unblock') {
      return {
        title: 'Débloquer le compte ?',
        message: `Rétablir l’accès pour « ${pending.user.username} » ?`,
        confirmLabel: 'Débloquer',
        danger: false,
      }
    }
    if (pending.type === 'delete') {
      return {
        title: 'Supprimer le compte ?',
        message: `Supprimer définitivement « ${pending.user.username} » ?`,
        confirmLabel: 'Supprimer',
        danger: true,
      }
    }
    return {
      title: 'Réinitialiser le mot de passe ?',
      message: `Générer un nouveau mot de passe pour « ${pending.user.username} » ?`,
      confirmLabel: 'Réinitialiser',
      danger: false,
    }
  })()

  return (
    <div className="admin-users-panel">
      <form
        className="admin-users-panel__search"
        onSubmit={(e) => {
          e.preventDefault()
          void loadUsers(query)
        }}
      >
        <label className="admin-users-panel__search-field">
          <span className="admin-users-panel__search-label">Recherche</span>
          <input
            className="admin-users-panel__search-input"
            type="search"
            name="q"
            placeholder="Pseudo ou e-mail"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            disabled={loading}
          />
        </label>
        <button
          type="submit"
          className="admin-users-panel__search-submit"
          disabled={loading}
        >
          Filtrer
        </button>
      </form>

      {error ? <p className="admin-users-panel__error">{error}</p> : null}
      {message ? (
        <p className="admin-users-panel__message" role="status">
          {message}
        </p>
      ) : null}

      {loading ? (
        <p className="admin-users-panel__loading" role="status">
          Chargement des comptes…
        </p>
      ) : users.length === 0 ? (
        <p className="admin-users-panel__empty">Aucun compte trouvé.</p>
      ) : (
        <ul className="admin-users-panel__list">
          {users.map((user) => {
            const locked = user.isSelf || user.isAdmin
            const busy = busyId === user.id
            return (
              <li
                key={user.id}
                className={[
                  'admin-users-panel__item',
                  user.blocked ? 'admin-users-panel__item--blocked' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <div className="admin-users-panel__identity">
                  <span className="admin-users-panel__username">
                    {user.username}
                    {user.isSelf ? ' (toi)' : ''}
                    {user.isAdmin ? ' · admin' : ''}
                  </span>
                  <span className="admin-users-panel__email">{user.email}</span>
                  <span className="admin-users-panel__meta">
                    {user.blocked ? 'Bloqué · ' : ''}
                    {user.points} pts · {user.wins}V / {user.losses}D ·{' '}
                    {new Date(user.createdAt).toLocaleDateString('fr-FR')}
                  </span>
                </div>
                <div className="admin-users-panel__actions">
                  <button
                    type="button"
                    className="admin-users-panel__action"
                    disabled={locked || busy}
                    onClick={() =>
                      setPending({
                        type: user.blocked ? 'unblock' : 'block',
                        user,
                      })
                    }
                  >
                    {user.blocked ? 'Débloquer' : 'Bloquer'}
                  </button>
                  <button
                    type="button"
                    className="admin-users-panel__action"
                    disabled={locked || busy}
                    onClick={() => setPending({ type: 'reset', user })}
                  >
                    Reset MDP
                  </button>
                  <button
                    type="button"
                    className="admin-users-panel__action admin-users-panel__action--danger"
                    disabled={locked || busy}
                    onClick={() => setPending({ type: 'delete', user })}
                  >
                    Supprimer
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(pending)}
        title={confirmCopy.title}
        message={confirmCopy.message}
        confirmLabel={confirmCopy.confirmLabel}
        danger={confirmCopy.danger}
        onCancel={() => setPending(null)}
        onConfirm={() => void runConfirmed()}
      />
    </div>
  )
}
