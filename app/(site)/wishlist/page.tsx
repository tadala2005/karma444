import Link from 'next/link';
import {redirect} from 'next/navigation';
import {sessionUser} from '@/lib/auth';
import {prisma} from '@/lib/db';
import {SavedActions} from '@/components/v14-actions';
import {KarmaImage} from '@/components/karma-image';
import {money} from '@/lib/format';
export const dynamic='force-dynamic';
export const metadata={title:'Wishlist & alerts'};
export default async function Page(){
  const u=await sessionUser();if(!u)redirect('/login?next=/wishlist');
  const [saved,alerts]=await Promise.all([
    prisma.wishlistItem.findMany({where:{userId:u.id},take:100,orderBy:{createdAt:'desc'}}),
    prisma.restockAlert.findMany({where:{userId:u.id},take:100,orderBy:{createdAt:'desc'}})
  ]);
  const products=await prisma.product.findMany({where:{id:{in:[...saved,...alerts].map(x=>x.productId)},OR:[{releaseAt:null},{releaseAt:{lte:new Date()}}]},select:{id:true,name:true,slug:true,image:true,price:true,variants:{select:{id:true,size:true,color:true}}}});
  return <main className="main-container page-pad wishlist-page">
    <Link className="plain-back" href="/account">BACK TO ACCOUNT</Link>
    <p className="eyebrow">MY KARMA / SAVED PIECES</p><h1 className="page-title">YOUR WISHLIST<span className="accent-dot">.</span></h1>
    <section className="wishlist-section" aria-label="Saved products">
      {!saved.length&&<p className="discover-empty">No saved pieces yet.</p>}
      <div className="wishlist-grid">{saved.map(s=>{const p=products.find(x=>x.id===s.productId);return <article className="wishlist-card" key={s.productId}>
        {p?<><Link className="wishlist-product" href={`/shop/${p.slug}`}><KarmaImage src={p.image} alt={p.name} sizes="120px"/><div><h2>{p.name}</h2><p>{money(p.price)}</p></div></Link></>:<p>Unavailable piece</p>}
        <SavedActions id={s.productId}/>
      </article>})}</div>
    </section>
    <section className="wishlist-section"><h2>RESTOCK ALERTS.</h2>{!alerts.length&&<p className="discover-empty">No alerts yet. Save an alert on a sold-out piece to be notified.</p>}
      <div className="wishlist-grid">{alerts.map(a=>{const p=products.find(x=>x.id===a.productId),v=p?.variants.find(x=>x.id===a.variantId);return <article key={a.id} className="wishlist-card"><p><strong>{p?.name??'Unavailable piece'}</strong>{v&&` · ${v.size} / ${v.color}`}</p><p>{a.notifiedAt?'Notification queued':'Waiting for stock'}</p><SavedActions id={a.productId} variantId={a.variantId} alert/></article>})}</div>
    </section><Link className="btn dark" href="/shop">EXPLORE THE SHOP</Link>
  </main>
}
