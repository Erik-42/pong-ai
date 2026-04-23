import type { Metadata } from 'next'
import './globals.css'
import Providers from '@/app/providers'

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
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}

