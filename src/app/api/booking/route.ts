import { NextResponse } from 'next/server';
import { addEnquiry } from '@/lib/booking';
import { sameOrigin } from '@/lib/auth';
import { readJsonLimited } from '@/lib/request-body';
export const runtime='nodejs';
const attempts=new Map<string,{count:number;until:number}>();
export async function POST(req:Request){
 if(!sameOrigin(req))return NextResponse.json({error:'Invalid request origin.'},{status:403});
 
 const ip=(req.headers.get('x-forwarded-for')||'unknown').split(',')[0].trim();const now=Date.now();const prior=attempts.get(ip);const record=prior&&prior.until>now?prior:{count:0,until:now+3600000};record.count++;attempts.set(ip,record);if(attempts.size>5000)for(const [key,value] of attempts)if(value.until<now)attempts.delete(key);
 if(record.count>6)return NextResponse.json({error:'Too many requests. Please try again later.'},{status:429});
 const parsed=await readJsonLimited(req,16*1024);if(!parsed.ok)return NextResponse.json({error:parsed.tooLarge?'Enquiry request is too large.':'Invalid request.'},{status:parsed.tooLarge?413:400});const body=parsed.value as Record<string,unknown>;if(!body||typeof body!=='object'||Array.isArray(body))return NextResponse.json({error:'Invalid request.'},{status:400});
 if(body.website)return NextResponse.json({ok:true}); // honeypot: no record
 const fields=['name','email','phone','eventType','eventDate','location','message'] as const;
 const item=Object.fromEntries(fields.map(k=>[k,typeof body[k]==='string'?body[k].trim():''])) as Record<(typeof fields)[number],string>;
 if(!item.name||item.name.length>120||!item.email||item.email.length>254||!item.phone||item.phone.length>50||!item.eventType||item.eventType.length>80||!item.eventDate||!item.location||item.location.length>180||!item.message||item.message.length>3000||item.message.length<10) return NextResponse.json({error:'Please complete all fields; your message must be at least 10 characters.'},{status:400});
 const parsedDate=new Date(item.eventDate+'T00:00:00.000Z');
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(item.email)||!/^[+\d\s().-]{7,50}$/.test(item.phone)||!/^\d{4}-\d{2}-\d{2}$/.test(item.eventDate)||Number.isNaN(parsedDate.getTime())||parsedDate.toISOString().slice(0,10)!==item.eventDate)return NextResponse.json({error:'Please check your email, phone and event date.'},{status:400});
 try {await addEnquiry(item);return NextResponse.json({ok:true,message:'Your enquiry was received. Our team will review it.'});}catch{ return NextResponse.json({error:'We could not save your enquiry. Please try again later.'},{status:503});}
}
