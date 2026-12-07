import type {MetadataRoute} from 'next';
import {siteUrl} from '@/lib/site';
import {getContent} from '@/lib/content';
export const dynamic='force-dynamic';
export default async function sitemap():Promise<MetadataRoute.Sitemap>{const base=await siteUrl();const content=await getContent();const staticPaths=['','/biography','/music','/releases','/videos','/heritage','/gallery','/events','/news','/press','/booking','/contact'];const articlePaths=content.news.filter(item=>item.status==='published').map(item=>'/news/'+encodeURIComponent(item.id));return [...staticPaths,...articlePaths].map(p=>({url:base+p,lastModified:new Date(),changeFrequency:'monthly',priority:p?0.6:1}));}
