import {redirect} from 'next/navigation';import {isAdmin,adminConfigured} from '@/lib/auth';import AdminLogin from '@/components/AdminLogin';
import type {Metadata} from 'next';
export const metadata:Metadata={title:'Private Admin Login',robots:{index:false,follow:false}};
export const dynamic='force-dynamic';export default async function Login(){if(await isAdmin())redirect('/admin');return <AdminLogin configured={adminConfigured()}/>}
