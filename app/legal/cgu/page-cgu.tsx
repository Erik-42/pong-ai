import LegalDoc from '@/components/LegalDoc/LegalDoc'
import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'CGU — Pong AI',
  description: 'Termes et conditions d’utilisation de Pong AI',
}

export default function CguPage() {
  return (
    <LegalDoc title="Termes et conditions d’utilisation" updatedAt="23 avril 2026">
      <h2>1. Acceptation</h2>
      <p>
        En accédant à l’application Pong AI et en l’utilisant, vous acceptez les
        présentes conditions. Sinon, vous ne devez pas utiliser le service.
      </p>

      <h2>2. Description du service</h2>
      <p>Pong AI permet de créer un compte, jouer (multijoueur / IA), consulter historique et classements.</p>
      <p>
        Domaine de production prévu :{' '}
        <a href="https://pong-ai.basillecorp.dev">https://pong-ai.basillecorp.dev</a>
      </p>

      <h2>3. Conditions d’accès</h2>
      <p>
        Certaines fonctionnalités exigent un compte. Vous êtes responsable de la
        confidentialité de vos identifiants.
      </p>

      <h2>4. Règles d’utilisation</h2>
      <ul>
        <li>Fournir des informations exactes à l’inscription</li>
        <li>Usage loyal du service</li>
        <li>Pas de perturbation, triche ou automatisation abusive</li>
        <li>Pas d’accès non autorisé ni d’injection de code</li>
      </ul>

      <h2>5. Compte utilisateur</h2>
      <p>
        L’éditeur peut suspendre ou supprimer un compte en cas de non-respect,
        fraude, ou obligation légale. Suppression possible selon la politique de
        confidentialité.
      </p>

      <h2>6. Propriété intellectuelle</h2>
      <p>
        Code, design, graphismes et logos sont protégés. Reproduction non
        autorisée interdite sauf mention contraire.
      </p>

      <h2>7. Disponibilité</h2>
      <p>
        Service fourni « en l’état », pouvant évoluer, être interrompu pour
        maintenance, ou partiellement arrêté.
      </p>

      <h2>8. Limitation de responsabilité</h2>
      <p>
        Dans les limites légales, l’éditeur n’est pas responsable des
        indisponibilités temporaires, pertes dues à un incident externe, ou
        dommages indirects.
      </p>

      <h2>9. Données personnelles</h2>
      <p>
        Voir la{' '}
        <Link href="/legal/confidentialite">politique de confidentialité</Link>.
      </p>

      <h2>10–12. Modifications, droit applicable, contact</h2>
      <p>
        Les conditions peuvent être modifiées ; la date de mise à jour fait foi.
        Droit applicable au pays de l’éditeur. Contact :{' '}
        <a href="mailto:contact@pong-ai.basillecorp.dev">
          contact@pong-ai.basillecorp.dev
        </a>
        .
      </p>
    </LegalDoc>
  )
}
