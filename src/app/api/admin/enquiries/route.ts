import {NextResponse} from 'next/server';
import {isAdmin,sameOrigin} from '@/lib/auth';
import {listEnquiries,updateEnquiry,type EnquiryStatus} from '@/lib/booking';
export const runtime='nodejs';
const statuses:EnquiryStatus[]=['new','reviewing','confirmed','declined'];
export async function GET(req:Request){
 if(!await isAdmin())return NextResponse.json({error:'Unauthorized'},{status:401});
 const url=new URL(req.url);
 if(url.searchParams.get('format')!=='csv')return NextResponse.json({enquiries:await listEnquiries()});
 const rows=await listEnquiries();
 const keys=['createdAt','status','assignedTo','name','email','phone','eventType','eventDate','location','message','notes'] as const;
 const quote=(value:unknown)=>'"'+String(value??'').replace(/"/g,'""')+'"';
 const csv=[keys.join(','),...rows.map(row=>keys.map(key=>quote(row[key])).join(','))].join('\r\n');
 return new Response(csv,{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="artist-booking-enquiries.csv"','Cache-Control':'no-store'}});
}
export async function PATCH(req:Request){
 if(!sameOrigin(req))return NextResponse.json({error:'Invalid request origin.'},{status:403});
 if(!await isAdmin())return NextResponse.json({error:'Unauthorized'},{status:401});
 let body:Record<string,unknown>;try{body=await req.json()}catch{return NextResponse.json({error:'Invalid request.'},{status:400})}
 const id=typeof body.id==='string'?body.id:'';
 if(!id||id.length>80)return NextResponse.json({error:'A valid enquiry ID is required.'},{status:400});
 const patch:Partial<Pick<import('@/lib/booking').Enquiry,'status'|'notes'|'assignedTo'>>={};
 if(body.status!==undefined){if(typeof body.status!=='string'||!statuses.includes(body.status as EnquiryStatus))return NextResponse.json({error:'Invalid enquiry status.'},{status:400});patch.status=body.status as EnquiryStatus}
 if(body.notes!==undefined){if(typeof body.notes!=='string'||body.notes.length>4000)return NextResponse.json({error:'Notes must be 4,000 characters or fewer.'},{status:400});patch.notes=body.notes.trim()}
 if(body.assignedTo!==undefined){if(typeof body.assignedTo!=='string'||body.assignedTo.length>120)return NextResponse.json({error:'Assignee must be 120 characters or fewer.'},{status:400});patch.assignedTo=body.assignedTo.trim()}
 if(!Object.keys(patch).length)return NextResponse.json({error:'No valid changes supplied.'},{status:400});
 const updated=await updateEnquiry(id,patch);
 if(!updated)return NextResponse.json({error:'Enquiry not found.'},{status:404});
 return NextResponse.json({ok:true,enquiry:updated});
}
