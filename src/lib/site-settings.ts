import 'server-only';
import {promises as fs} from 'node:fs';
import path from 'node:path';
export const backgroundSections=['home','about','music','releases','videos','gallery','events','news','press','booking','contact'] as const;
export type BackgroundSection=typeof backgroundSections[number];
export type ClipMeta={duration:number;width:number;height:number};
export type BackgroundAsset={desktop:string;mobile:string;desktopMeta:ClipMeta|null;mobileMeta:ClipMeta|null;desktopPoster:string;mobilePoster:string;source:string;author:string;licenseUrl:string;loopMode:'ping-pong';enabled:boolean};
export type PageSEO={title:string;description:string;ogImage:string;canonical:string};
export type SiteSettings={backgrounds:Record<BackgroundSection,BackgroundAsset>;appearance:{surface:'warm-ivory'|'shell'|'architectural-white';accent:'champagne'|'seafoam'|'azure';fontScale:'compact'|'standard'|'editorial';reduceMotionDefault:boolean};seo:Record<string,PageSEO>};
const blank:BackgroundAsset={desktop:'',mobile:'',desktopMeta:null,mobileMeta:null,desktopPoster:'',mobilePoster:'',source:'',author:'',licenseUrl:'',loopMode:'cross-dissolve',enabled:false};
const pages=['home','about','music','releases','videos','gallery','events','news','press','booking','contact'];
export const defaultSiteSettings:SiteSettings={
 backgrounds:Object.fromEntries(backgroundSections.map(key=>[key,{...blank}])) as Record<BackgroundSection,BackgroundAsset>,
 appearance:{surface:'warm-ivory',accent:'champagne',fontScale:'standard',reduceMotionDefault:false},
 seo:Object.fromEntries(pages.map(key=>[key,{title:'',description:'',ogImage:'',canonical:''}]))
};
const file=path.join(process.env.DATA_DIR||path.join(process.cwd(),'data'),'site-settings.json');
let queue:Promise<unknown>=Promise.resolve();
export async function getSiteSettings():Promise<SiteSettings>{try{const raw=JSON.parse(await fs.readFile(file,'utf8'));return {...defaultSiteSettings,...raw,backgrounds:{...defaultSiteSettings.backgrounds,...raw.backgrounds},appearance:{...defaultSiteSettings.appearance,...raw.appearance},seo:{...defaultSiteSettings.seo,...raw.seo}};}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return defaultSiteSettings;throw e;}}
export async function saveSiteSettings(value:SiteSettings){const job=(queue as Promise<void>).then(async()=>{await fs.mkdir(path.dirname(file),{recursive:true});const tmp=file+'.'+process.pid+'.tmp';await fs.writeFile(tmp,JSON.stringify(value,null,2),{mode:0o600});await fs.rename(tmp,file);});queue=job.then(()=>{},()=>{});await job;}
