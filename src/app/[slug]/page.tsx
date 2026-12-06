import {getContent} from '@/lib/content';import {Site} from '@/components/Site';import {notFound} from 'next/navigation';import {siteUrl} from '@/lib/site';import type {Metadata} from 'next';
const names:Record<string,string>={biography:'Biography',music:'Music & Discography',releases:'Official Releases',news:'Artist News',press:'Press & Media',booking:'Performance Booking',videos:'Videos & Performances',heritage:'Ukwuani Heritage',gallery:'Photo Gallery',events:'Events & Bookings',contact:'Contact & Bookings'};
export const dynamic='force-dynamic';
export function generateStaticParams(){return Object.keys(names).map(slug=>({slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{const {slug}=await params;return {title:names[slug]||'Page',alternates:{canonical:await siteUrl('/'+slug)}};}
export default async function Page({params}:{params:Promise<{slug:string}>}){const {slug}=await params;if(!names[slug])notFound();return <Site content={await getContent()} page={slug}/>}
