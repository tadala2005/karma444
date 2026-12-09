import { allowRequest, requestIp } from "@/lib/limits";
import { NextRequest,NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { issueSession } from '@/lib/auth';
import { exchangeGoogle,flowSchema,googleConfig,OAUTH_COOKIE,safeNext,cookieOptions } from '@/lib/google-auth';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(req:NextRequest){
 if(!await allowRequest(requestIp(req),"google-callback",20,15*60*1000))return NextResponse.json({error:"Too many sign-in attempts. Try again later."},{status:429});
 const jar=await cookies();const stored=jar.get(OAUTH_COOKIE)?.value;jar.set(OAUTH_COOKIE,'',{...cookieOptions,maxAge:0});
 let origin=req.nextUrl.origin;
 try{
  const config=googleConfig();origin=config.origin;
  const flow=flowSchema.parse(JSON.parse(stored||'null'));const code=req.nextUrl.searchParams.get('code');
  if(!code||req.nextUrl.searchParams.get('state')!==flow.state||req.nextUrl.searchParams.has('error'))throw new Error('Invalid Google callback');
  const identity=await exchangeGoogle(code,flow);
  let user=await prisma.user.findUnique({where:{googleSub:identity.sub}});
  if(!user){
   // Never link an existing password account merely because its email matches. In particular, never link an admin this way.
   const existing=await prisma.user.findUnique({where:{email:identity.email},select:{id:true}});
   if(existing)throw new Error('Account requires existing sign-in method');
   const passwordHash=await bcrypt.hash(randomBytes(32).toString('base64url'),12);
   user=await prisma.user.create({data:{email:identity.email,name:identity.name,passwordHash,googleSub:identity.sub,emailVerifiedAt:new Date(),role:'USER'}});
  }
  if(user.role==='ADMIN'||user.email!==identity.email)throw new Error('Google identity unavailable');
  await issueSession(user.id,false,user.sessionVersion);return NextResponse.redirect(new URL(safeNext(flow.next),origin),303);
 }catch{return NextResponse.redirect(new URL('/login?google=failed',origin),303);}
}
