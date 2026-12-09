
import Link from "next/link";
import {KarmaImage} from "@/components/karma-image";

import { products,shopOptions } from "@/lib/catalog";
import { getAppearance } from "@/lib/appearance";
import { ProductCard } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "The Drop"
};

export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  const params=await searchParams;const get=(k:string)=>typeof params[k]==='string'?(params[k] as string).trim().slice(0,80):'';const raw=Number(get('page')||1);const page=Number.isInteger(raw)?Math.min(1000,Math.max(1,raw)):1;
  const filters={q:get('q'),category:get('category'),size:get('size'),color:get('color'),inStock:get('stock')==='1',sort:get('sort')};
  const [items, visuals,options] = await Promise.all([products(page,24,filters),getAppearance(),shopOptions()]);
  const pageLink=(n:number)=>{const p=new URLSearchParams();for(const k of ['q','category','size','color','stock','sort'])if(get(k))p.set(k,get(k));p.set('page',String(n));return '/shop?'+p.toString()};

  return (
    <main>
      <section className="shop-banner">
        <div className="main-container">
          <div>
            <p className="eyebrow light">
              KARMA CURATED / THE DROP
            </p>

            <h1>
              WEAR
              <br />
              YOUR
              <br />
              <em>KARMA.</em>
            </h1>

            <p>
              Statement pieces for the
              people defining their own culture.
            </p>
          </div>

          <div className="shop-banner-art">
            <KarmaImage
              src={visuals.shopHero}
              alt="Karma Curated merchandise campaign"
            />
          </div>
        </div>
      </section>

      <section className="main-container section-block">
        <div className="subheading-row">
          <span>THE COLLECTION</span>
          <span>{items.length} PIECES</span>
        </div>

        <form action="/shop" method="get" className="catalog-filters" aria-label="Filter the collection"><label>SEARCH<input name="q" type="search" defaultValue={filters.q} maxLength={80}/></label><label>CATEGORY<select name="category" defaultValue={filters.category}><option value="">All categories</option>{options.categories.map(x=><option key={x}>{x}</option>)}</select></label><label>SIZE<select name="size" defaultValue={filters.size}><option value="">All sizes</option>{options.sizes.map(x=><option key={x}>{x}</option>)}</select></label><label>COLOUR<select name="color" defaultValue={filters.color}><option value="">All colours</option>{options.colors.map(x=><option key={x}>{x}</option>)}</select></label><label>SORT<select name="sort" defaultValue={filters.sort||'featured'}><option value="featured">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></label><label className="stock-toggle"><input name="stock" type="checkbox" value="1" defaultChecked={filters.inStock}/>In stock only</label><button className="btn dark">APPLY FILTERS</button><Link href="/shop" className="btn outline">RESET</Link></form><div className="product-grid">{items.map(p=><ProductCard product={p} key={p.id}/>)}</div>{!items.length&&<p>No products on this page match your choices.</p>}
        <nav className="v14-pagination" aria-label="Shop pages">{page>1&&<Link className="btn outline" href={pageLink(page-1)}>PREVIOUS</Link>}<span>PAGE {page}</span>{items.length===24&&<Link className="btn outline" href={pageLink(page+1)}>NEXT</Link>}</nav>
      </section>
    </main>
  );
}
