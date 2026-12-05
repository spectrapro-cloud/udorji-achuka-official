import { NextResponse } from 'next/server';
import { isAdmin, sameOrigin } from '@/lib/auth';
import { setEnquiryStatus } from '@/lib/booking';
import { readJsonLimited } from '@/lib/request-body';

export const runtime='nodejs';
export const dynamic='force-dynamic';

export async function PATCH(req:Request,{params}:{params:Promise<{id:string}>}) {
  if(!sameOrigin(req)||!await isAdmin()) return NextResponse.json({error:'Unauthorized'},{status:401});
  const parsed=await readJsonLimited(req,4*1024);
  if(!parsed.ok) return NextResponse.json({error:parsed.tooLarge?'Request is too large.':'Invalid JSON'},{status:parsed.tooLarge?413:400});
  const body=parsed.value;
  if(!body||typeof body!=='object'||!('status' in body)||!['new','read'].includes(String(body.status))) {
    return NextResponse.json({error:'Status must be new or read.'},{status:400});
  }
  const {id}=await params;
  if(!id||id.length>80) return NextResponse.json({error:'Invalid enquiry ID.'},{status:400});
  try {
    const updated=await setEnquiryStatus(id,body.status as 'new'|'read');
    if(!updated) return NextResponse.json({error:'Enquiry not found.'},{status:404});
    return NextResponse.json({ok:true});
  } catch {
    return NextResponse.json({error:'Could not update enquiry; verify persistent storage.'},{status:503});
  }
}