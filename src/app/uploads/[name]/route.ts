import { promises as fs } from 'node:fs';
import path from 'node:path';
import { getDataDir } from '@/lib/storage';
export const runtime='nodejs';export const dynamic='force-dynamic';
const mime:Record<string,string>={jpg:'image/jpeg',png:'image/png',webp:'image/webp',mp3:'audio/mpeg',m4a:'audio/mp4',wav:'audio/wav',ogg:'audio/ogg'};
export async function GET(_req:Request,{params}:{params:Promise<{name:string}>}){
 const {name}=await params;
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|mp3|m4a|wav|ogg)$/.test(name))return new Response('Not found',{status:404});
 const ext=name.split('.').pop()!;
 try{const data=await fs.readFile(path.join(getDataDir(),'uploads',name));return new Response(new Uint8Array(data),{headers:{'Content-Type':mime[ext],'X-Content-Type-Options':'nosniff','Cache-Control':'public, max-age=31536000, immutable'}})}catch{return new Response('Not found',{status:404})}
}
