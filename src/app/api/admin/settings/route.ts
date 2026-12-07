import {NextResponse} from 'next/server';
import {isAdmin,sameOrigin} from '@/lib/auth';
import {getSiteSettings,saveSiteSettings,backgroundSections,type SiteSettings} from '@/lib/site-settings';
export const runtime='nodejs';export const dynamic='force-dynamic';
const pages=['home','about','music','releases','videos','gallery','events','news','press','booking','contact'];
const pathOk=(value:unknown)=>typeof value==='string'&&(value===''||(value.startsWith('/uploads/')||value.startsWith('/images/'))&&!value.includes('..'));
const short=(value:unknown,max:number)=>typeof value==='string'&&value.length<=max;
export async function GET(){if(!await isAdmin())return NextResponse.json({error:'Unauthorized'},{status:401});return NextResponse.json(await getSiteSettings(),{headers:{'Cache-Control':'no-store'}});}
export async function PUT(req:Request){if(!sameOrigin(req)||!await isAdmin())return NextResponse.json({error:'Unauthorized'},{status:401});let value:SiteSettings;try{value=await req.json()}catch{return NextResponse.json({error:'Invalid JSON'},{status:400})}
 if(!value||!value.backgrounds||!value.appearance||!value.seo)return NextResponse.json({error:'Incomplete settings.'},{status:400});
 for(const section of backgroundSections){const clip=value.backgrounds[section];if(!clip||!pathOk(clip.desktop)||!pathOk(clip.mobile)||!pathOk(clip.poster)||!short(clip.source,160)||!short(clip.author,160)||!short(clip.licenseUrl,500)||!['ping-pong','cross-dissolve'].includes(clip.loopMode)||typeof clip.enabled!=='boolean')return NextResponse.json({error:'Check each background asset and its licensing details.'},{status:400});if(clip.enabled&&(!clip.desktop||!clip.mobile||!clip.poster||!clip.source||!clip.author||!clip.licenseUrl))return NextResponse.json({error:'A background cannot be enabled until desktop, mobile, poster and all licensing fields are supplied.'},{status:400});}
 const a=value.appearance;if(!['warm-ivory','shell','architectural-white'].includes(a.surface)||!['champagne','seafoam','azure'].includes(a.accent)||!['compact','standard','editorial'].includes(a.fontScale)||typeof a.reduceMotionDefault!=='boolean')return NextResponse.json({error:'Appearance settings exceed the approved design system.'},{status:400});
 for(const page of pages){const seo=value.seo[page];if(!seo||!short(seo.title,70)||!short(seo.description,180)||!pathOk(seo.ogImage)||!short(seo.canonical,500))return NextResponse.json({error:'Check SEO fields. Titles must be 70 characters or fewer and descriptions 180 or fewer.'},{status:400});}
 try{await saveSiteSettings(value);return NextResponse.json({ok:true});}catch{return NextResponse.json({error:'Settings storage is unavailable. Configure DATA_DIR on persistent storage.'},{status:503});}
}
