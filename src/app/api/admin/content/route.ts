import { NextResponse } from 'next/server';
import { isAdmin, sameOrigin } from '@/lib/auth';
import { getContent, saveContent, safeUrl, safeMedia, type Content } from '@/lib/content';
import { listEnquiries } from '@/lib/booking';
export const runtime='nodejs';
export const dynamic='force-dynamic';

export async function GET() {
  if (!await isAdmin()) return NextResponse.json({error:'Unauthorized'},{status:401});
  try {
    return NextResponse.json({content:await getContent(),enquiries:await listEnquiries()},{headers:{'Cache-Control':'no-store'}});
  } catch (error) {
    console.error('Admin content read failed:',error);
    return NextResponse.json({error:'Could not load site data. Check Supabase configuration.'},{status:503});
  }
}

export async function PUT(req:Request) {
  if (!sameOrigin(req)||!await isAdmin()) return NextResponse.json({error:'Unauthorized'},{status:401});
  let input:Content;
  try { input=await req.json(); } catch { return NextResponse.json({error:'Invalid JSON'},{status:400}); }
  if (!input||typeof input.biography!=='string'||input.biography.length>5000||
    typeof input.biographyMore!=='string'||input.biographyMore.length>8000||
    typeof input.heroNote!=='string'||input.heroNote.length>300||
    !Array.isArray(input.releases)||!Array.isArray(input.videos)||!Array.isArray(input.events)||
    !Array.isArray(input.gallery)||!Array.isArray(input.socials)||
    input.releases.length>200||input.videos.length>200||input.events.length>200||
    input.gallery.length>300||input.socials.length>30) {
    return NextResponse.json({error:'Content exceeds limits or is incomplete.'},{status:400});
  }
  const text=(v:unknown,max=500)=>typeof v==='string'&&v.length<=max;
  const media=(v:unknown)=>typeof v==='string'&&safeMedia(v);
  if (!input.releases.every(x=>text(x.id,80)&&text(x.title,160)&&['Album','Single'].includes(x.type)&&
      (!x.date||text(x.date,60))&&(!x.description||text(x.description,1500))&&
      (!x.artwork||media(x.artwork))&&(!x.audio||media(x.audio))&&(!x.platform||safeUrl(x.platform)))||
    !input.videos.every(x=>text(x.id,80)&&text(x.title,160)&&(!x.description||text(x.description,1500))&&
      /^[\w-]{11}$/.test(x.youtubeId)&&(!x.thumbnail||media(x.thumbnail)))||
    !input.events.every(x=>text(x.id,80)&&text(x.title,160)&&text(x.location,200)&&
      /^\d{4}-\d{2}-\d{2}$/.test(x.date)&&(!x.details||text(x.details,1500))&&(!x.link||safeUrl(x.link)))||
    !input.gallery.every(x=>text(x.id,80)&&text(x.title,160)&&media(x.src)&&
      ['Portraits','Behind the scenes','Cultural moments','Events'].includes(x.category))||
    !input.socials.every(x=>text(x.label,70)&&safeUrl(x.url))) {
    return NextResponse.json({error:'Please review media paths, video IDs, dates and links.'},{status:400});
  }
  try { await saveContent(input); return NextResponse.json({ok:true}); }
  catch (error) {
    console.error('Admin content save failed:',error);
    return NextResponse.json({error:'Could not save content to Supabase.'},{status:503});
  }
}
