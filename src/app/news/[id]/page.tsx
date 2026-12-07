import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {getContent} from '@/lib/content';
import {siteUrl} from '@/lib/site';
import {ProMaxNewsArticle} from '@/components/ProMaxSite';
export const dynamic='force-dynamic';
async function findArticle(id:string){const content=await getContent();return content.news.find(item=>item.id===id&&item.status==='published')||null;}
export async function generateMetadata({params}:{params:Promise<{id:string}>}):Promise<Metadata>{const {id}=await params;const article=await findArticle(id);if(!article)return {title:'News article not found'};return {title:article.title,description:article.summary,alternates:{canonical:await siteUrl('/news/'+encodeURIComponent(id))},openGraph:{type:'article',title:article.title,description:article.summary,publishedTime:article.date}};}
export default async function NewsArticlePage({params}:{params:Promise<{id:string}>}){const {id}=await params;const content=await getContent();const article=content.news.find(item=>item.id===id&&item.status==='published');if(!article)notFound();return <ProMaxNewsArticle content={content} article={article}/>;}
