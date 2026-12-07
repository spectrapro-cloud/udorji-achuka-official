import {promises as fs} from 'node:fs';
import path from 'node:path';
export const runtime='nodejs';export const dynamic='force-dynamic';
const mime:Record<string,string>={jpg:'image/jpeg',png:'image/png',webp:'image/webp',avif:'image/avif',mp3:'audio/mpeg',m4a:'audio/mp4',wav:'audio/wav',ogg:'audio/ogg',mp4:'video/mp4',webm:'video/webm',mov:'video/quicktime'};
export async function GET(req:Request,{params}:{params:Promise<{name:string}>}){
 const {name}=await params;
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|avif|mp3|m4a|wav|ogg|mp4|webm|mov)$/.test(name))return new Response('Not found',{status:404});
 const ext=name.split('.').pop()!;
 let handle:Awaited<ReturnType<typeof fs.open>>|undefined;
 try{handle=await fs.open(path.join(process.env.DATA_DIR||path.join(process.cwd(),'data'),'uploads',name),'r');const stat=await handle.stat();const base={'Content-Type':mime[ext],'X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes','Cache-Control':'public, max-age=31536000, immutable'};const range=req.headers.get('range');
 if(range){const match=/^bytes=(\d*)-(\d*)$/.exec(range);if(!match)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${stat.size}`}});const start=match[1]?Number(match[1]):Math.max(0,stat.size-Number(match[2]));const end=match[2]&&match[1]?Math.min(stat.size-1,Number(match[2])):stat.size-1;if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=stat.size||end<start)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${stat.size}`}});const buffer=Buffer.alloc(end-start+1);await handle.read(buffer,0,buffer.length,start);return new Response(new Uint8Array(buffer),{status:206,headers:{...base,'Content-Length':String(buffer.length),'Content-Range':`bytes ${start}-${end}/${stat.size}`}})}
 const buffer=await handle.readFile();return new Response(new Uint8Array(buffer),{headers:{...base,'Content-Length':String(buffer.length)}})
 }catch{return new Response('Not found',{status:404})}finally{await handle?.close().catch(()=>{})}
}
