import {verifyAdminTotp} from "@/lib/totp";
import { verifyChallenge } from "@/lib/turnstile";
import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { issueSession } from '@/lib/auth';
import { allowRequest, requestIp } from '@/lib/limits';
import { loginSchema } from '@/lib/schemas';
import { sameOrigin } from '@/lib/origin';
const DUMMY_HASH='$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6Ttx4h4N7B0Hhq8F5Wwdu4FdG6d0a';
export async function POST(req:Request) {
  if(!sameOrigin(req)) return NextResponse.json({error:"Invalid origin."},{status:403});
  if(!(await allowRequest(requestIp(req),'login',10,15*60*1000))) return NextResponse.json({error:'Too many attempts'}, {status:429});
  try{
    const body=await req.json();
    if(!await verifyChallenge(body?.turnstileToken,"login"))return NextResponse.json({error:"Security verification failed. Please try again."},{status:400});
    const {email,password}=loginSchema.parse(body);
    const limits=await Promise.all([allowRequest(email,"login-account",5,15*60*1000),allowRequest(requestIp(req)+":"+email,"login-pair",5,15*60*1000)]);
    if(limits.some(ok=>!ok))return NextResponse.json({error:"Too many attempts. Try again later."},{status:429});
    const user=await prisma.user.findUnique({where:{email}});
    const matches=await bcrypt.compare(password,user?.passwordHash || DUMMY_HASH);
    if(!user || user.googleSub || !matches) return NextResponse.json({error:'Incorrect email or password'},{status:401});
    if(user.role==='ADMIN' && !await verifyAdminTotp(user,body.totp))return NextResponse.json({error:"Incorrect credentials or verification code"},{status:401});
    await issueSession(user.id,user.role==='ADMIN',user.sessionVersion);
    return NextResponse.json({user:{id:user.id,name:user.name,email:user.email,role:user.role}});
  }catch(e:any){
    if(e?.name==='ZodError') return NextResponse.json({error:'Valid email and password required'},{status:400});
    return NextResponse.json({error:'Login temporarily unavailable'},{status:503});
  }
}
