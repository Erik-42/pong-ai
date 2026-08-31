import Link from 'next/link'
import './SiteFooter.css'

/**
 * Pied de page global — liens légaux + contact.
 */
export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <nav className="site-footer__nav" aria-label="Informations légales">
        <Link className="site-footer__link" href="/legal/cgu">
          CGU
        </Link>
        <span className="site-footer__sep" aria-hidden>
          ·
        </span>
        <Link className="site-footer__link" href="/legal/confidentialite">
          Confidentialité
        </Link>
        <span className="site-footer__sep" aria-hidden>
          ·
        </span>
        <a
          className="site-footer__link"
          href="mailto:contact@pong-ai.basillecorp.dev"
        >
          Contact
        </a>
      </nav>
      <p className="site-footer__copy">Pong AI · GPL-3.0</p>
    </footer>
  )
}
