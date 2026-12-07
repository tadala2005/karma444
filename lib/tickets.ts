import {randomBytes} from 'node:crypto';
import type {Prisma} from '@prisma/client';
export async function issueTickets(tx:Prisma.TransactionClient,order:{id:string;items:{id:string;kind:string;catalogId:string;quantity:number}[]}){
 const tickets=order.items.flatMap(item=>item.kind==='TICKET'?Array.from({length:item.quantity},(_,i)=>({orderId:order.id,orderItemId:item.id,eventId:item.catalogId,serial:i+1,code:randomBytes(16).toString('hex')})):[]);
 if(tickets.length)await tx.ticket.createMany({data:tickets,skipDuplicates:true});
 return tx.ticket.findMany({where:{orderId:order.id},select:{code:true,eventId:true}});
}
