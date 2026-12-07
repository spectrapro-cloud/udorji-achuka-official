import 'server-only';
import { promises as fs } from 'node:fs';
import path from 'node:path';

export type Track={id:string;title:string;album?:string;artist?:string;audio?:string;artwork?:string;credits?:string;duration?:string;order:number;published:boolean};
export type Release = { id:string; title:string; type:'Album'|'EP'|'Single'|'Feature'; date?:string; description?:string; artwork?:string; audio?:string; platform?:string; platforms?:{name:string;url:string}[]; tracks?:string[]; credits?:string };
export type NewsArticle={id:string;title:string;summary:string;body:string;category:string;date:string;status:'draft'|'published'};
export type Video = { id:string; title:string; description?:string; youtubeId?:string; videoFile?:string; poster?:string; thumbnail?:string };
export type Event = { id:string; title:string; date:string; time?:string; location:string; details?:string; link?:string };
export type GalleryItem = { id:string; src:string; title:string; alt?:string; credit?:string; focalPoint?:string; fullResolution?:string; featured?:boolean; category:'Portraits'|'Behind the scenes'|'Cultural moments'|'Events' };
export type PressCopy={shortBio:string;mediumBio:string;longBio:string;shortApproved:boolean;mediumApproved:boolean;longApproved:boolean;quotes:string[];logo:string;mediaContact:string;mediaEmail:string;factSheet:string};
export type Content = { artistPortrait:string; tracks:Track[]; biography:string; biographyMore:string; heroNote:string; press:PressCopy; releases:Release[]; videos:Video[]; events:Event[]; news:NewsArticle[]; gallery:GalleryItem[]; socials:{label:string;url:string}[] };
export const defaultContent:Content = {
 artistPortrait:'/images/udorji-original.jpg',
 biography:"Hailing from Abbi-Echalla, Abbi, Ndokwa West Local Government Area, Delta State, Nigeria, Prince Udorji Achuka, professionally known as Ezenwanta, carries an identity deeply connected to his homeland and the cultural heritage of the Ndokwa people.",
 biographyMore:"His roots reflect the richness of indigenous African traditions, where music serves as a powerful expression of identity, history, community and shared values. Inspired by the cultural depth of his environment, his musical identity embraces traditional African sounds, indigenous rhythms and the vibrant spirit of cultural dance.\n\nAssociated with the Ezenwata Dance Band of Africa, Ezenwanta represents a commitment to celebrating African musical heritage and keeping traditional cultural expressions relevant to new generations.\n\nHis artistic identity brings together heritage and contemporary cultural expression, creating a connection between his roots and audiences beyond his community, across Nigeria and around the world.\n\nFrom Abbi-Echalla to the global stage, his story is a celebration of where he comes from, the culture he represents and the music through which he expresses it.",
 heroNote:'A sound rooted in home. A story carried forward.',
 press:{shortBio:'',mediumBio:'',longBio:'',shortApproved:false,mediumApproved:false,longApproved:false,quotes:[],logo:'/images/ezenwanta-monogram.svg',mediaContact:'',mediaEmail:'',factSheet:''},
 tracks:[], releases:[], videos:[], events:[], news:[], socials:[],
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
  {id:'costumed',src:'/images/masked-performers.webp',title:'Costumed performers',category:'Cultural moments'},
 ]
};
const dataFile=path.join(process.env.DATA_DIR||path.join(process.cwd(),'data'),'content.json');
let writing=Promise.resolve();
export async function getContent():Promise<Content>{ try { return {...defaultContent,...JSON.parse(await fs.readFile(dataFile,'utf8'))}; } catch(e) {if((e as NodeJS.ErrnoException).code==='ENOENT') return defaultContent; throw e;} }
export async function saveContent(content:Content){
 const job=writing.then(async()=>{ await fs.mkdir(path.dirname(dataFile),{recursive:true}); const tmp=dataFile+'.'+process.pid+'.tmp'; await fs.writeFile(tmp,JSON.stringify(content,null,2),{mode:0o600}); await fs.rename(tmp,dataFile); });
 writing=job.catch(()=>{}); await job;
}
export function safeUrl(url:string){try { const u=new URL(url);return ['https:','http:'].includes(u.protocol) && !['localhost','127.0.0.1'].includes(u.hostname); }catch{return false;}}
