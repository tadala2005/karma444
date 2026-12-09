import {NextResponse} from "next/server";
import {z} from "zod";
import {prisma} from "@/lib/db";
import {sameOrigin} from "@/lib/origin";
import {allowRequest,requestIp} from "@/lib/limits";
import {ANALYTICS_EVENTS} from "@/lib/analytics-events";
const schema=z.object({event:z.enum(ANALYTICS_EVENTS)}).strict();
export const runtime="nodejs";
export async function POST(req:Request){
 if(process.env.NEXT_PUBLIC_KARMA_ANALYTICS_ENABLED!=="true")return new Response(null,{status:204});
 if(Number(req.headers.get("content-length"))>256)return new Response(null,{status:413});
 if(!sameOrigin(req))return new Response(null,{status:403});
 if(!await allowRequest(requestIp(req),"analytics",120,60000))return new Response(null,{status:429});
 try{const raw=await req.text();if(raw.length>256)return new Response(null,{status:413});const {event}=schema.parse(JSON.parse(raw));const day=new Date().toISOString().slice(0,10);
 await prisma.analyticsDaily.upsert({where:{day_event:{day,event}},create:{day,event,count:1},update:{count:{increment:1}}});return new Response(null,{status:204});}catch{return NextResponse.json({error:"Analytics unavailable"},{status:400});}
}
