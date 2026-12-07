import {cookies} from "next/headers";
import {SignJWT,jwtVerify} from "jose";
const COOKIE="karma_referral";
function secret(){const raw=process.env.SESSION_SECRET;if(!raw||raw.length<32)throw new Error("Referral signing unavailable");return new TextEncoder().encode(raw);}
export async function setCreatorReferral(id:string){
 const token=await new SignJWT({}).setProtectedHeader({alg:"HS256"}).setIssuer("karma-app").setAudience("karma-referral").setSubject(id).setIssuedAt().setExpirationTime("7d").sign(secret());
 (await cookies()).set(COOKIE,token,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:7*86400});
}
export async function referralArtist(){
 try{const token=(await cookies()).get(COOKIE)?.value;if(!token)return null;const {payload}=await jwtVerify(token,secret(),{issuer:"karma-app",audience:"karma-referral",algorithms:["HS256"]});return typeof payload.sub==="string"?payload.sub:null;}catch{return null;}
}

export async function clearCreatorReferral(){(await cookies()).delete(COOKIE);}
