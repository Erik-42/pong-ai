import type { ReactNode } from 'react'
import Link from 'next/link'
import './LegalDoc.css'

type LegalDocProps = {
  title: string
  updatedAt: string
  children: ReactNode
}

/**
 * Conteneur réutilisable pour pages légales.
 */
export default function LegalDoc({ title, updatedAt, children }: LegalDocProps) {
  return (
    <main className="legal-doc">
      <div className="legal-doc__container">
        <p className="legal-doc__back">
          <Link className="legal-doc__back-link" href="/">
            ← Retour au jeu
          </Link>
        </p>
        <h1 className="legal-doc__title">{title}</h1>
        <p className="legal-doc__meta">Dernière mise à jour : {updatedAt}</p>
        <article className="legal-doc__body">{children}</article>
      </div>
    </main>
  )
}
