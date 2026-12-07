import { NextResponse } from 'next/server';
import { allowRequest,requestIp } from '@/lib/limits';
import { sameOrigin } from '@/lib/origin';
// New accounts are created exclusively through verified Google OAuth, not through an email-existence probe.
export async function POST(req:Request){
 if(!sameOrigin(req))return NextResponse.json({error:'Invalid origin.'},{status:403});
 if(!(await allowRequest(requestIp(req),'register',5,15*60*1000)))return NextResponse.json({error:'Too many attempts'},{status:429});
 return NextResponse.json({message:'Continue with Google to create or access your account.'},{status:202});
}
