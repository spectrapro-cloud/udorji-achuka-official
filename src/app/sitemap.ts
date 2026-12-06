import type {MetadataRoute} from 'next';
import {siteUrl} from '@/lib/site';
export const dynamic='force-dynamic';
export default async function sitemap():Promise<MetadataRoute.Sitemap>{const base=await siteUrl();return ['','/biography','/music','/releases','/videos','/heritage','/gallery','/events','/news','/press','/booking','/contact'].map(p=>({url:base+p,lastModified:new Date(),changeFrequency:'monthly',priority:p?0.6:1}));}
