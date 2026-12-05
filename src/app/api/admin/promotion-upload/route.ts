import { NextResponse } from 'next/server';
import { isAdmin, sameOrigin } from '@/lib/auth';
import { randomUUID } from 'node:crypto';
export const runtime = 'nodejs';
const bucket = 'artist-promotion-private';
const allowed = new Set(['image/jpeg','image/png','image/webp','audio/mpeg','audio/mp4','audio/wav','audio/ogg','video/mp4','video/webm','video/quicktime']);
function validSignature(data: Buffer, type: string) {
  if (type === 'image/jpeg') return data[0]===0xff && data[1]===0xd8;
  if (type === 'image/png') return data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  if (type === 'image/webp') return data.toString('ascii',0,4)==='RIFF' && data.toString('ascii',8,12)==='WEBP';
  if (type === 'audio/mpeg') return data.toString('ascii',0,3)==='ID3' || data[0]===0xff;
  if (type === 'audio/mp4' || type === 'video/mp4' || type === 'video/quicktime') return data.toString('ascii',4,8)==='ftyp';
  if (type === 'audio/wav') return data.toString('ascii',0,4)==='RIFF' && data.toString('ascii',8,12)==='WAVE';
  if (type === 'audio/ogg') return data.toString('ascii',0,4)==='OggS';
  if (type === 'video/webm') return data.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3]));
  return false;
}
export async function POST(req: Request) {
  if (!sameOrigin(req) || !await isAdmin()) return NextResponse.json({error:'Unauthorized'},{status:401});
  let form: FormData;
  try { form=await req.formData(); } catch { return NextResponse.json({error:'Invalid upload.'},{status:400}); }
  const file=form.get('file');
  if (!(file instanceof File) || !allowed.has(file.type)) return NextResponse.json({error:'Choose a supported image, audio or video file.'},{status:400});
  const limit=file.type.startsWith('video/')?100*1024*1024:25*1024*1024;
  if (file.size<10 || file.size>limit) return NextResponse.json({error:'Images and audio must be under 25 MB; videos must be under 100 MB.'},{status:400});
  const data=Buffer.from(await file.arrayBuffer());
  if (!validSignature(data,file.type)) return NextResponse.json({error:'File signature does not match its declared type.'},{status:400});
  const ext:Record<string,string>={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','audio/mpeg':'mp3','audio/mp4':'m4a','audio/wav':'wav','audio/ogg':'ogg','video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov'};
  const name=randomUUID()+'.'+ext[file.type];
  const base=process.env.SUPABASE_URL?.replace(/\\/+$/,'');
  const key=process.env.SUPABASE_SECRET_KEY;
  if (!base || !key) return NextResponse.json({error:'Private media storage is not configured.'},{status:503});
  try {
    const response=await fetch(base+'/storage/v1/object/'+bucket+'/'+name,{method:'POST',headers:{apikey:key,'Content-Type':file.type,'x-upsert':'false','cache-control':'3600'},body:data,cache:'no-store'});
    if(!response.ok) return NextResponse.json({error:'Private media storage rejected this upload.'},{status:502});
    return NextResponse.json({path:'storage://'+bucket+'/'+name});
  } catch { return NextResponse.json({error:'Private media storage is unavailable.'},{status:503}); }
}
