import {NextResponse} from 'next/server';
import {getSiteSettings,backgroundSections} from '@/lib/site-settings';
export const dynamic='force-dynamic';
export async function GET(){try{const settings=await getSiteSettings();const backgrounds=Object.fromEntries(backgroundSections.map(key=>{const clip=settings.backgrounds[key];return [key,clip.enabled?{desktop:clip.desktop,mobile:clip.mobile,poster:clip.poster,loopMode:clip.loopMode}:null]}));return NextResponse.json({backgrounds},{headers:{'Cache-Control':'public, max-age=60, stale-while-revalidate=300'}})}catch{return NextResponse.json({backgrounds:{}},{status:503,headers:{'Cache-Control':'no-store'}})}}
