import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { cookies } from 'next/headers';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { sessionUser } from './auth';
import { prisma } from './db';

const COOKIE = 'karma_bag';
export const lineSchema = z.object({kind:z.enum(['PRODUCT','TICKET']),id:z.string().min(1).max(128),size:z.string().trim().min(1).max(36).optional(),color:z.string().trim().min(1).max(50).optional(),quantity:z.number().int().min(1).max(10)});
export type Line = z.infer<typeof lineSchema>;
const linesSchema = z.array(lineSchema).max(25);
export const mutationSchema = z.discriminatedUnion('action',[
 z.object({action:z.literal('add'),line:lineSchema}),
 z.object({action:z.literal('quantity'),line:lineSchema}),
 z.object({action:z.literal('remove'),line:lineSchema}),
 z.object({action:z.literal('import'),lines:linesSchema}),
]);
type Mutation = z.infer<typeof mutationSchema>;
type Tx = Prisma.TransactionClient;
export function linesOf(value: unknown): Line[] { const result=linesSchema.safeParse(value);return result.success?result.data:[]; }
export const lineKey = (x: Pick<Line,'kind'|'id'|'size'|'color'>) => JSON.stringify([x.kind,x.id,x.size?.toLowerCase()||'',x.color?.toLowerCase()||'']);
function merge(a: Line[], b: Line[]) {
 const map=new Map(a.map(x=>[lineKey(x),x]));
 for(const x of b){const k=lineKey(x),prev=map.get(k);if(prev)map.set(k,{...prev,quantity:Math.min(10,prev.quantity+x.quantity)});else if(map.size<25)map.set(k,x);}
 return [...map.values()];
}
async function identity(createGuest: boolean, knownUser?: Awaited<ReturnType<typeof sessionUser>>) {
 const jar=await cookies();const user=knownUser===undefined?await sessionUser():knownUser;
 let token=jar.get(COOKIE)?.value;
 if(!token || !/^[a-f0-9]{64}$/.test(token))token=undefined;
 if(!user && !token && createGuest){token=randomBytes(32).toString('hex');jar.set(COOKIE,token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:60*60*24*30});}
 const guest=token?'g:'+createHash('sha256').update(token).digest('hex'):null;
 return {id:user?'u:'+user.id:guest,userId:user?.id??null,guest};
}
// Hydrate all cart entries in a bounded set of catalogue queries.
async function loadCatalog(tx: Tx, lines: Line[]) {
 const productIds=[...new Set(lines.filter(x=>x.kind==='PRODUCT').map(x=>x.id))];
 const eventIds=[...new Set(lines.filter(x=>x.kind==='TICKET').map(x=>x.id))];
 const products=productIds.length?await tx.product.findMany({where:{id:{in:productIds},OR:[{releaseAt:null},{releaseAt:{lte:new Date()}}]},select:{id:true,name:true,category:true,price:true,stock:true,slug:true,image:true,variants:{where:{active:true},select:{size:true,color:true,stock:true,image:true}}}}):[];
 const events=eventIds.length?await tx.event.findMany({where:{id:{in:eventIds}},select:{id:true,title:true,slug:true,image:true,date:true,price:true,remaining:true,ticketingMode:true}}):[];
 return {products:new Map(products.map(p=>[p.id,p])),events:new Map(events.map(e=>[e.id,e]))};
}
function catalogLine(catalog: Awaited<ReturnType<typeof loadCatalog>>, line: Line, checkStock: boolean) {
 if(line.kind==='PRODUCT'){
  const p=catalog.products.get(line.id);if(!p||p.price<=0)return null;
  const v=p.variants.find(v=>v.size.toLowerCase()===line.size?.toLowerCase()&&v.color.toLowerCase()===line.color?.toLowerCase());
  if(p.variants.length&&!v)return null;
  if(!p.variants.length&&(line.size||line.color||/skull|headwear/i.test(p.name+' '+p.category)))return null;
  if(checkStock&&Math.min(p.stock,v?.stock??p.stock)<line.quantity)return null;
  return {...line,size:v?.size,color:v?.color,slug:p.slug,title:p.name,image:v?.image||p.image,unitPrice:p.price};
 }
 if(line.size||line.color)return null;
 const e=catalog.events.get(line.id);if(!e||e.ticketingMode!=="KARMA"||e.price<=0||e.date<=new Date()||(checkStock&&e.remaining<line.quantity))return null;
 return {...line,slug:e.slug,title:e.title,image:e.image,unitPrice:e.price};
}
export class CartError extends Error {}
export async function cartOperation(mutation?: Mutation) {
 const who=await identity(Boolean(mutation));if(!who.id)return {items:[],id:null,revision:null};
 const id=who.id;
 for(let attempt=0;attempt<4;attempt++){
  try {return await prisma.$transaction(async tx=>{
   let cart=await tx.cart.findUnique({where:{id}});let lines=linesOf(cart?.items);let changed=false;
   if(who.userId&&who.guest){const guest=await tx.cart.findUnique({where:{id:who.guest}});if(guest){lines=merge(lines,linesOf(guest.items));await tx.cart.delete({where:{id:guest.id}});changed=true;}}
   const catalog=await loadCatalog(tx,[...lines,...(mutation?(mutation.action==='import'?mutation.lines:[mutation.line]):[])]);
   if(mutation){
    if(mutation.action==='import'){
     // Import the old browser cart only when the database cart is empty. Repeated import is harmless.
     if(!lines.length){for(const line of mutation.lines){if(catalogLine(catalog,line,true))lines=merge(lines,[line]);}changed=true;}
    }else{
     const {line,action}=mutation;const key=lineKey(line);const old=lines.find(x=>lineKey(x)===key);
     if(action==='remove'){lines=lines.filter(x=>lineKey(x)!==key);changed=true;}
     else if(action==='quantity'&&!old){throw new CartError('Item is no longer in your bag.');}
     else{
      const quantity=action==='add'?(old?.quantity??0)+line.quantity:line.quantity;
      if(quantity>10)throw new CartError('Maximum 10 units per selection.');
      if(!old&&lines.length>=25)throw new CartError('Your bag is full.');
      const valid=catalogLine(catalog,{...line,quantity},true);if(!valid)throw new CartError('This selection is unavailable or exceeds stock.');
      const canonical=lineSchema.parse(valid);if(line.kind==='PRODUCT'){const otherUnits=lines.filter(x=>x.kind==='PRODUCT'&&x.id===line.id&&lineKey(x)!==key).reduce((sum,x)=>sum+x.quantity,0);const product=catalog.products.get(line.id);if(!product||otherUnits+quantity>product.stock)throw new CartError('Your combined selections exceed the product stock.');}lines=lines.filter(x=>lineKey(x)!==key);lines.push(canonical);changed=true;
     }
    }
   }
   const items=[];for(const line of lines){const item=catalogLine(catalog,line,false);if(item)items.push(item);}
   if(items.length!==lines.length){lines=items.map(x=>lineSchema.parse(x));changed=true;}
   if(changed){const json=JSON.parse(JSON.stringify(lines)) as Prisma.InputJsonValue;cart=await tx.cart.upsert({where:{id},create:{id,userId:who.userId,items:json,revision:randomUUID()},update:{items:json,revision:randomUUID()}});}
   return {items,id,revision:cart?.revision??null};
  },{isolationLevel:'Serializable',timeout:15000});}
  catch(e){if(attempt<3&&e instanceof Prisma.PrismaClientKnownRequestError&&['P2034','P2002','P2025'].includes(e.code))continue;throw e;}
 }
 throw new CartError('Bag is temporarily unavailable.');
}
export async function cartSnapshot(){return cartOperation();}
export async function clearPurchasedCart(tx:Tx,cartId:string|null,revision:string|null){
 if(cartId&&revision!==null)await tx.cart.updateMany({where:{id:cartId,revision},data:{items:[],revision:randomUUID()}});
}

// Checkout needs only identifiers and quantities, not hydrated catalogue data.
export async function checkoutCartSnapshot(user: Awaited<ReturnType<typeof sessionUser>>) {
 const who=await identity(false,user);
 if(!who.id)return {items:[],id:null,revision:null};
 const cart=await prisma.cart.findUnique({where:{id:who.id},select:{items:true,revision:true}});
 return {items:linesOf(cart?.items),id:who.id,revision:cart?.revision??null};
}
