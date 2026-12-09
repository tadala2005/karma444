import {cache} from 'react';
import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
import {permits,type Permission} from './permissions';
import { prisma } from '@/lib/db';

const COOKIE = 'karma_session';
const secret = () => {
  const raw = process.env.SESSION_SECRET;
  if (!raw || raw.length < 32) throw new Error('SESSION_SECRET must be configured (minimum 32 characters)');
  return new TextEncoder().encode(raw);
};

async function readSessionUser() {
  try {
    const token = (await cookies()).get(COOKIE)?.value;
    if (!token) return null;
    const { payload } = await jwtVerify(token, secret(), { issuer: 'karma-app', audience: 'karma-users', algorithms: ['HS256'] });
    if (typeof payload.sub !== 'string') return null;
    const user=await prisma.user.findUnique({where:{id:payload.sub}, select:{id:true, name:true, email:true, role:true, sessionVersion:true,adminPermissions:true}});
    if(!user || (payload.sv??0)!==user.sessionVersion)return null;
    if(user?.role==='ADMIN' && (payload.mfa!==true || typeof payload.iat!=='number' || Date.now()/1000-payload.iat>1800))return null;
    return user;
  } catch { return null; }
}

export const sessionUser=cache(readSessionUser);

export async function issueSession(userId: string, adminMfa=false,expectedVersion?:number) {
  const user=await prisma.user.findUniqueOrThrow({where:{id:userId},select:{sessionVersion:true}});
  if(expectedVersion!==undefined&&user.sessionVersion!==expectedVersion)throw Error("Credentials changed; sign in again");
  const token = await new SignJWT({mfa:adminMfa,sv:user.sessionVersion}).setProtectedHeader({alg:'HS256'}).setSubject(userId)
    .setIssuedAt().setIssuer('karma-app').setAudience('karma-users').setExpirationTime(adminMfa?'30m':'7d').sign(secret());
  (await cookies()).set(COOKIE, token, {httpOnly:true, secure:process.env.NODE_ENV==='production', sameSite:'lax', path:'/', maxAge:adminMfa?1800:60*60*24*7});
}
export async function clearSession() { (await cookies()).delete(COOKIE); }
export async function requireAdmin(scope?:Permission) {
  const user=await sessionUser();
  if (!user || !permits(user.role,user.adminPermissions,scope)) return null;
  return user;
}
