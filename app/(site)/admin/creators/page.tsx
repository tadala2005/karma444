import Link from "next/link";
import {redirect} from "next/navigation";
import {requireAdmin} from "@/lib/auth";
import {prisma} from "@/lib/db";
import {creatorSales,referralSales} from "@/lib/creator-report";
import {money} from "@/lib/format";
import {CreatorAdminForm} from "@/components/creator-admin-form";
export const dynamic="force-dynamic";
export const metadata={title:"Creator management",robots:{index:false,follow:false}};
export default async function Page(){
 if(!await requireAdmin())redirect("/login?next=/admin/creators");
 const [artists,products,events]=await Promise.all([
 prisma.artist.findMany({select:{id:true,name:true,slug:true,owner:{select:{email:true}}},orderBy:{name:"asc"}}),
 prisma.product.findMany({select:{id:true,slug:true,name:true,creator:{select:{name:true}},commissionBps:true},orderBy:{name:"asc"},take:200}),
 prisma.event.findMany({select:{id:true,slug:true,title:true,creator:{select:{name:true}},commissionBps:true},orderBy:{date:"desc"},take:200})]);
 const ids=artists.map(a=>a.id);
 const [sales,referrals]=await Promise.all([creatorSales(ids),referralSales(ids)]);
 return <main className="main-container page-pad admin-page"><Link href="/admin" className="plain-back">BACK TO ADMIN</Link><h1 className="page-title">CREATOR PARTNERS.</h1><p>Connect artist accounts, merchandise and events. Creator reporting is based on checkout-time attribution; historical unattributed orders are not assigned retroactively. Figures are not settlement balances.</p><p><a className="btn outline" href="/api/admin/creators/export">EXPORT CREATOR SALES CSV</a></p><CreatorAdminForm artists={artists.map(a=>({id:a.id,name:a.name}))}/><section className="account-panel"><h2>CREATOR ACCESS & SALES</h2>{artists.map(a=>{const rows=sales.filter(r=>r.creatorId===a.id);return <div className="account-row" key={a.id}><div><Link href={`/artists/${a.slug}`}><strong>{a.name}</strong></Link><small>{a.owner?.email||"No linked account"}</small></div><div><b>{money(rows.reduce((s,r)=>s+(r._sum.subtotal||0),0))}</b><small>Confirmed attributed gross</small><small>Agreed commission: {money(rows.reduce((s,r)=>s+(r._sum.commissionAmountSnapshot||0),0))}</small><small>Referred orders: {referrals.find(r=>r.referralArtistId===a.id)?._count._all||0} · {money(referrals.find(r=>r.referralArtistId===a.id)?._sum.total||0)} gross (may overlap)</small><small>Gross without terms: {money(rows.filter(r=>r.commissionBpsSnapshot===null).reduce((s,r)=>s+(r._sum.subtotal||0),0))}</small></div></div>})}</section><section className="account-panel"><h2>LISTING ASSIGNMENTS</h2><p>Most recent 200 events and first 200 products by name. Use the exact slug to link any listing.</p><div className="admin-table-wrap"><table className="admin-responsive-table" role="table"><thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">LISTING</th><th role="columnheader" scope="col">SLUG</th><th role="columnheader" scope="col">CREATOR</th><th role="columnheader" scope="col">COMMISSION</th></tr></thead><tbody role="rowgroup">{[...products.map(p=>({...p,title:p.name,type:"Product"})),...events.map(e=>({...e,type:"Event"}))].map(x=><tr role="row" key={`${x.type}:${x.id}`}><td role="cell" data-label="Listing">{x.type}: {x.title}</td><td role="cell" data-label="Slug">{x.slug}</td><td role="cell" data-label="Creator">{x.creator?.name||"—"}</td><td role="cell" data-label="Commission">{x.commissionBps===null?"Not agreed":`${x.commissionBps/100}%`}</td></tr>)}</tbody></table></div></section></main>;
}
