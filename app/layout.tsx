import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Pong AI',
  description: 'Jeu de pong controler par des IA pour les challenger',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  )
}

