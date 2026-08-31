import LegalDoc from '@/components/LegalDoc/LegalDoc'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Confidentialité — Pong AI',
  description: 'Politique de confidentialité de Pong AI',
}

export default function ConfidentialitePage() {
  return (
    <LegalDoc title="Politique de confidentialité" updatedAt="23 avril 2026">
      <h2>1. Objet</h2>
      <p>
        Cette politique explique comment Pong AI collecte, utilise et protège les
        données personnelles des utilisateurs.
      </p>

      <h2>2. Responsable du traitement</h2>
      <p>
        Éditeur du projet Pong AI. Domaine :{' '}
        <a href="https://pong-ai.basillecorp.dev">pong-ai.basillecorp.dev</a>.
        Contact :{' '}
        <a href="mailto:contact@pong-ai.basillecorp.dev">
          contact@pong-ai.basillecorp.dev
        </a>
        .
      </p>

      <h2>3. Données collectées</h2>
      <ul>
        <li>Compte : username, email, mot de passe hashé</li>
        <li>Session : identifiants techniques de session</li>
        <li>Jeu : mode, score, durée, participants, résultat</li>
        <li>Technique minimale : logs / erreurs (sécurité, maintenance)</li>
      </ul>
      <p>Pas de données sensibles au sens RGPD.</p>

      <h2>4. Finalités</h2>
      <ul>
        <li>Gérer les comptes et l’authentification</li>
        <li>Fournir le jeu et les classements</li>
        <li>Sécuriser et maintenir le service</li>
      </ul>

      <h2>5. Bases légales</h2>
      <p>
        Exécution du contrat (compte / jeu), intérêt légitime (sécurité), et
        consentement le cas échéant.
      </p>

      <h2>6. Conservation</h2>
      <p>
        Données de compte tant que le compte existe ; données de parties selon
        besoins de classement / historique ; logs techniques sur durée limitée.
      </p>

      <h2>7. Destinataires</h2>
      <p>
        Accès limité à l’éditeur et prestataires d’hébergement strictement
        nécessaires. Pas de vente de données.
      </p>

      <h2>8. Droits</h2>
      <p>
        Accès, rectification, effacement, limitation, opposition, portabilité —
        via{' '}
        <a href="mailto:contact@pong-ai.basillecorp.dev">
          contact@pong-ai.basillecorp.dev
        </a>
        .
      </p>

      <h2>9. Sécurité</h2>
      <p>
        Hash des mots de passe, sessions sécurisées, mesures raisonnables contre
        l’accès non autorisé.
      </p>

      <h2>10. Contact</h2>
      <p>
        <a href="mailto:contact@pong-ai.basillecorp.dev">
          contact@pong-ai.basillecorp.dev
        </a>
      </p>
    </LegalDoc>
  )
}
