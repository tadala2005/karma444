import {NextResponse} from 'next/server';
import {prisma} from '@/lib/db';
import {sameOrigin} from '@/lib/origin';
import {allowRequest,requestIp} from '@/lib/limits';
import {issueOrderAccess} from '@/lib/order-access';
import {z} from 'zod';
export async function POST(req:Request){if(!sameOrigin(req))return NextResponse.json({error:'Invalid origin'},{status:403});if(!await allowRequest(requestIp(req),'order-lookup',6,600000))return NextResponse.json({error:'Too many attempts'},{status:429});try{const {reference,email}=z.object({reference:z.string().regex(/^KARMA-[a-f0-9-]{36}$/i),email:z.string().email().max(180).transform(x=>x.trim().toLowerCase())}).parse(await req.json());const order=await prisma.order.findUnique({where:{reference},select:{email:true,userId:true}});if(!order||order.userId||order.email.toLowerCase()!==email)return NextResponse.json({error:'Order not found. Account orders require sign-in.'},{status:404});await issueOrderAccess(reference);return NextResponse.json({reference});}catch{return NextResponse.json({error:'Order lookup unavailable'},{status:400});}}
