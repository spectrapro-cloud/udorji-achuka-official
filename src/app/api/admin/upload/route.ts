import { NextResponse } from 'next/server';import {isAdmin,sameOrigin} from '@/lib/auth';import {randomUUID} from 'node:crypto';import {promises as fs} from 'node:fs';import path from 'node:path';import {assertPersistentStorageConfigured,getDataDir} from '@/lib/storage';
export const runtime='nodejs';
const types:Record<string,string>={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','audio/mpeg':'mp3','audio/mp4':'m4a','audio/wav':'wav','audio/ogg':'ogg'};
const uploads=new Map<string,{count:number;reset:number}>();
export async function POST(req:Request){
 if(!sameOrigin(req)||!await isAdmin())return NextResponse.json({error:'Unauthorized'},{status:401});
 const declared=Number(req.headers.get('content-length')||0);
 if(declared>26*1024*1024)return NextResponse.json({error:'Upload request is too large.'},{status:413});
 const ip=(req.headers.get('x-forwarded-for')||'unknown').split(',')[0].trim();
 const now=Date.now();const old=uploads.get(ip);const current=old&&old.reset>now?old:{count:0,reset:now+10*60*1000};
 if(current.count>=20)return NextResponse.json({error:'Upload limit reached. Try again later.'},{status:429});
 current.count++;uploads.set(ip,current);
 if(uploads.size>1000){for(const [key,value] of uploads){if(value.reset<=now)uploads.delete(key);if(uploads.size<=800)break;}}
 let form;try{form=await req.formData();}catch{return NextResponse.json({error:'Invalid upload'},{status:400});}const file=form.get('file');if(!(file instanceof File))return NextResponse.json({error:'Choose a file'},{status:400});const ext=types[file.type];if(!ext||file.size>25*1024*1024||file.size<10)return NextResponse.json({error:'Use JPG, PNG, WebP or MP3/M4A/WAV/OGG files under 25 MB.'},{status:400});const data=Buffer.from(await file.arrayBuffer());const headers:Record<string,boolean>={jpg:data[0]===0xff&&data[1]===0xd8,png:data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),webp:data.toString('ascii',0,4)==='RIFF'&&data.toString('ascii',8,12)==='WEBP',mp3:data.toString('ascii',0,3)==='ID3'||data[0]===0xff,m4a:data.toString('ascii',4,8)==='ftyp',wav:data.toString('ascii',0,4)==='RIFF'&&data.toString('ascii',8,12)==='WAVE',ogg:data.toString('ascii',0,4)==='OggS'};if(!headers[ext])return NextResponse.json({error:'File signature does not match its type.'},{status:400});const name=randomUUID()+'.'+ext;const dir=path.join(getDataDir(),'uploads');try{assertPersistentStorageConfigured();await fs.mkdir(dir,{recursive:true});await fs.writeFile(path.join(dir,name),data,{flag:'wx',mode:0o644});return NextResponse.json({path:'/uploads/'+name});}catch{return NextResponse.json({error:'Upload storage is unavailable.'},{status:503});}}
