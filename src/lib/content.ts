import 'server-only';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { assertPersistentStorageConfigured, getDataDir } from '@/lib/storage';

export type Release = { id:string; title:string; type:'Album'|'Single'; date?:string; description?:string; artwork?:string; audio?:string; platform?:string };
export type Video = { id:string; title:string; description?:string; youtubeId:string; thumbnail?:string };
export type Event = { id:string; title:string; date:string; location:string; details?:string; link?:string };
export type GalleryItem = { id:string; src:string; title:string; category:'Portraits'|'Behind the scenes'|'Cultural moments'|'Events' };
export type Content = { biography:string; biographyMore:string; heroNote:string; releases:Release[]; videos:Video[]; events:Event[]; gallery:GalleryItem[]; socials:{label:string;url:string}[] };
export const defaultContent:Content = {
 biography:'Udorji Achuka, known musically as Prince Ezenwanta, is an artist rooted in Abbi, Delta State, Nigeria. His work is dedicated to Ukwuani traditional music and the living connection between sound, place, and community.',
 biographyMore:'This is an introduction to the artist and his cultural identity. His personal journey, influences, collaborators and career milestones will be expanded here when approved first-hand details are available.',
 heroNote:'A sound rooted in home. A story carried forward.',
 releases:[], videos:[], events:[], socials:[],
 gallery:[
  {id:'portrait',src:'/images/udorji-original.jpg',title:'Udorji Achuka · Portrait',category:'Portraits'},
  {id:'traditional',src:'/images/udorji-traditional.webp',title:'Traditional attire',category:'Portraits'},
  {id:'event',src:'/images/udorji-event.webp',title:'At an event',category:'Events'},
  {id:'studio',src:'/images/udorji-studio.webp',title:'With musicians',category:'Behind the scenes'},
  {id:'venue',src:'/images/udorji-venue.webp',title:'At a venue',category:'Events'},
  {id:'dance',src:'/images/community-dance.webp',title:'Community dance scene',category:'Cultural moments'},
  {id:'ensemble',src:'/images/dance-ensemble.webp',title:'Dance ensemble',category:'Cultural moments'},
  {id:'festival',src:'/images/festival-dancers.webp',title:'Festival dancers',category:'Cultural moments'},
  {id:'costume',src:'/images/heritage-costume.webp',title:'Ceremonial costume',category:'Cultural moments'},
  {id:'outdoor',src:'/images/outdoor-performance.webp',title:'Outdoor performance scene',category:'Cultural moments'},
  {id:'wide',src:'/images/festival-wide.webp',title:'Festival gathering',category:'Cultural moments'},
  {id:'gathering',src:'/images/cultural-gathering.webp',title:'Community gathering',category:'Cultural moments'},
  {id:'celebration',src:'/images/festival-celebration.webp',title:'Dance at a celebration',category:'Cultural moments'},
  {id:'performance',src:'/images/outdoor-performance.webp',title:'Outdoor cultural scene',category:'Cultural moments'},
  {id:'costumed',src:'/images/masked-performers.webp',title:'Costumed performers',category:'Cultural moments'},
 ]
};
const dataFile=path.join(getDataDir(),'content.json');
let writing=Promise.resolve();
export async function getContent():Promise<Content>{ try { return {...defaultContent,...JSON.parse(await fs.readFile(dataFile,'utf8'))}; } catch(e) {if((e as NodeJS.ErrnoException).code==='ENOENT') return defaultContent; throw e;} }
export async function saveContent(content:Content){
 assertPersistentStorageConfigured();
 const job=writing.then(async()=>{ await fs.mkdir(path.dirname(dataFile),{recursive:true}); const tmp=dataFile+'.'+process.pid+'.tmp'; await fs.writeFile(tmp,JSON.stringify(content,null,2),{mode:0o600}); await fs.rename(tmp,dataFile); });
 writing=job.catch(()=>{}); await job;
}
export function safeUrl(url:string){try { const u=new URL(url);return ['https:','http:'].includes(u.protocol) && !['localhost','127.0.0.1'].includes(u.hostname); }catch{return false;}}
