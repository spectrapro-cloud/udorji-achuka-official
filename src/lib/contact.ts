import 'server-only';
import {promises as fs} from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
export type ContactMessage={id:string;name:string;email:string;subject:string;message:string;createdAt:string};
const file=path.join(process.env.DATA_DIR||path.join(process.cwd(),'data'),'contacts.json');
let queue:Promise<unknown>=Promise.resolve();
export async function listContactMessages():Promise<ContactMessage[]>{try{return JSON.parse(await fs.readFile(file,'utf8')) as ContactMessage[];}catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')return [];throw error;}}
export async function addContactMessage(input:Omit<ContactMessage,'id'|'createdAt'>){const job=(queue as Promise<void>).then(async()=>{const items=await listContactMessages();const saved={...input,id:randomUUID(),createdAt:new Date().toISOString()};items.unshift(saved);await fs.mkdir(path.dirname(file),{recursive:true});const tmp=file+'.'+process.pid+'.tmp';await fs.writeFile(tmp,JSON.stringify(items,null,2),{mode:0o600});await fs.rename(tmp,file);return saved.id;});queue=job.then(()=>{},()=>{});return job;}
