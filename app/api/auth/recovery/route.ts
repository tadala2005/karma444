import {NextResponse} from 'next/server';
import {randomBytes,createHash} from 'node:crypto';
import bcrypt from 'bcryptjs';
import {z} from 'zod';
import {prisma} from '@/lib/db';
import {sameOrigin} from '@/lib/origin';
import {allowRequest,requestIp} from '@/lib/limits';
import {enqueueMail} from '@/lib/mail';
const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
const schema=z.discriminatedUnion('action',[z.object({action:z.literal('request'),email:z.string().email().max(254).transform(v=>v.toLowerCase())}),z.object({action:z.literal('reset'),token:z.string().regex(/^[a-f0-9]{64}$/),password:z.string().min(12).max(72).refine(v=>Buffer.byteLength(v)<=72)})]);
export async function POST(req:Request){
 if(!sameOrigin(req))return NextResponse.json({error:'Invalid origin'},{status:403});
 if(!await allowRequest(requestIp(req),'recovery',5,900000))return NextResponse.json({error:'Try again later'},{status:429});
 const parsed=schema.safeParse(await req.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:'Invalid details'},{status:400});const body=parsed.data;
 try{
 if(body.action==='request'){
  if(!await allowRequest(body.email,'recovery-email',3,3600000))return NextResponse.json({ok:true});
  const user=await prisma.user.findUnique({where:{email:body.email}});
  if(user&&user.role!=='ADMIN'&&!user.googleSub&&process.env.NEXT_PUBLIC_APP_URL&&process.env.RESEND_API_KEY&&process.env.EMAIL_FROM){
   const token=randomBytes(32).toString('hex'), digest=hash(token);const url=new URL('/recover',process.env.NEXT_PUBLIC_APP_URL);url.hash=token;
   await prisma.$transaction(async tx=>{await tx.recoveryToken.updateMany({where:{userId:user.id,usedAt:null},data:{usedAt:new Date()}});await tx.recoveryToken.create({data:{hash:digest,userId:user.id,expiresAt:new Date(Date.now()+30*60000)}});await enqueueMail(tx,`recovery-${digest}`,user.email,'Karma password recovery',`Open within 30 minutes: ${url.toString()}\nIgnore if you did not request this.`);},{isolationLevel:'Serializable'});
  }return NextResponse.json({ok:true});
 }
 const passwordHash=await bcrypt.hash(body.password,12);
 await prisma.$transaction(async tx=>{const token=await tx.recoveryToken.findUnique({where:{hash:hash(body.token)}});if(!token||token.usedAt||token.expiresAt<=new Date())throw new Error('invalid');const claimed=await tx.recoveryToken.updateMany({where:{hash:token.hash,usedAt:null,expiresAt:{gt:new Date()}},data:{usedAt:new Date()}});if(!claimed.count)throw new Error('invalid');const changed=await tx.user.updateMany({where:{id:token.userId,role:{not:'ADMIN'},googleSub:null},data:{passwordHash,sessionVersion:{increment:1},emailVerifiedAt:new Date()}});if(!changed.count)throw new Error('invalid');await tx.recoveryToken.updateMany({where:{userId:token.userId,usedAt:null},data:{usedAt:new Date()}});},{isolationLevel:'Serializable'});
 return NextResponse.json({ok:true});
 }catch{return NextResponse.json({error:body.action==='reset'?'Invalid or expired link':'Recovery unavailable'},{status:400});}
}
