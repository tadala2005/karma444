import { NextResponse } from 'next/server';
import { cartOperation, CartError, mutationSchema } from '@/lib/cart';
import { sameOrigin } from '@/lib/origin';
import { allowRequest,requestIp } from '@/lib/limits';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const fail=(error:string,status:number)=>NextResponse.json({error},{status});
export async function GET(){try{const {items}=await cartOperation();return NextResponse.json({items},{headers:{'Cache-Control':'no-store'}});}catch{return fail('Bag is temporarily unavailable.',503);}}
export async function POST(req:Request){
 if(!sameOrigin(req))return fail('Invalid origin.',403);
 if(!(await allowRequest(requestIp(req),'cart',100,60000)))return fail('Too many bag updates.',429);
 try{const input=mutationSchema.safeParse(await req.json());if(!input.success)return fail('Invalid bag update.',400);const {items}=await cartOperation(input.data);return NextResponse.json({items},{headers:{'Cache-Control':'no-store'}});}
 catch(e){if(e instanceof CartError)return fail(e.message,409);return fail('Bag is temporarily unavailable.',503);}
}
