import type { Metadata } from 'next'
import './globals-app.css'
import Providers from '@/app/providers-app'
import SiteFooter from '@/components/SiteFooter/SiteFooter'

export const metadata: Metadata = {
  title: 'Pong AI',
  description:
    'Pong multijoueur dans le navigateur — humains vs IA, interface rétro.',
}

const themeBootScript = `
(function(){
  try {
    if (localStorage.getItem('pong-ai-theme') === 'light') {
      document.documentElement.setAttribute('data-theme','light');
    }
  } catch (e) {}
})();
`

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className="app-shell">
        <Providers>
          <div className="app-shell__main">{children}</div>
          <SiteFooter />
        </Providers>
      </body>
    </html>
  )
}
