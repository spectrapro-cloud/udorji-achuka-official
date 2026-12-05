import 'server-only';
import { supabaseRequest } from '@/lib/supabase';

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
  {id:'costumed',src:'/images/masked-performers.webp',title:'Costumed performers',category:'Cultural moments'},
 ]
};

export async function getContent():Promise<Content> {
  const response = await supabaseRequest("site_content?select=content&id=eq.main");
  const rows = await response.json() as Array<{content:Content}>;
  if (!rows[0]?.content) return defaultContent;
  return { ...defaultContent, ...rows[0].content };
}

export async function saveContent(content:Content) {
  await supabaseRequest('site_content?on_conflict=id', {
    method:'POST',
    headers:{ Prefer:'resolution=merge-duplicates,return=minimal' },
    body:JSON.stringify({ id:'main', content, updated_at:new Date().toISOString() }),
  });
}

export function safeUrl(url:string) {
  try { const u=new URL(url); return ['https:','http:'].includes(u.protocol) && !['localhost','127.0.0.1'].includes(u.hostname); }
  catch { return false; }
}

export function safeMedia(value:string) {
  if (value.startsWith('/images/') && !value.includes('..')) return true;
  try {
    const u = new URL(value);
    const base = process.env.SUPABASE_URL?.replace(/\/$/,'');
    return Boolean(base && u.origin === new URL(base).origin &&
      u.pathname.startsWith('/storage/v1/object/public/site-media/'));
  } catch { return false; }
}
