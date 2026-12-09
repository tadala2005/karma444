import {ProductActions} from "@/components/v14-actions";
import {sessionUser} from "@/lib/auth";
import {prisma} from "@/lib/db";
import {ProductDetail} from "@/components/product-detail";
import {listingCreator} from "@/lib/creator-catalog";
import {StructuredData} from "@/components/structured-data";

import {
  product,
  products
} from "@/lib/catalog";

import { notFound } from "next/navigation";
import Link from "next/link";

import {
  ArrowLeft
} from "lucide-react";

import { ProductCard } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function Page({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const item = await product(slug);

  if (!item) {
    notFound();
  }

  const [all,creator] = await Promise.all([products(1,12),listingCreator("PRODUCT",item.id)]);
  const user=await sessionUser();
  const saved=user?!!await prisma.wishlistItem.findUnique({where:{userId_productId:{userId:user.id,productId:item.id}}}):false;
  const related = all.filter(other => other.slug !== item.slug).slice(0,3);

  return (
    <main className="main-container page-pad">
      <StructuredData data={{"@type":"Product",name:item.name,description:item.description,image:item.image,offers:{"@type":"Offer",price:item.price,priceCurrency:"MWK",availability:item.stock>0?"https://schema.org/InStock":"https://schema.org/SoldOut"}}}/>
      <Link
        href="/shop"
        className="eyebrow"
      >
        <ArrowLeft size={15} />
        BACK TO THE DROP
      </Link>

      <ProductDetail item={item} creator={creator}/>
      <ProductActions id={item.id} stock={item.stock} variants={item.variants.map(v=>({id:v.id,size:v.size,color:v.color,stock:v.stock}))} saved={saved} signedIn={!!user}/>

      {related.length > 0 && (
        <section className="section-block">
          <p className="eyebrow">
            COMPLETE THE LOOK
          </p>

          <h2 className="section-title">
            MORE FROM THE DROP.
          </h2>

          <div className="product-grid">
            {related.map(other => (
              <ProductCard
                key={other.slug}
                product={other}
              />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const item=await product(slug);if(!item)return {title:"Not found"};return {title:item.name,description:item.description.slice(0,160),alternates:{canonical:`/shop/${slug}`},openGraph:{title:item.name,description:item.description.slice(0,160),images:[item.image]},twitter:{card:"summary_large_image" as const,images:[item.image]}};}
