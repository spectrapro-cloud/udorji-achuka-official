import {redirect} from 'next/navigation';import {isAdmin} from '@/lib/auth';import AdminPanel from '@/components/AdminPanel';
import type {Metadata} from 'next';
export const metadata:Metadata={title:'Private Admin Workspace',robots:{index:false,follow:false}};
export const dynamic='force-dynamic';export default async function AdminPage(){if(!await isAdmin())redirect('/admin/login');return <AdminPanel/>}
