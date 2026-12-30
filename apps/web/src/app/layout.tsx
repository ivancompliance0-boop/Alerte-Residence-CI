import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/fraunces/wght.css';
import './globals.css';
import { AuthProvider } from '../lib/auth/context';
import { LanguageProvider } from '../lib/i18n/context';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';

export const metadata: Metadata = {
  title: 'Alerte Résidence — Résidences Meublées & Gestion Locative en Côte d\'Ivoire',
  description:
    'Alerte Résidence : trouvez, comparez et réservez en toute confiance votre séjour idéal à Abidjan et en Côte d\'Ivoire. Solution SaaS pour propriétaires et gérants de résidences.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/favicon.ico',
  },
};

export const viewport: Viewport = {
  themeColor: '#ffffff',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body>
        <LanguageProvider>
          <AuthProvider>
            <SiteHeader />
            <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
              {children}
            </main>
            <SiteFooter />
            {/* Réserve la place de la barre d'onglets fixe sur téléphone */}
            <div className="lg:hidden h-16 pb-[env(safe-area-inset-bottom)] box-content" aria-hidden />
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
