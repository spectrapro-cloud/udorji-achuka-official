import { redirect } from 'next/navigation';
import Link from 'next/link';
import { isAdmin } from '@/lib/auth';
import PromotionStudio from '@/components/PromotionStudio';
export const dynamic = 'force-dynamic';
export default async function StudioPage() {
  if (!await isAdmin()) redirect('/admin/login');
  return <main className="promotion-page"><header className="promotion-header"><Link href="/admin">← BACK TO MANAGEMENT</Link><span>PRINCE EZENWANTA · PRIVATE WORKSPACE</span></header><PromotionStudio /></main>;
}
