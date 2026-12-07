import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
import {matchTotp} from './totp-core';
import {prisma} from './db';
function key(){const value=process.env.ADMIN_TOTP_ENCRYPTION_KEY||'';if(!/^[a-f0-9]{64}$/i.test(value))throw new Error('Admin MFA key missing');return Buffer.from(value,'hex');}
export function encryptTotp(secret:Buffer,userId:string){const iv=randomBytes(12);const cipher=createCipheriv('aes-256-gcm',key(),iv);cipher.setAAD(Buffer.from(userId));const data=Buffer.concat([cipher.update(secret),cipher.final()]);return [iv,cipher.getAuthTag(),data].map(x=>x.toString('hex')).join('.');}
function decryptTotp(value:string,userId:string){const [iv,tag,data]=value.split('.').map(x=>Buffer.from(x,'hex'));const cipher=createDecipheriv('aes-256-gcm',key(),iv);cipher.setAAD(Buffer.from(userId));cipher.setAuthTag(tag);return Buffer.concat([cipher.update(data),cipher.final()]);}
export async function verifyAdminTotp(user:{id:string;totpSecret:string|null},code:unknown){if(!user.totpSecret)return false;try{const step=matchTotp(decryptTotp(user.totpSecret,user.id),code);if(step===null)return false;const result=await prisma.user.updateMany({where:{id:user.id,totpSecret:user.totpSecret,OR:[{lastTotpStep:null},{lastTotpStep:{lt:step}}]},data:{lastTotpStep:step}});return result.count===1;}catch{return false;}}
