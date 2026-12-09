import {dispatchMail} from "@/lib/mail-after";
import {verifyChallenge} from '@/lib/turnstile';
import {sameOrigin} from '@/lib/origin';
import {NextResponse} from 'next/server';
import {prisma} from '@/lib/db';
import {sessionUser} from '@/lib/auth';
import {rsvpSchema,errorMessage} from '@/lib/schemas';
import {allowRequest,requestIp} from '@/lib/limits';
import {signRsvp} from '@/lib/rsvp-confirm';
import {enqueueMail} from '@/lib/mail';
export async function POST(req:Request){
 if(!sameOrigin(req))return NextResponse.json({error:'Invalid origin'},{status:403});
 if(!await allowRequest(requestIp(req),'rsvp',10,600000))return NextResponse.json({error:'Too many requests'},{status:429});
 try{const body=await req.json();if(!await verifyChallenge(body?.turnstileToken,'rsvp'))return NextResponse.json({error:'Security verification failed'},{status:400});
 const fields=rsvpSchema.parse(body);if(!await allowRequest(fields.email,'rsvp-email',3,3600000))return NextResponse.json({error:'Too many requests'},{status:429});
 if(!process.env.RESEND_API_KEY||!process.env.EMAIL_FROM)return NextResponse.json({error:'Email confirmation temporarily unavailable'},{status:503});
 const [event,user]=await Promise.all([prisma.event.findUnique({where:{id:fields.eventId}}),sessionUser()]);if(!event||event.ticketingMode!=="KARMA"||event.price!==0||event.date<=new Date()||event.remaining<1)return NextResponse.json({error:'RSVP not available'},{status:400});
 const mailKey=await prisma.$transaction(async tx=>{const existing=await tx.rsvp.findUnique({where:{eventId_email:{eventId:fields.eventId,email:fields.email}}});if(existing)return;
 const request=await tx.rsvpRequest.create({data:{...fields,userId:user?.email===fields.email?user.id:null,expiresAt:new Date(Date.now()+1800000)}});const token=await signRsvp(request.id);const url=new URL('/rsvp/confirm',process.env.NEXT_PUBLIC_APP_URL);url.hash=token;
 await enqueueMail(tx,`rsvp-${request.id}`,fields.email,'Confirm your Karma RSVP',`Confirm your place for ${event.title}: ${url.toString()}\nThe link expires in 30 minutes. No seat is held until confirmed.`);return `rsvp-${request.id}`;});
 if(mailKey)dispatchMail(mailKey);
 return NextResponse.json({message:'Check your email for a confirmation link. Your seat is not held yet.'},{status:202});
 }catch(e:any){if(e?.name==='ZodError')return NextResponse.json({error:errorMessage(e)},{status:400});return NextResponse.json({error:'Could not submit RSVP'},{status:503});}
}
