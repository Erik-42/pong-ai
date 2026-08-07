'use client'

import Link from 'next/link'
import { useSession } from 'next-auth/react'
import ThemeToggle from '@/components/ThemeToggle/ThemeToggle'
import ProfileForm from '@/components/ProfileForm/ProfileForm'
import PasswordForm from '@/components/PasswordForm/PasswordForm'
import './SettingsPage.css'

/**
 * Page paramètres : thème, profil, mot de passe.
 */
export default function SettingsPage() {
  const { status } = useSession()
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

        <div className="settings-page__actions">
          <Link className="settings-page__back" href="/play">
            Retour au menu
          </Link>
        </div>
      </div>
    </div>
  )
}
