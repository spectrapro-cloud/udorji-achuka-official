import {getContent} from '@/lib/content';import {Site} from '@/components/Site';import {notFound} from 'next/navigation';import type {Metadata} from 'next';
const names:Record<string,string>={biography:'Biography',music:'Music & Discography',videos:'Videos & Performances',heritage:'Ukwuani Heritage',gallery:'Photo Gallery',events:'Events & Bookings',contact:'Contact & Bookings'};
export const dynamic='force-dynamic';
export function generateStaticParams(){return Object.keys(names).map(slug=>({slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{const {slug}=await params;return {title:names[slug]||'Page',alternates:process.env.NEXT_PUBLIC_SITE_URL?{canonical:'/'+slug}:undefined};}
export default async function Page({params}:{params:Promise<{slug:string}>}){const {slug}=await params;if(!names[slug])notFound();return <Site content={await getContent()} page={slug}/>}
