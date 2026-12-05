import 'server-only';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { assertPersistentStorageConfigured, getDataDir } from '@/lib/storage';

export type Enquiry={id:string;name:string;email:string;phone:string;eventType:string;eventDate:string;location:string;message:string;createdAt:string;status:'new'|'read'};
const file=path.join(getDataDir(),'enquiries.json');
let queue=Promise.resolve();

export async function listEnquiries():Promise<Enquiry[]>{
 try{return JSON.parse(await fs.readFile(file,'utf8'));}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return [];throw e;}
}

export async function setEnquiryStatus(id:string,status:'new'|'read'):Promise<boolean>{
 assertPersistentStorageConfigured();
 const job=queue.then(async()=>{
  const items=await listEnquiries();
  const index=items.findIndex(item=>item.id===id);
  if(index<0)return false;
  items[index]={...items[index],status};
  await fs.mkdir(path.dirname(file),{recursive:true});
  const tmp=file+'.'+process.pid+'.tmp';
  await fs.writeFile(tmp,JSON.stringify(items,null,2),{mode:0o600});
  await fs.rename(tmp,file);
  return true;
 });
 queue=job.then(()=>{},()=>{});
 return job;
}

export async function addEnquiry(item:Omit<Enquiry,'id'|'createdAt'|'status'>){
 assertPersistentStorageConfigured();
 const job=queue.then(async()=>{
  const items=await listEnquiries();
  const saved={...item,id:randomUUID(),createdAt:new Date().toISOString(),status:'new' as const};
  items.unshift(saved);
  await fs.mkdir(path.dirname(file),{recursive:true});
  const tmp=file+'.'+process.pid+'.tmp';
  await fs.writeFile(tmp,JSON.stringify(items,null,2),{mode:0o600});
  await fs.rename(tmp,file);
  return saved.id;
 });
 queue=job.then(()=>{},()=>{});
 return job;
}