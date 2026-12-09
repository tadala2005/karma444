import {cookies} from 'next/headers';
import {createHash} from 'node:crypto';
import {SignJWT,jwtVerify} from 'jose';
import {sessionUser} from './auth';
const COOKIE='karma_order_access';
function key(){const s=process.env.SESSION_SECRET;if(!s||s.length<32)throw new Error('Missing secret');return new TextEncoder().encode(s);}
export async function mayReadOrder(order:{reference:string;userId:string|null;cartId:string|null}){const user=await sessionUser();if(user&&(user.id===order.userId||(user.role==='ADMIN'&&user.adminPermissions.length===0)))return true;const jar=await cookies();const bag=jar.get('karma_bag')?.value;if(!order.userId&&bag&&/^[a-f0-9]{64}$/.test(bag)&&order.cartId==='g:'+createHash('sha256').update(bag).digest('hex'))return true;try{const token=jar.get(COOKIE)?.value;if(!token)return false;const {payload}=await jwtVerify(token,key(),{issuer:'karma-app',audience:'karma-order',algorithms:['HS256']});return payload.sub===order.reference;}catch{return false;}}
export async function issueOrderAccess(reference:string){const token=await new SignJWT({}).setProtectedHeader({alg:'HS256'}).setIssuer('karma-app').setAudience('karma-order').setSubject(reference).setExpirationTime('30m').sign(key());(await cookies()).set(COOKIE,token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:1800});}
