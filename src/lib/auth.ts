import 'server-only';
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
const COOKIE='udorji_admin';
const TTL=8*60*60*1000;
const secret=()=>process.env.SESSION_SECRET;
// ADMIN_PASSWORD is a temporary bootstrap fallback. Prefer the scrypt hash whenever one is configured.
export const adminConfigured=()=>Boolean(secret() && secret()!.length>=32 && process.env.ADMIN_EMAIL && (process.env.ADMIN_PASSWORD_HASH || (process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length>=16)));
const sign=(text:string)=>createHmac('sha256',secret()!).update(text).digest('hex');
export function passwordMatches(email:string,password:string){
 if(!adminConfigured() || email.toLowerCase()!==process.env.ADMIN_EMAIL!.toLowerCase()) return false;
 const configuredHash=process.env.ADMIN_PASSWORD_HASH;
 if(configuredHash){
  const [salt,hash]=configuredHash.split(':');
  if(!salt||!hash||!/^[0-9a-f]{128}$/.test(hash)) return false;
  try { const a=scryptSync(password,salt,64),b=Buffer.from(hash,'hex');return a.length===b.length && timingSafeEqual(a,b); }catch{return false;}
 }
 // Temporary fallback for first-time setup; remove ADMIN_PASSWORD after creating ADMIN_PASSWORD_HASH.
 const temporaryPassword=process.env.ADMIN_PASSWORD;
 if(!temporaryPassword) return false;
 const a=Buffer.from(password,'utf8'),b=Buffer.from(temporaryPassword,'utf8');
 return a.length===b.length && timingSafeEqual(a,b);
}
export async function issueSession(){const expiry=Date.now()+TTL;const raw=`${expiry}.${randomBytes(20).toString('hex')}`; (await cookies()).set(COOKIE,raw+'.'+sign(raw),{httpOnly:true,sameSite:'strict',secure:process.env.NODE_ENV==='production',path:'/',expires:new Date(expiry)});}
export async function clearSession(){(await cookies()).delete(COOKIE);}
export async function isAdmin(){if(!adminConfigured())return false;const value=(await cookies()).get(COOKIE)?.value;if(!value)return false;const parts=value.split('.');if(parts.length!==3)return false;const raw=parts.slice(0,2).join('.');const expected=Buffer.from(sign(raw),'hex'),actual=Buffer.from(parts[2],'hex');return Number(parts[0])>Date.now() && actual.length===expected.length && timingSafeEqual(actual,expected);}
export function sameOrigin(req:Request){const origin=req.headers.get('origin');if(!origin)return false;try{const host=new URL(origin).host;const requestHost=req.headers.get('host');const forwardedHost=req.headers.get('x-forwarded-host')?.split(',')[0].trim();return host===requestHost||host===forwardedHost||host===new URL(req.url).host;}catch{return false;}}
