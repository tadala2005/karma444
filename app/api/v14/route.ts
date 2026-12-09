import {NextResponse} from 'next/server';
import {z} from 'zod';
import {prisma} from '@/lib/db';
import {sessionUser,requireAdmin,clearSession} from '@/lib/auth';
import {guardAdminMutation,auditSuccess} from '@/lib/admin-guard';
import {sameOrigin} from '@/lib/origin';
import {allowRequest,requestIp} from '@/lib/limits';
import {permissions,type Permission} from '@/lib/permissions';
import {promotionDiscount} from '@/lib/promotions';
import {requestRefund,confirmRefund} from '@/lib/refunds';
import {reconcileOrder} from '@/lib/paychangu';
import {checkoutCartSnapshot} from '@/lib/cart';
const id=z.string().min(1).max(128),price=z.number().int().min(0).max(50000000),note=z.string().trim().min(3).max(1000),code=z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{1,32}$/);
const schema=z.discriminatedUnion('action',[
 z.object({action:z.literal('revoke')}),
 z.object({action:z.literal('wishlist'),productId:id,enabled:z.boolean()}),
 z.object({action:z.literal('restock'),productId:id,variantId:id.optional(),enabled:z.boolean()}),
 z.object({action:z.literal('quote'),code}),
 z.object({action:z.literal('return'),orderId:id,reason:note}),
 z.object({action:z.literal('refundRequest'),orderId:id,reason:note}),
 z.object({action:z.literal('refundConfirm'),id,providerReference:note,restock:z.boolean()}),
 z.object({action:z.literal('refundReject'),id}),
 z.object({action:z.literal('reconcile'),reference:z.string().regex(/^KARMA-[a-f0-9-]{36}$/i)}),
 z.object({action:z.literal('expense'),description:note,category:note,amount:price.positive(),incurredAt:z.string().datetime()}),
 z.object({action:z.literal('variant'),id,sku:z.string().trim().min(1).max(80),costPrice:price.nullable()}),
 z.object({action:z.literal('drop'),id,releaseAt:z.string().datetime().nullable(),costPrice:price.nullable()}),
 z.object({action:z.literal('promotion'),code,percent:z.number().int().min(1).max(90),minSubtotal:price,startsAt:z.string().datetime(),endsAt:z.string().datetime().nullable(),active:z.boolean(),bundleProductIds:z.array(id).max(20)}),
 z.object({action:z.literal('staff'),id,grants:z.array(z.enum(permissions)).min(1)})
]);
const scopes:Record<string,Permission>={refundRequest:'finance',refundConfirm:'finance',refundReject:'finance',reconcile:'finance',expense:'finance',variant:'catalog',drop:'catalog',promotion:'catalog',staff:'staff'};
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});
export async function POST(req:Request){if(!sameOrigin(req))return json({error:'Invalid origin'},403);if(!await allowRequest(requestIp(req),'v14',60,60000))return json({error:'Try again later'},429);const p=schema.safeParse(await req.json().catch(()=>null));if(!p.success)return json({error:'Invalid input'},400);const b=p.data;const u=await sessionUser();try{
 if(b.action==='quote'){const bag=await checkoutCartSnapshot(u);const ids=bag.items.filter(x=>x.kind==='PRODUCT').map(x=>x.id);const products=await prisma.product.findMany({where:{id:{in:ids},OR:[{releaseAt:null},{releaseAt:{lte:new Date()}}]},select:{id:true,price:true}});const lines=bag.items.flatMap(x=>{const product=products.find(p=>p.id===x.id);return x.kind==='PRODUCT'&&product?[{kind:x.kind,catalogId:x.id,subtotal:product.price*x.quantity}]:[]});const discount=promotionDiscount(await prisma.promotion.findUnique({where:{code:b.code}}),lines);return discount?json({discount,code:b.code}):json({error:'Code is not eligible for this bag'},400);}
 if(!u)return json({error:'Sign in first'},401);const scope=scopes[b.action];if(scope){const denied=await guardAdminMutation(req,scope);if(denied)return denied;if(b.action==='staff'&&!await requireAdmin())return json({error:'Full administrator required'},403);}
 switch(b.action){
 case 'revoke':await prisma.user.update({where:{id:u.id},data:{sessionVersion:{increment:1}}});await clearSession();break;
 case 'wishlist':if(b.enabled){await prisma.product.findUniqueOrThrow({where:{id:b.productId}});await prisma.wishlistItem.upsert({where:{userId_productId:{userId:u.id,productId:b.productId}},create:{userId:u.id,productId:b.productId},update:{}});}else await prisma.wishlistItem.deleteMany({where:{userId:u.id,productId:b.productId}});break;
 case 'restock':{const variantId=b.variantId??'';if(b.enabled){const product=await prisma.product.findUniqueOrThrow({where:{id:b.productId},include:{variants:{where:{active:true}}}});if(product.variants.length&&!product.variants.some(v=>v.id===variantId))throw Error('Select a valid variant');if(variantId&&!product.variants.some(v=>v.id===variantId))throw Error('Invalid variant');await prisma.restockAlert.upsert({where:{userId_productId_variantId:{userId:u.id,productId:b.productId,variantId}},update:{},create:{userId:u.id,productId:b.productId,variantId}});}else await prisma.restockAlert.deleteMany({where:{userId:u.id,productId:b.productId,variantId}});break;}
 case 'return':await requestRefund(b.orderId,u.id,b.reason,true);break;
 case 'refundRequest':await requestRefund(b.orderId,u.id,b.reason);break;
 case 'refundConfirm':await confirmRefund(b.id,u.id,b.providerReference,b.restock);break;
 case 'refundReject':{const x=await prisma.refundCase.updateMany({where:{id:b.id,status:'REQUESTED'},data:{status:'REJECTED',confirmedBy:u.id}});if(!x.count)throw Error('Case unavailable');break;}
 case 'reconcile':{const order=await reconcileOrder(b.reference,true);await auditSuccess(req,`V14:RECONCILE:${order.status}`);return json({ok:true,status:order.status});}
 case 'expense':await prisma.expense.create({data:{description:b.description,category:b.category,amount:b.amount,incurredAt:new Date(b.incurredAt),actorId:u.id}});break;
 case 'variant':await prisma.productVariant.update({where:{id:b.id},data:{sku:b.sku,costPrice:b.costPrice}});break;
 case 'drop':await prisma.product.update({where:{id:b.id},data:{releaseAt:b.releaseAt?new Date(b.releaseAt):null,costPrice:b.costPrice}});break;
 case 'promotion':{if(b.endsAt&&new Date(b.endsAt)<=new Date(b.startsAt))throw Error('Invalid dates');const ids=[...new Set(b.bundleProductIds)];if(await prisma.product.count({where:{id:{in:ids}}})!==ids.length)throw Error('Invalid products');const values={percent:b.percent,minSubtotal:b.minSubtotal,startsAt:new Date(b.startsAt),endsAt:b.endsAt?new Date(b.endsAt):null,active:b.active,bundleProductIds:ids};await prisma.promotion.upsert({where:{code:b.code},update:values,create:{code:b.code,...values}});break;}
 case 'staff':if(b.id===u.id)throw Error('Cannot change own grants');await prisma.user.update({where:{id:b.id,role:'ADMIN'},data:{adminPermissions:[...new Set(b.grants)],sessionVersion:{increment:1}}});break;
 }
 if(scope)await auditSuccess(req,`V14:${b.action}`);return json({ok:true});
 }catch(e){console.error('[KARMA] V14 operation failed',b.action,e instanceof Error?e.name:'error');return json({error:'Operation could not be completed. Check eligibility, permissions or existing records.'},409);}}
