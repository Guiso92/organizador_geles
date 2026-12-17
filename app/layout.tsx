import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { SerwistProvider } from '@/components/pwa/serwist-provider'
import './globals.css'

const APP_NAME = 'Organizador de geles'
const APP_DESCRIPTION =
  'Organizá muestras de inmunofijación, distribuí geles y ubicá tubos durante la corrida de laboratorio.'

export const metadata: Metadata = {
  applicationName: APP_NAME,
  title: 'Organizador de geles | Core Lab',
  description: APP_DESCRIPTION,
  generator: 'v0.app',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: APP_NAME,
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#00696d',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className="bg-background">
      <body className="antialiased">
        <SerwistProvider>{children}</SerwistProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
