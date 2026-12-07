import { verifyChallenge } from "@/lib/turnstile";
import { sameOrigin } from "@/lib/origin";
import {NextResponse} from 'next/server';
import {prisma} from '@/lib/db';
import {allowRequest,requestIp} from '@/lib/limits';
import {bookingSchema,errorMessage} from '@/lib/schemas';
export async function POST(req:Request){
  if (!sameOrigin(req)) return NextResponse.json({error:"Invalid origin"},{status:403});
  if(!(await allowRequest(requestIp(req),'bookings',5,10*60*1000)))return NextResponse.json({error:'Too many requests'},{status:429});
  try{
    const body=await req.json();
    if(!await verifyChallenge(body?.turnstileToken,"booking"))return NextResponse.json({error:"Security verification failed. Please try again."},{status:400});
    const fields=bookingSchema.parse(body);
    await prisma.booking.create({data:fields});
    return NextResponse.json({message:'Your enquiry has been received by Karma.'},{status:201});
  }catch(e:any){
    if(e?.name==='ZodError')return NextResponse.json({error:errorMessage(e)},{status:400});
    return NextResponse.json({error:'Could not submit request'},{status:503});
  }
}
