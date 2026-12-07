import {NextResponse} from "next/server";
import {z} from "zod";
import {prisma} from "@/lib/db";
import {sameOrigin} from "@/lib/origin";
import {allowRequest,requestIp} from "@/lib/limits";
import {setCreatorReferral,clearCreatorReferral} from "@/lib/creator-referral";
export async function POST(req:Request){
 if(!sameOrigin(req))return NextResponse.json({error:"Invalid origin"},{status:403});
 if(!await allowRequest(requestIp(req),"creator-referral",15,60000))return NextResponse.json({error:"Try again later"},{status:429});
 try{const {slug}=z.object({slug:z.string().regex(/^[a-z0-9-]{1,180}$/)}).parse(await req.json());const a=await prisma.artist.findUnique({where:{slug},select:{id:true}});if(!a)return NextResponse.json({error:"Not found"},{status:404});await setCreatorReferral(a.id);return NextResponse.json({ok:true});}catch{return NextResponse.json({error:"Referral unavailable"},{status:400});}
}

export async function DELETE(req:Request){if(!sameOrigin(req))return NextResponse.json({error:"Invalid origin"},{status:403});await clearCreatorReferral();return NextResponse.json({ok:true});}
