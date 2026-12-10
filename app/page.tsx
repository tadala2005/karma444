import type {Metadata} from "next";
import Link from "next/link";
import {ArrowUpRight, Compass, ShoppingBag, Ticket} from "lucide-react";
import {KarmaImage} from "@/components/karma-image";
import {ProductCard} from "@/components/ui";
import {products} from "@/lib/catalog";
import {getAppearance} from "@/lib/appearance";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: {absolute: "Karma Curated | Streetwear, Events & Culture in Malawi"},
  description: "Shop independent Malawian streetwear, explore events and tickets, and discover emerging artists, stories and creative services with Karma Curated.",
  ...(process.env.NEXT_PUBLIC_APP_URL ? {alternates: {canonical: "/"}} : {}),
  openGraph: {
    title: "Karma Curated | Streetwear, Events & Culture in Malawi",
    description: "Shop streetwear. Find events. Discover Malawi's independent culture.",
    type: "website",
    ...(process.env.NEXT_PUBLIC_APP_URL ? {url: "/"} : {})
  }
};

const destinations = [
  {href: "/shop", title: "Shop", description: "Streetwear and exclusive merchandise.", Icon: ShoppingBag},
  {href: "/events", title: "Events", description: "Find upcoming events and tickets.", Icon: Ticket},
  {href: "/discover", title: "Discover", description: "Artists, stories and creative studio.", Icon: Compass}
];

export default async function Home() {
  const [merchandise, visuals] = await Promise.all([products(1,4,{inStock:true}), getAppearance()]);
  return (
    <main className="home-page home-hub">
      <section className="home-hub-hero" aria-labelledby="home-heading">
        <div className="home-hub-photo">
          <KarmaImage priority src={visuals.homeHero} alt="" sizes="(max-width: 800px) 100vw, 50vw" />
        </div>
        <div className="home-hub-intro">
          <p className="eyebrow light">INDEPENDENT CULTURE FROM MALAWI</p>
          <h1 id="home-heading">STREETWEAR.<br/>EVENTS.<br/>CULTURE<span>.</span></h1>
          <p className="home-hub-description">Shop the pieces. Find the events. Discover the people shaping Malawi’s culture.</p>
          <p className="home-hub-signature">WHAT YOU DESERVE.</p>
        </div>
      </section>
      <div className="main-container home-hub-body">
        <nav className="home-hub-destinations" aria-label="Explore Karma">
          {destinations.map(({href,title,description,Icon}) => (
            <Link key={href} href={href} className={`home-hub-destination${href === "/shop" ? " home-hub-primary" : ""}`}>
              <Icon className="home-hub-icon" size={25} strokeWidth={1.8} aria-hidden="true"/>
              <span className="home-hub-destination-copy"><strong>{title}</strong><span>{description}</span></span>
              <ArrowUpRight className="home-hub-arrow" size={20} aria-hidden="true"/>
            </Link>
          ))}
        </nav>
        {merchandise.length > 0 && (
          <section className="home-hub-collection" aria-labelledby="home-collection-heading">
            <div className="home-hub-section-heading">
              <div><p className="eyebrow">THE COLLECTION</p><h2 id="home-collection-heading">SHOP THE DROP<span>.</span></h2></div>
              <Link href="/shop" className="text-link">SHOP ALL <ArrowUpRight size={17} aria-hidden="true"/></Link>
            </div>
            <div className="product-grid home-hub-products" data-count={merchandise.length}>
              {merchandise.map(product => <ProductCard key={product.id} product={product}/>)}
            </div>
          </section>
        )}
        <section className="home-hub-service" aria-label="Shopping support">
          <div><strong>Need help with an order?</strong><p>Find your order or check delivery and return information.</p></div>
          <div className="home-hub-service-links">
            <Link href="/order/lookup">Track an order <ArrowUpRight size={16} aria-hidden="true"/></Link>
            <Link href="/policies">Delivery & returns <ArrowUpRight size={16} aria-hidden="true"/></Link>
          </div>
        </section>
      </div>
    </main>
  );
}
