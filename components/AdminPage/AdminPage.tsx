'use client'

import Link from 'next/link'
import { useSession } from 'next-auth/react'
import AdminUsersPanel from '@/components/AdminUsersPanel/AdminUsersPanel'
import './AdminPage.css'

/**
 * Espace administration des comptes joueurs.
 */
export default function AdminPage() {
  const { data: session, status } = useSession()
  const isAdmin = session?.user?.role === 'ADMIN'

  return (
    <div className="admin-page">
      <div className="admin-page__container">
        <h1 className="admin-page__title">Administration</h1>
        <p className="admin-page__hint">
          Gère les comptes joueurs : blocage, suppression et réinitialisation
          des mots de passe.
        </p>

        {status === 'loading' ? (
          <p className="admin-page__status" role="status">
            Vérification de la session…
          </p>
        ) : !isAdmin ? (
          <p className="admin-page__status">
            Accès réservé aux administrateurs.{' '}
            <Link className="admin-page__link" href="/play">
              Retour au menu
            </Link>
          </p>
        ) : (
          <AdminUsersPanel />
        )}

        <div className="admin-page__actions">
          <Link className="admin-page__back" href="/settings">
            Paramètres
          </Link>
          <Link className="admin-page__back admin-page__back--secondary" href="/play">
            Menu
          </Link>
        </div>
      </div>
    </div>
  )
}
