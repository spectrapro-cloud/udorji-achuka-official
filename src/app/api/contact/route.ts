import {NextResponse} from 'next/server';
import {addContactMessage} from '@/lib/contact';
import {sameOrigin} from '@/lib/auth';
export const runtime='nodejs';
const recent=new Map<string,number[]>();
export async function POST(req:Request){if(!sameOrigin(req))return NextResponse.json({error:'Invalid request origin.'},{status:403});let body:Record<string,unknown>;try{body=await req.json()}catch{return NextResponse.json({error:'Please submit a valid message.'},{status:400})}
 if(typeof body.website==='string'&&body.website.trim())return NextResponse.json({ok:true,message:'Thank you. Your message has been received.'});
 const name=typeof body.name==='string'?body.name.trim():'';const email=typeof body.email==='string'?body.email.trim().toLowerCase():'';const subject=typeof body.subject==='string'?body.subject.trim():'';const message=typeof body.message==='string'?body.message.trim():'';
 if(name.length<2||name.length>120||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||subject.length<3||subject.length>160||message.length<20||message.length>5000)return NextResponse.json({error:'Check your name, email, subject and message. The message must be at least 20 characters.'},{status:400});
 const ip=req.headers.get('x-forwarded-for')?.split(',')[0].trim()||'unknown';const now=Date.now();const recentTimes=(recent.get(ip)||[]).filter(time=>now-time<60*60*1000);if(recentTimes.length>=5)return NextResponse.json({error:'Too many messages from this connection. Please try again later.'},{status:429});recentTimes.push(now);recent.set(ip,recentTimes);
 try{await addContactMessage({name,email,subject,message});return NextResponse.json({ok:true,message:'Thank you. Your message has been sent to the private management inbox.'})}catch{return NextResponse.json({error:'Your message could not be saved right now. Please try again later.'},{status:503})}
}
