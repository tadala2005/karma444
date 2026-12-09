import {NextResponse} from "next/server";
import {z} from "zod";
import {prisma} from "@/lib/db";
import {guardAdminMutation,auditSuccess} from "@/lib/admin-guard";
import {enqueueMail} from "@/lib/mail";
import {confirmedSalesStatuses} from "@/lib/creator-core";
const schema=z.object({courier:z.string().trim().max(100),trackingReference:z.string().trim().max(120),deliveryQuote:z.number().int().min(0).max(50000000).nullable(),note:z.string().trim().max(500),version:z.string().datetime()});
export async function PATCH(req:Request,{params}:{params:Promise<{id:string}>}) {
 const denied=await guardAdminMutation(req,"support");if(denied)return denied;
 const {id}=await params;
 try {
  const data=schema.parse(await req.json());
  const result=await prisma.$transaction(async tx=>{
   const order=await tx.order.findFirst({where:{id,status:{in:[...confirmedSalesStatuses]},items:{some:{kind:"PRODUCT"}}},select:{id:true,reference:true,email:true,updatedAt:true,dispatchCourier:true,trackingReference:true,deliveryQuote:true,shippingFee:true,fulfilmentNote:true}});
   if(!order||order.updatedAt.toISOString()!==data.version)return false;
   const values={dispatchCourier:data.courier||null,trackingReference:data.trackingReference||null,deliveryQuote:order.shippingFee===null?data.deliveryQuote:null,fulfilmentNote:data.note||null};
   if(order.dispatchCourier===values.dispatchCourier&&order.trackingReference===values.trackingReference&&order.deliveryQuote===values.deliveryQuote&&order.fulfilmentNote===values.fulfilmentNote)return true;
   const now=new Date();
   const changed=await tx.order.updateMany({where:{id,updatedAt:order.updatedAt,status:{in:[...confirmedSalesStatuses]}},data:{...values,fulfilmentUpdatedAt:now}});
   if(!changed.count)return false;
   await enqueueMail(tx,`fulfilment-${id}-${now.getTime()}`,order.email,"Karma delivery update",`Delivery or collection information for order ${order.reference} has been updated. Visit Karma Curated and open your order to review the details. Any separately quoted delivery fee is shown on your order. Do not pay for delivery already included in checkout.`);
   return true;
  });
  if(!result)return NextResponse.json({error:"Order changed or is not a confirmed merchandise order. Refresh and try again."},{status:409});
  await auditSuccess(req,`FULFILMENT:${id}`);return NextResponse.json({ok:true});
 } catch(error) {return NextResponse.json({error:"Unable to save fulfilment details. Check the fields and try again."},{status:400});}
}
