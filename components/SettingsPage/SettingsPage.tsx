'use client'

import Link from 'next/link'
import { useSession } from 'next-auth/react'
import ThemeToggle from '@/components/ThemeToggle/ThemeToggle'
import ProfileForm from '@/components/ProfileForm/ProfileForm'
import PasswordForm from '@/components/PasswordForm/PasswordForm'
import DeleteAccountForm from '@/components/DeleteAccountForm/DeleteAccountForm'
import './SettingsPage.css'

/**
 * Page paramètres : thème, profil, mot de passe, suppression, lien admin.
 */
export default function SettingsPage() {
  const { data: session, status } = useSession()
  const authenticated = status === 'authenticated'

  return (
    <div className="settings-page">
      <div className="settings-page__container">
        <h1 className="settings-page__title">Paramètres</h1>
        <p className="settings-page__hint">
          Personnalise l’apparence et ton compte Pong AI.
        </p>

        <section
          className="settings-page__section"
          aria-labelledby="settings-appearance"
        >
          <h2 id="settings-appearance" className="settings-page__section-title">
            Apparence
          </h2>
          <div className="settings-page__row">
            <span className="settings-page__label">Thème</span>
            <ThemeToggle />
          </div>
        </section>

        <section
          className="settings-page__section"
          aria-labelledby="settings-profile"
        >
          <h2 id="settings-profile" className="settings-page__section-title">
            Mes informations
          </h2>
          {authenticated ? (
            <ProfileForm />
          ) : (
            <p className="settings-page__login-hint">
              <Link className="settings-page__inline-link" href="/login">
                Connecte-toi
              </Link>{' '}
              pour modifier ton profil.
            </p>
          )}
        </section>

        <section
          className="settings-page__section"
          aria-labelledby="settings-password"
        >
          <h2 id="settings-password" className="settings-page__section-title">
            Mot de passe
          </h2>
          {authenticated ? (
            <PasswordForm />
          ) : (
            <p className="settings-page__login-hint">
              <Link className="settings-page__inline-link" href="/login">
                Connecte-toi
              </Link>{' '}
              pour changer ton mot de passe.
            </p>
          )}
        </section>

        <section
          className="settings-page__section settings-page__section--danger"
          aria-labelledby="settings-delete"
        >
          <h2 id="settings-delete" className="settings-page__section-title">
            Zone dangereuse
          </h2>
          {authenticated ? (
            <DeleteAccountForm />
          ) : (
            <p className="settings-page__login-hint">
              <Link className="settings-page__inline-link" href="/login">
                Connecte-toi
              </Link>{' '}
              pour gérer la suppression de ton compte.
            </p>
          )}
        </section>

        {authenticated && session?.user?.role === 'ADMIN' ? (
          <section
            className="settings-page__section"
            aria-labelledby="settings-admin"
          >
            <h2 id="settings-admin" className="settings-page__section-title">
              Administration
            </h2>
            <p className="settings-page__login-hint">
              Gère les comptes joueurs (blocage, suppression, mots de passe).
            </p>
            <div className="settings-page__actions settings-page__actions--inline">
              <Link className="settings-page__back" href="/admin">
                Ouvrir l’admin
              </Link>
            </div>
          </section>
        ) : null}

        <div className="settings-page__actions">
          <Link className="settings-page__back" href="/play">
            Retour au menu
          </Link>
        </div>
      </div>
    </div>
  )
}
