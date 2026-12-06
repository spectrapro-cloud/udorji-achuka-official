import type { Metadata } from 'next';
import { Fraunces, Inter } from 'next/font/google';
import './globals.css';
import { siteUrl } from '@/lib/site';

const display = Fraunces({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-display',
  display: 'swap',
});

const body = Inter({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
});

export async function generateMetadata(): Promise<Metadata> {
  const base = await siteUrl();
  return {
    metadataBase: new URL(base),
    title: {
      default: 'PRINCE | Udorji Achuka - Ezenwanta — Official Artist Website',
      template: '%s | PRINCE | Udorji Achuka - Ezenwanta',
    },
    description:
      'The official website of PRINCE | Udorji Achuka - Ezenwanta. Ukwuani traditional music, cultural heritage and stories from Abbi, Delta State, Nigeria.',
    keywords: [
      'PRINCE | Udorji Achuka - Ezenwanta',
      'Udorji Achuka',
      'Prince Ezenwanta',
      'Ukwuani traditional music',
      'Ukwuani music artist',
      'Abbi Delta State',
      'Ukwuani cultural heritage',
      'Nigerian traditional music',
    ],
    openGraph: {
      type: 'website',
      url: base,
      title: 'PRINCE | Udorji Achuka - Ezenwanta',
      description: 'Official artist website. Ukwuani traditional music and cultural heritage from Abbi, Delta State, Nigeria.',
      images: [{ url: '/images/udorji-original.jpg', width: 605, height: 750, alt: 'PRINCE | Udorji Achuka - Ezenwanta' }],
    },
    robots: { index: true, follow: true },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
