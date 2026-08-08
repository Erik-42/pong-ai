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

const fontHref =
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Press+Start+2P&family=VT323&display=swap'

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link rel="stylesheet" href={fontHref} />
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
