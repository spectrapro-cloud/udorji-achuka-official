import 'server-only';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
export type EnquiryStatus='new'|'reviewing'|'confirmed'|'declined';
export type Enquiry={id:string;name:string;email:string;phone:string;eventType:string;eventDate:string;eventTime?:string;location:string;message:string;createdAt:string;status:EnquiryStatus;notes?:string;assignedTo?:string};
const file=path.join(process.env.DATA_DIR||path.join(process.cwd(),'data'),'enquiries.json');
let queue:Promise<unknown>=Promise.resolve();
async function write(items:Enquiry[]){await fs.mkdir(path.dirname(file),{recursive:true});const tmp=file+'.'+process.pid+'.tmp';await fs.writeFile(tmp,JSON.stringify(items,null,2),{mode:0o600});await fs.rename(tmp,file);}
export async function listEnquiries():Promise<Enquiry[]>{try{const raw=JSON.parse(await fs.readFile(file,'utf8')) as Array<Record<string,unknown>>;return raw.map(item=>({...item,status:item.status==='confirmed'||item.status==='declined'||item.status==='reviewing'?item.status:'new'} as Enquiry));}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return [];throw e;}}
export async function addEnquiry(item:Omit<Enquiry,'id'|'createdAt'|'status'>){const job=(queue as Promise<void>).then(async()=>{const items=await listEnquiries();const saved={...item,id:randomUUID(),createdAt:new Date().toISOString(),status:'new' as const};items.unshift(saved);await write(items);return saved.id;});queue=job.then(()=>{},()=>{});return job;}
export async function updateEnquiry(id:string,patch:Partial<Pick<Enquiry,'status'|'notes'|'assignedTo'>>){const job=(queue as Promise<void>).then(async()=>{const items=await listEnquiries();const index=items.findIndex(item=>item.id===id);if(index<0)return null;items[index]={...items[index],...patch};await write(items);return items[index];});queue=job.then(()=>{},()=>{});return job;}
