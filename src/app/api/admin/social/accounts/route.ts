import { NextResponse } from 'next/server';
import { isAdmin,sameOrigin } from '@/lib/auth';
import { listConnections,removeConnection } from '@/lib/social-connections';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function GET(){if(!await isAdmin())return NextResponse.json({error:'Unauthorized'},{status:401});try{return NextResponse.json({accounts:await listConnections()},{headers:{'Cache-Control':'no-store'}})}catch{return NextResponse.json({error:'Social connection storage is unavailable.'},{status:503})}}
export async function DELETE(req:Request){if(!sameOrigin(req)||!await isAdmin())return NextResponse.json({error:'Unauthorized'},{status:401});const id=new URL(req.url).searchParams.get('id');if(!id||id.length>80)return NextResponse.json({error:'Valid connection ID required.'},{status:400});try{await removeConnection(id);return NextResponse.json({ok:true})}catch{return NextResponse.json({error:'Could not disconnect account.'},{status:503})}}
