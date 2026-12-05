import type { Metadata } from 'next';
import './globals.css';
import { siteUrl } from '@/lib/site';

export async function generateMetadata(): Promise<Metadata> {
  const base = await siteUrl();
  return {
    metadataBase: new URL(base),
    title: {
      default: 'UDORJI ACHUKA | Prince Ezenwanta — The Voice of Ukwuani Heritage',
      template: '%s | UDORJI ACHUKA',
    },
    description:
      'The official home of Udorji Achuka, Prince Ezenwanta. Ukwuani traditional music, cultural heritage and stories from Abbi, Delta State, Nigeria.',
    keywords: [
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
      title: 'UDORJI ACHUKA — Prince Ezenwanta',
      description: 'The Voice of Ukwuani Heritage. Tradition Lives. Music Unites.',
      images: [{ url: '/images/udorji-original.jpg', width: 605, height: 750, alt: 'Udorji Achuka' }],
    },
    robots: { index: true, follow: true },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
