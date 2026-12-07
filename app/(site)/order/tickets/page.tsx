import QRCode from "qrcode";
import Link from "next/link";
import {prisma} from "@/lib/db";
import {mayReadOrder} from "@/lib/order-access";
import {confirmedSalesStatuses} from "@/lib/creator-core";
import {notFound} from "next/navigation";
export const dynamic="force-dynamic";
export const metadata={title:"Order tickets",robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<{ref?:string}>}) {
  const {ref}=await searchParams;
  if(typeof ref!=="string"||!/^KARMA-[a-f0-9-]{36}$/i.test(ref))notFound();
  const order=await prisma.order.findUnique({where:{reference:ref},select:{id:true,reference:true,userId:true,cartId:true,status:true}});
  if(!order||!await mayReadOrder(order))notFound();
  const paid=confirmedSalesStatuses.some(s=>s===order.status);
  const tickets=paid?await prisma.ticket.findMany({where:{orderId:order.id,order:{status:{in:[...confirmedSalesStatuses]}}},select:{id:true,code:true,checkedInAt:true,eventId:true},orderBy:{createdAt:"asc"}}):[];
  const events=tickets.length?await prisma.event.findMany({where:{id:{in:tickets.map(t=>t.eventId)}},select:{id:true,title:true}}):[];
  return <main className="main-container page-pad"><Link href={`/order?ref=${encodeURIComponent(ref)}`} className="plain-back">BACK TO ORDER</Link><h1 className="page-title">YOUR TICKETS.</h1><p>Keep these entry credentials private.</p>{tickets.length?await Promise.all(tickets.map(async t=><section className="account-panel" key={t.id}><h2>{events.find(e=>e.id===t.eventId)?.title||"Event ticket"}</h2><img src={await QRCode.toDataURL(t.code,{width:192,margin:2,errorCorrectionLevel:"M"})} alt="Ticket QR code" width={192} height={192}/><p style={{overflowWrap:"anywhere"}}><code>{t.code}</code></p><p>{t.checkedInAt?"Already checked in":"Valid for one entry"}</p></section>)):<p>No confirmed tickets are available for this order.</p>}</main>;
}
