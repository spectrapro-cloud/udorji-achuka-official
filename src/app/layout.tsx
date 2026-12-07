import type { Metadata } from 'next';
import './globals.css';
import './promax-foundation.css';
import { siteUrl } from '@/lib/site';
import {getSiteSettings} from '@/lib/site-settings';

export async function generateMetadata(): Promise<Metadata> {
  const base = await siteUrl();
  return {
    metadataBase: new URL(base),
    title: {
      default: 'PRINCE / Udorji Achuka / EZENWANTA — The Modern African Icon',
      template: '%s | PRINCE / Udorji Achuka / EZENWANTA',
    },
    description:
      'The official artist website of PRINCE / Udorji Achuka / EZENWANTA — music, cultural heritage and stories rooted in Abbi-Echalla, Abbi, Ndokwa West Local Government Area, Delta State, Nigeria.',
    keywords: [
      'PRINCE / Udorji Achuka / EZENWANTA',
      'Udorji Achuka',
      'Ezenwanta',
      'Ndokwa traditional music',
      'Abbi-Echalla',
      'Abbi Delta State Nigeria',
      'Nigerian traditional music',
    ],
    openGraph: {
      type: 'website',
      url: base,
      title: 'PRINCE / Udorji Achuka / EZENWANTA — The Modern African Icon',
      description: 'Official artist website. Music and cultural heritage rooted in Abbi, Delta State, Nigeria.',
      images: [{ url: homeSEO.ogImage || '/images/udorji-original.jpg', width: 605, height: 750, alt: 'PRINCE / Udorji Achuka / EZENWANTA' }],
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
