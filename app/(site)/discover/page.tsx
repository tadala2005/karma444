import Link from "next/link";
import {ArrowUpRight} from "lucide-react";
import {artists,articles,events,products} from "@/lib/catalog";
import {ImageCard,EventCard,ProductCard,SectionTitle} from "@/components/ui";
export const dynamic="force-dynamic";
export const metadata={title:"Discover"};
export default async function DiscoverPage(){
 const [people,stories,shows,merch]=await Promise.all([artists(),articles(),events(),products(1,24)]);
 const wave=people.filter(a=>/trap|hip[ -]?hop|rap|new[ -]?wave/i.test(a.genre));
 const upcoming=shows.filter(e=>new Date(e.date)>new Date()).slice(0,6);
 return <main className="main-container page-pad"><p className="eyebrow">KARMA CURATED / INDEPENDENT CULTURE FROM MALAWI</p><h1 className="page-title">DISCOVER<span className="accent-dot">.</span></h1><p>Music. Streetwear. Live experiences. Find the voices shaping Malawi's new wave.</p><nav className="inline-links" aria-label="Discover categories">{[["/artists","Artists"],["/culture","Culture"],["/events","Events"],["/shop","Shop"],["/studio","Studio"]].map(([href,label])=><Link key={href} href={href} className="btn outline">{label} <ArrowUpRight size={15}/></Link>)}</nav>
 <section className="section-block"><SectionTitle label="KARMA EDITORIAL" title="THE NEW WAVE." href="/artists"/>{wave.length===0?<p>New artist profiles are coming. Explore the artist directory.</p>:<div className="news-grid">{wave.slice(0,6).map(a=><ImageCard key={a.slug} href={`/artists/${a.slug}`} title={a.name} image={a.image} label={a.genre} sub={a.city}/>)}</div>}</section>
 <section className="section-block"><SectionTitle label="LATEST STORIES" title="THE CULTURE." href="/culture"/><div className="news-grid">{stories.slice(0,6).map(a=><ImageCard key={a.slug} href={`/culture/${a.slug}`} title={a.title} image={a.image} label={a.category}/>)}</div></section>
 <section className="section-block"><SectionTitle label="KARMA LIVE" title="COMING UP." href="/events"/>{upcoming.length?<div className="event-grid">{upcoming.map(e=><EventCard key={e.slug} event={e}/>)}</div>:<p>Check back for confirmed upcoming events.</p>}</section>
 <section className="section-block"><SectionTitle label="KARMA MERCH" title="THE DROP." href="/shop"/><div className="product-grid">{merch.filter(p=>p.stock>0).slice(0,4).map(p=><ProductCard key={p.slug} product={p}/>)}</div></section></main>;
}
