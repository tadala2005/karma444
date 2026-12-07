import {SignJWT,jwtVerify} from 'jose';
import {randomUUID} from 'node:crypto';
function secret(){const value=process.env.SESSION_SECRET;if(!value||value.length<32)throw new Error('Missing session secret');return new TextEncoder().encode(value);}
export async function signRsvp(requestId:string){return new SignJWT({}).setProtectedHeader({alg:'HS256'}).setIssuer('karma-app').setAudience('karma-rsvp').setSubject(requestId).setJti(randomUUID()).setIssuedAt().setExpirationTime('30m').sign(secret());}
export async function verifyRsvp(token:string){const {payload}=await jwtVerify(token,secret(),{issuer:'karma-app',audience:'karma-rsvp',algorithms:['HS256']});if(!payload.sub)throw new Error('Missing request');return payload.sub;}
