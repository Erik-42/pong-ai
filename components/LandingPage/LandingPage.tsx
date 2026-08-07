import Link from 'next/link'
import Image from 'next/image'
import LandingFeature from '@/components/LandingFeature/LandingFeature'
import './LandingPage.css'

export default function LandingPage() {
  return (
    <main className="landing-page">
      <div className="landing-page__inner">
        <section className="landing-page__copy" aria-labelledby="landing-page-title">
          <div className="landing-page__copy-inner">
            <header className="landing-page__intro">
              <h1 id="landing-page-title" className="landing-page__brand">
                <span className="landing-page__brand-pong">PONG</span>{' '}
                <span className="landing-page__brand-ai">AI</span>
              </h1>
              <div className="landing-page__rule" aria-hidden="true" />
              <p className="landing-page__tagline">JOUEZ. DÉFIEZ. APPRENEZ.</p>
            </header>

            <p className="landing-page__lead">
              Pong AI est un jeu de Pong multijoueur jouable dans le navigateur,
              pensé pour mélanger affrontements humains et intelligence
              artificielle dans une interface rétro fidèle au jeu original.
            </p>

            <ul className="landing-page__features">
              <li className="landing-page__features-item">
                <LandingFeature
                  icon="multiplayer"
                  title="MULTIJOUEUR"
                  subtitle="Affrontez vos amis"
                />
              </li>
              <li className="landing-page__features-item">
                <LandingFeature
                  icon="ai"
                  title="IA ADAPTATIVE"
                  subtitle="Un défi à votre niveau"
                />
              </li>
              <li className="landing-page__features-item">
                <LandingFeature
                  icon="browser"
                  title="JOUABLE DANS"
                  subtitle="LE NAVIGATEUR"
                />
              </li>
            </ul>

            <div className="landing-page__cta">
              <Link className="landing-page__play" href="/play">
                JOUER MAINTENANT <span aria-hidden="true">&gt;</span>
              </Link>
              <p className="landing-page__reassure">
                AUCUN TÉLÉCHARGEMENT. AUCUNE INSCRIPTION. JUSTE DU PONG.
              </p>
            </div>
          </div>
        </section>

        <div className="landing-page__visual">
          <Image
            className="landing-page__crt"
            src="/hero-crt-screen-v4.png"
            alt="Écran CRT rétro affichant une partie de Pong"
            width={642}
            height={526}
            priority
            sizes="(max-width: 900px) 70vw, 48vw"
          />
        </div>
      </div>
    </main>
  )
}
