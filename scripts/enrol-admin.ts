import 'dotenv/config';
import {randomBytes} from 'node:crypto';
import {createInterface} from 'node:readline/promises';
import {prisma} from '../lib/db';
import {base32,matchTotp} from '../lib/totp-core';
import {encryptTotp} from '../lib/totp';
async function main(){const email=process.argv[2]?.trim().toLowerCase();if(!email)throw new Error('Usage: npx tsx scripts/enrol-admin.ts admin@example.com');const user=await prisma.user.findUnique({where:{email}});if(!user||user.role!=='ADMIN')throw new Error('Admin not found');const secret=randomBytes(20);console.log('Enter this secret into your authenticator (time-based, SHA1, 6 digits, 30s). Keep it private:',base32(secret));const rl=createInterface({input:process.stdin,output:process.stdout});try{const code=await rl.question('Enter current authenticator code: ');const step=matchTotp(secret,code.trim());if(step===null)throw new Error('Invalid code. No changes made.');await prisma.user.update({where:{id:user.id},data:{totpSecret:encryptTotp(secret,user.id),lastTotpStep:step}});console.log('MFA enrolled. Wait for a fresh code before signing in.');}finally{rl.close();}}
main().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>prisma.$disconnect());
