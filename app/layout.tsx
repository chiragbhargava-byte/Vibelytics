import type { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/next';
import { Commissioner, Red_Hat_Display, Spline_Sans_Mono } from 'next/font/google';
import './globals.css';

const redHatDisplay = Red_Hat_Display({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-red-hat-display',
  display: 'swap',
});

const commissioner = Commissioner({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-commissioner',
  display: 'swap',
});

const splineSansMono = Spline_Sans_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-spline-sans-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Vibelytics — Test Your Vibe-Coded App',
  description:
    'Full-stack audit and plain-English AI fix generator for AI-built web apps. Paste a live URL or GitHub repository to test Frontend, Backend, Database, Security, and SEO.',
  openGraph: {
    title: 'Vibelytics — Test Your Vibe-Coded App',
    description:
      'Full-stack audit and plain-English AI fix generator for AI-built web apps. Paste a live URL or GitHub repository to test Frontend, Backend, Database, Security, and SEO.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Vibelytics — Test Your Vibe-Coded App',
    description:
      'Full-stack audit and plain-English AI fix generator for AI-built web apps.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`scroll-smooth ${redHatDisplay.variable} ${commissioner.variable} ${splineSansMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="bg-surface text-on-surface font-body antialiased selection:bg-primary-container selection:text-on-primary-container"
      >
        {children}
        <Analytics />
      </body>
    </html>
  );
}
