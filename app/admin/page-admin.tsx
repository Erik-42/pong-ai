import type { Metadata } from 'next'
import AdminPage from '@/components/AdminPage/AdminPage'

export const metadata: Metadata = {
  title: 'Administration — Pong AI',
  description: 'Gestion des comptes joueurs Pong AI',
  robots: { index: false, follow: false },
}

export default function AdminRoute() {
  return <AdminPage />
}
