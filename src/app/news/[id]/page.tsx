import type {Metadata} from 'next';
import '../../news-article.css';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {getContent} from '@/lib/content';
import {siteUrl} from '@/lib/site';
import ShareButton from '@/components/ShareButton';
export const dynamic='force-dynamic';
async function findArticle(id:string){const content=await getContent();return content.news.find(item=>item.id===id&&item.status==='published')||null;}
export async function generateMetadata({params}:{params:Promise<{id:string}>}):Promise<Metadata>{const {id}=await params;const article=await findArticle(id);if(!article)return {title:'News article not found'};return {title:article.title,description:article.summary,alternates:{canonical:await siteUrl('/news/'+encodeURIComponent(id))},openGraph:{type:'article',title:article.title,description:article.summary,publishedTime:article.date}};}
export default async function NewsArticlePage({params}:{params:Promise<{id:string}>}){const {id}=await params;const article=await findArticle(id);if(!article)notFound();return <main className="news-article-page"><article className="news-article"><Link className="underline-link" href="/news">BACK TO NEWS</Link><div className="news-card-meta"><span>{article.category}</span><time dateTime={article.date}>{new Date(article.date+'T12:00:00').toLocaleDateString('en',{day:'numeric',month:'long',year:'numeric'})}</time></div><h1>{article.title}</h1><p className="news-article-summary">{article.summary}</p><div className="news-article-body">{article.body.split(/\n\s*\n/).filter(Boolean).map((paragraph,index)=><p key={index}>{paragraph}</p>)}</div><ShareButton title={article.title}/></article></main>}
