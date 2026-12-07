import {prisma} from "@/lib/db";
import {confirmedSalesStatuses} from "@/lib/creator-core";
// Only confirmed non-refunded item-level gross sales; no customer information.
// Unset commission terms are kept separate, never interpreted as zero or as a payable balance.
export async function creatorSales(ids:string[]){
 if(!ids.length)return [];
 const rows=await prisma.orderItem.groupBy({by:["creatorId","kind","title","commissionBpsSnapshot"],where:{creatorId:{in:ids},order:{status:{in:[...confirmedSalesStatuses]}}},_sum:{quantity:true,subtotal:true,commissionAmountSnapshot:true},orderBy:{_sum:{subtotal:"desc"}}});
 return rows;
}

export async function referralSales(ids:string[]){
 if(!ids.length)return [];
 return prisma.order.groupBy({by:["referralArtistId"],where:{referralArtistId:{in:ids},status:{in:[...confirmedSalesStatuses]}},_count:{_all:true},_sum:{total:true}});
}
