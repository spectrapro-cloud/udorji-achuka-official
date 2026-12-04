import type {MetadataRoute} from 'next';
export default function sitemap():MetadataRoute.Sitemap{const base=process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/,'');if(!base)return [];return ['','/biography','/music','/videos','/heritage','/gallery','/events','/contact'].map(p=>({url:base+p,lastModified:new Date(),changeFrequency:'monthly',priority:p?0.6:1}));}
