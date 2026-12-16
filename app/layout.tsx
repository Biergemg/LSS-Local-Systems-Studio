import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { Inter_Tight } from 'next/font/google';
import TrackingConsent from '@/components/ui/TrackingConsent';
import './globals.css';
import { SITE } from '@/data/content';
import { organizationSchema, websiteSchema } from '@/lib/schema';
import { GA_ID, META_PIXEL_ID } from '@/lib/analytics';

/* Tipografías del manual de marca: Inter Tight (texto, autoalojada por next/font en el build) y Space Grotesk (titulares, local, OFL). */
const body = Inter_Tight({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-body', display: 'swap' });
const display = localFont({ src: './fonts/space-grotesk-latin-wght-normal.woff2', weight: '300 700', variable: '--font-display', display: 'swap' });

const siteUrl = SITE.url;
const siteTitle = SITE.title;
const siteDescription = SITE.description;
const ogImage = `${SITE.url}/og-image.png`;

export const viewport: Viewport = { themeColor: '#0B0B0B', colorScheme: 'dark', viewportFit: 'cover' };

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: SITE.title,
  description: SITE.description,
  alternates: { canonical: '/' },
  robots: { index: true, follow: true },
  openGraph: {
    type: 'website',
    locale: 'es_MX',
    url: '/',
    siteName: siteTitle,
    title: siteTitle,
    description: siteDescription,
    images: [{ url: ogImage, width: 1200, height: 630, alt: siteTitle }]
  },
  twitter: {
    card: 'summary_large_image',
    title: siteTitle,
    description: siteDescription,
    images: [ogImage]
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-MX" className={`${body.variable} ${display.variable}`}>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify([organizationSchema, websiteSchema]) }}
        />
        {children}
        <TrackingConsent pixelId={META_PIXEL_ID} gaId={GA_ID} />
      </body>
    </html>
  );
}
