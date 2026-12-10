import type { Metadata } from 'next';
import Script from 'next/script';
import '@fontsource/bayon/latin-400.css';
import '@fontsource-variable/plus-jakarta-sans/wght.css';
import '@fontsource-variable/jetbrains-mono/wght.css';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import './globals.css';

const rawGaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ?? '';
const gaMeasurementId = /^G-[A-Za-z0-9_-]+$/.test(rawGaId) ? rawGaId : null;

const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'MacPet — The Sentient Apple Silicon Desktop Dog',
  description:
    'A pure, living flat 2D vector dog written in Rust that trots across your macOS desktop and reacts to Apple Silicon thermals, ambient light, Touch ID, and motion.',
  icons: {
    icon: '/assets/macpet-icon.png',
    apple: '/assets/macpet-icon.png',
  },
  openGraph: {
    title: 'MacPet — The Sentient Apple Silicon Desktop Dog',
    description:
      'Adopt a pure-Rust desktop dog for macOS 13+. Reacts to chip thermals, ambient light, Touch ID, and motion.',
    type: 'website',
    images: ['/assets/macpet-icon.png'],
  },
  twitter: {
    card: 'summary',
    title: 'MacPet — Apple Silicon Desktop Dog',
    description: 'A living flat-vector dog for your macOS desktop, written in Rust.',
    images: ['/assets/macpet-icon.png'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
        <Analytics />
        <SpeedInsights />
        {gaMeasurementId && (
          <>
            <Script id="google-analytics-init" strategy="beforeInteractive">
              {`window.dataLayer = window.dataLayer || [];
function gtag(){window.dataLayer.push(arguments);}
window.gtag = gtag;
gtag('js', new Date());
gtag('config', ${JSON.stringify(gaMeasurementId)});`}
            </Script>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaMeasurementId}`}
              strategy="afterInteractive"
            />
          </>
        )}
      </body>
    </html>
  );
}
