import type { Metadata } from 'next'
import SettingsPage from '@/components/SettingsPage/SettingsPage'

export const metadata: Metadata = {
  title: 'Paramètres — Pong AI',
  description: 'Réglages d’apparence et options de Pong AI',
}

export default function SettingsRoute() {
  return <SettingsPage />
}
