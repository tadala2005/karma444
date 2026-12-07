import {NextResponse} from "next/server";
import {z} from "zod";
import {prisma} from "@/lib/db";
import {guardAdminMutation,auditSuccess} from "@/lib/admin-guard";
const schema=z.discriminatedUnion("action",[
 z.object({action:z.literal("owner"),artistId:z.string().min(1).max(128),email:z.union([z.string().trim().email().max(180).toLowerCase(),z.literal("")])}),
 z.object({action:z.literal("listing"),artistId:z.string().min(1).max(128).nullable(),kind:z.enum(["PRODUCT","TICKET"]),slug:z.string().regex(/^[a-z0-9-]+$/).max(180),commissionBps:z.number().int().min(0).max(10000).nullable()})
]);
export async function POST(req:Request){
 const denied=await guardAdminMutation(req);if(denied)return denied;
 try {
  const input=schema.parse(await req.json());
  if(input.action==="owner"){
   const user=input.email?await prisma.user.findUnique({where:{email:input.email},select:{id:true,role:true,emailVerifiedAt:true}}):null;
   if(input.email&&(!user||user.role==="ADMIN"||!user.emailVerifiedAt))return NextResponse.json({error:"Use an existing verified non-admin account."},{status:400});
   const changed=await prisma.artist.updateMany({where:{id:input.artistId},data:{ownerUserId:user?.id??null}});
   if(!changed.count)return NextResponse.json({error:"Artist not found"},{status:404});
   await auditSuccess(req,`CREATOR_OWNER:${input.artistId}:${user?.id??"none"}`);
  } else {
   if(input.artistId&&!await prisma.artist.findUnique({where:{id:input.artistId},select:{id:true}}))return NextResponse.json({error:"Artist not found"},{status:404});
   const data={creatorId:input.artistId,commissionBps:input.artistId?input.commissionBps:null};
   const changed=input.kind==="PRODUCT"?await prisma.product.updateMany({where:{slug:input.slug},data}):await prisma.event.updateMany({where:{slug:input.slug},data});
   if(!changed.count)return NextResponse.json({error:"Listing not found. Check the slug."},{status:404});
   await auditSuccess(req,`CREATOR_LISTING:${input.kind}:${input.slug}:${input.artistId??"none"}:${data.commissionBps??"unset"}`);
  }
  return NextResponse.json({ok:true});
 }catch{return NextResponse.json({error:"Unable to save creator assignment. Check the values and try again."},{status:400});}
}
