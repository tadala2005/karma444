import {NextResponse} from 'next/server';
import {prisma} from '@/lib/db';
import {sameOrigin} from '@/lib/origin';
import {allowRequest,requestIp} from '@/lib/limits';
import {verifyRsvp} from '@/lib/rsvp-confirm';
export async function POST(req:Request){if(!sameOrigin(req))return NextResponse.json({error:'Invalid origin'},{status:403});if(!await allowRequest(requestIp(req),'rsvp-confirm',15,600000))return NextResponse.json({error:'Too many attempts'},{status:429});
 try{const {token}=await req.json();if(typeof token!=='string'||token.length>2048)throw new Error('Invalid link');const id=await verifyRsvp(token);
 await prisma.$transaction(async tx=>{const r=await tx.rsvpRequest.findUnique({where:{id}});if(!r||r.expiresAt<=new Date())throw new Error('Expired link');if(r.confirmedAt)return;
 const event=await tx.event.findUnique({where:{id:r.eventId}});if(!event||event.ticketingMode!=="KARMA"||event.price!==0||event.date<=new Date())throw new Error('Event unavailable');
 const exists=await tx.rsvp.findUnique({where:{eventId_email:{eventId:r.eventId,email:r.email}}});if(!exists){const seat=await tx.event.updateMany({where:{id:r.eventId,ticketingMode:"KARMA",price:0,date:{gt:new Date()},remaining:{gte:1}},data:{remaining:{decrement:1}}});if(!seat.count)throw new Error('Sold out');await tx.rsvp.create({data:{eventId:r.eventId,email:r.email,name:r.name,userId:r.userId}});}await tx.rsvpRequest.update({where:{id},data:{confirmedAt:new Date()}});},{isolationLevel:'Serializable'});
 return NextResponse.json({message:'RSVP confirmed.'});}catch{return NextResponse.json({error:'Confirmation failed. The link may be expired, the event full, or the service temporarily unavailable.'},{status:409});}}
