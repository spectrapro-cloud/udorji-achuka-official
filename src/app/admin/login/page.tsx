import {redirect} from 'next/navigation';import {isAdmin,adminConfigured} from '@/lib/auth';import AdminLogin from '@/components/AdminLogin';
export const dynamic='force-dynamic';export default async function Login(){if(await isAdmin())redirect('/admin');return <AdminLogin configured={adminConfigured()}/>}
