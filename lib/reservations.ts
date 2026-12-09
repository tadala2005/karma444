import type {Prisma} from '@prisma/client';
export type StockLine={kind:'PRODUCT'|'TICKET';catalogId:string;variantId?:string|null;quantity:number;unitPrice?:number};
export class ReservationUnavailable extends Error{}
// Holds are logical, never decrement inventory until provider verification. Expiry releases them automatically.
export async function assertAvailable(tx:Prisma.TransactionClient,lines:StockLine[],excludeReference?:string,checkPrice=false){
 const ids=[...new Set(lines.map(x=>x.catalogId))];
 const productIds=[...new Set(lines.filter(x=>x.kind==='PRODUCT').map(x=>x.catalogId))];
 const eventIds=[...new Set(lines.filter(x=>x.kind==='TICKET').map(x=>x.catalogId))];
 const now=new Date();
 const [products,events,holds]=await Promise.all([
  tx.product.findMany({where:{id:{in:productIds}},select:{id:true,stock:true,price:true,releaseAt:true,costPrice:true,creatorId:true,commissionBps:true,creator:{select:{name:true}},variants:{select:{id:true,stock:true,active:true,costPrice:true}}}}),
  tx.event.findMany({where:{id:{in:eventIds}},select:{id:true,remaining:true,price:true,date:true,ticketingMode:true,creatorId:true,commissionBps:true,creator:{select:{name:true}}}}),
  tx.orderItem.findMany({where:{catalogId:{in:ids},order:{status:'PENDING',reservationExpiresAt:{gt:now},...(excludeReference?{reference:{not:excludeReference}}:{})}},select:{kind:true,catalogId:true,variantId:true,quantity:true}})
 ]);
 const sum=(items:StockLine[],kind:StockLine['kind'],id:string,variant?:string)=>items.reduce((n,x)=>n+(x.kind===kind&&x.catalogId===id&&(!variant||x.variantId===variant)?x.quantity:0),0);
 for(const id of productIds){const p=products.find(x=>x.id===id);if(!p||(checkPrice&&p.releaseAt&&p.releaseAt>now)||(checkPrice&&lines.some(x=>x.kind==='PRODUCT'&&x.catalogId===id&&x.unitPrice!==p.price))||sum(lines,'PRODUCT',id)+sum(holds,'PRODUCT',id)>p.stock)throw new ReservationUnavailable('Product unavailable');for(const line of lines.filter(x=>x.kind==='PRODUCT'&&x.catalogId===id&&x.variantId)){const v=p.variants.find(x=>x.id===line.variantId&&x.active);if(!v||sum(lines,'PRODUCT',id,v.id)+sum(holds,'PRODUCT',id,v.id)>v.stock)throw new ReservationUnavailable('Variant unavailable');}}
 for(const id of eventIds){const e=events.find(x=>x.id===id);if(!e||(checkPrice&&(e.ticketingMode!=="KARMA"||e.date<=now||lines.some(x=>x.kind==='TICKET'&&x.catalogId===id&&x.unitPrice!==e.price)))||sum(lines,'TICKET',id)+sum(holds,'TICKET',id)>e.remaining)throw new ReservationUnavailable('Tickets unavailable');}
 return {products,events};
}
