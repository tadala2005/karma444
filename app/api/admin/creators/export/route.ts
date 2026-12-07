import {NextResponse} from "next/server";
import {requireAdmin} from "@/lib/auth";
import {allowRequest,requestIp} from "@/lib/limits";
import {prisma} from "@/lib/db";
import {creatorSales,referralSales} from "@/lib/creator-report";
import {csvRows} from "@/lib/report-csv";
export const dynamic="force-dynamic";
export async function GET(req:Request){
 const admin=await requireAdmin();if(!admin)return NextResponse.json({error:"Forbidden"},{status:403});
 if(!await allowRequest(`${admin.id}:${requestIp(req)}`,"creator-export",5,60000))return NextResponse.json({error:"Try again later"},{status:429});
 try {
  const artists=await prisma.artist.findMany({select:{id:true,name:true},orderBy:{name:"asc"}});const ids=artists.map(a=>a.id);const names=new Map(artists.map(a=>[a.id,a.name]));
  const [sales,referrals]=await Promise.all([creatorSales(ids),referralSales(ids)]);
  const rows:(string|number|null)[][]=[["Report type","Creator","Listing","Item type","Units / orders","Gross MWK","Commission basis points","Agreed commission MWK","Note"]];
  for(const s of sales)rows.push(["Item sales",names.get(s.creatorId||"")||"Unknown",s.title,s.kind,s._sum.quantity||0,s._sum.subtotal||0,s.commissionBpsSnapshot,s._sum.commissionAmountSnapshot,s.commissionBpsSnapshot===null?"Terms not agreed":"Before payment fees; not a payout"]);
  for(const r of referrals)rows.push(["Referral",names.get(r.referralArtistId||"")||"Unknown","","",r._count._all,r._sum.total||0,null,null,"May overlap with item sales; no referral payout calculated"]);
  await prisma.adminAudit.create({data:{actorId:admin.id,method:"GET",path:"/api/admin/creators/export",action:"EXPORT_CREATOR_SALES"}});
  return new Response(csvRows(rows),{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":"attachment; filename=karma-creator-sales.csv","Cache-Control":"no-store"}});
 } catch{return NextResponse.json({error:"Report unavailable"},{status:503});}
}
