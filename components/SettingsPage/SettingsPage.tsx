'use client'

import Link from 'next/link'
import ThemeToggle from '@/components/ThemeToggle/ThemeToggle'
import './SettingsPage.css'

/**
 * Page paramètres (thème, etc.).
 */
export default function SettingsPage() {
  return (
    <div className="settings-page">
      <div className="settings-page__container">
        <h1 className="settings-page__title">Paramètres</h1>
        <p className="settings-page__hint">
          Personnalise l’apparence et les options de Pong AI.
        </p>

        <section className="settings-page__section" aria-labelledby="settings-appearance">
          <h2 id="settings-appearance" className="settings-page__section-title">
            Apparence
          </h2>
          <div className="settings-page__row">
            <span className="settings-page__label">Thème</span>
            <ThemeToggle />
          </div>
        </section>

        <div className="settings-page__actions">
          <Link className="settings-page__back" href="/">
            Retour au menu
          </Link>
        </div>
      </div>
    </div>
  )
}
