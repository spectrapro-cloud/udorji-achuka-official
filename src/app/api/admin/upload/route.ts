import { NextResponse } from 'next/server';
import { isAdmin, sameOrigin } from '@/lib/auth';
import { randomUUID } from 'node:crypto';
import { uploadSiteMedia } from '@/lib/supabase';

export const runtime='nodejs';
const types:Record<string,string> = {
  'image/jpeg':'jpg','image/png':'png','image/webp':'webp',
  'audio/mpeg':'mp3','audio/mp4':'m4a','audio/wav':'wav','audio/ogg':'ogg',
};

export async function POST(req:Request) {
  if (!sameOrigin(req) || !await isAdmin()) return NextResponse.json({error:'Unauthorized'},{status:401});
  let form:FormData;
  try { form=await req.formData(); } catch { return NextResponse.json({error:'Invalid upload'},{status:400}); }
  const file=form.get('file');
  if (!(file instanceof File)) return NextResponse.json({error:'Choose a file'},{status:400});
  const ext=types[file.type];
  if (!ext || file.size>25*1024*1024 || file.size<10) {
    return NextResponse.json({error:'Use JPG, PNG, WebP or MP3/M4A/WAV/OGG files under 25 MB.'},{status:400});
  }
  const data=Buffer.from(await file.arrayBuffer());
  const valid:Record<string,boolean> = {
    jpg:data[0]===0xff&&data[1]===0xd8,
    png:data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),
    webp:data.toString('ascii',0,4)==='RIFF'&&data.toString('ascii',8,12)==='WEBP',
    mp3:data.toString('ascii',0,3)==='ID3'||data[0]===0xff,
    m4a:data.toString('ascii',4,8)==='ftyp',
    wav:data.toString('ascii',0,4)==='RIFF'&&data.toString('ascii',8,12)==='WAVE',
    ogg:data.toString('ascii',0,4)==='OggS',
  };
  if (!valid[ext]) return NextResponse.json({error:'File signature does not match its type.'},{status:400});
  const objectPath=`${new Date().toISOString().slice(0,10)}/${randomUUID()}.${ext}`;
  try {
    const path=await uploadSiteMedia(objectPath,file,data);
    return NextResponse.json({path});
  } catch (error) {
    console.error('Supabase upload failed:',error);
    return NextResponse.json({error:'Upload storage is unavailable. Check Supabase environment configuration.'},{status:503});
  }
}
