import {NextResponse} from 'next/server';
import {sameOrigin} from './origin';
import {requireAdmin} from './auth';
import {allowRequest,requestIp} from './limits';
import {prisma} from './db';
export async function guardAdminMutation(req:Request){
 if(!sameOrigin(req))return NextResponse.json({error:'Invalid origin'},{status:403});
 const admin=await requireAdmin();if(!admin)return NextResponse.json({error:'Forbidden'},{status:403});
 if(!await allowRequest(`${admin.id}:${requestIp(req)}`,'admin-mutation',60,60000))return NextResponse.json({error:'Too many requests or security service unavailable'},{status:429});
 try{await prisma.adminAudit.create({data:{actorId:admin.id,method:req.method,path:new URL(req.url).pathname,action:'ATTEMPT'}});}catch{return NextResponse.json({error:'Audit service unavailable'},{status:503});}
 return null;
}

export async function auditSuccess(req:Request,action:string){try{const admin=await requireAdmin();if(admin)await prisma.adminAudit.create({data:{actorId:admin.id,method:req.method,path:new URL(req.url).pathname,action}});}catch{console.error("[KARMA] Admin success audit unavailable; attempt retained");}}
