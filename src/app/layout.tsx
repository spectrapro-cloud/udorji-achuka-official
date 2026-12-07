import type {Metadata} from 'next';
import {Fraunces,Manrope} from 'next/font/google';
const fraunces=Fraunces({subsets:['latin'],variable:'--font-fraunces',display:'swap'});
const manrope=Manrope({subsets:['latin'],variable:'--font-manrope',display:'swap'});
import './globals.css';
import './promax-foundation.css';
import './promax-site.css';
import {siteUrl} from '@/lib/site';
import {getSiteSettings} from '@/lib/site-settings';
import OceanStage from '@/components/OceanStage';
import AudioPlayerProvider from '@/components/AudioPlayerProvider';
export async function generateMetadata():Promise<Metadata>{
 const base=await siteUrl();const settings=await getSiteSettings();const seo=settings.seo.home;
 const title=seo.title||'PRINCE / Udorji Achuka / EZENWANTA — The Modern African Icon';
 const description=seo.description||'The official artist website of PRINCE / Udorji Achuka / EZENWANTA — music, cultural heritage and stories rooted in Abbi-Echalla, Abbi, Ndokwa West Local Government Area, Delta State, Nigeria.';
 return {metadataBase:new URL(base),title:{default:title,template:'%s | PRINCE / Udorji Achuka / EZENWANTA'},description,keywords:['PRINCE / Udorji Achuka / EZENWANTA','Udorji Achuka','Ezenwanta','Ndokwa traditional music','Abbi-Echalla','Abbi Delta State Nigeria','Nigerian traditional music'],openGraph:{type:'website',url:base,title,description,images:[{url:seo.ogImage||'/images/udorji-original.jpg',width:605,height:750,alt:'PRINCE / Udorji Achuka / EZENWANTA'}]},robots:{index:true,follow:true}};
}
export default async function RootLayout({children}:{children:React.ReactNode}){
 const settings=await getSiteSettings();
 const paper=settings.appearance.surface==='shell'?'#EFE8DC':settings.appearance.surface==='architectural-white'?'#FFFFFF':'#F7F3EB';
 const metal=settings.appearance.accent==='seafoam'?'#8FC4D4':settings.appearance.accent==='azure'?'#2A7FA8':'#C6A75F';
 const scale=settings.appearance.fontScale==='compact'?'0.94':settings.appearance.fontScale==='editorial'?'1.06':'1';
 return <html lang="en"><body className={`${fraunces.variable} ${manrope.variable}`} style={{'--warm-ivory':paper,'--champagne':metal,'--admin-type-scale':scale} as React.CSSProperties}><OceanStage/><AudioPlayerProvider><div className="site-content">{children}</div></AudioPlayerProvider></body></html>;
}
