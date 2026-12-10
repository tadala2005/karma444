import Link from "next/link";
import {ArrowUpRight} from "lucide-react";
import {artists,articles} from "@/lib/catalog";
import {getAppearance} from "@/lib/appearance";
import {KarmaImage} from "@/components/karma-image";
import {ImageCard,SectionTitle} from "@/components/ui";

export const dynamic="force-dynamic";
export const metadata={title:"Discover"};

export default async function DiscoverPage(){
  const [people,stories,visuals]=await Promise.all([artists(),articles(),getAppearance()]);
  return <main className="main-container page-pad discover-page">
    <header className="discover-intro">
      <p className="eyebrow">KARMA CURATED / THE NEW WAVE</p>
      <h1 className="page-title">DISCOVER<span className="accent-dot">.</span></h1>
      <p>Meet the voices, read the stories and create what comes next.</p>
      <nav className="discover-index" aria-label="Discover sections">
        {[["#discover-artists","Artists"],["#discover-stories","Stories"],["#discover-studio","Studio"]].map(([href,label])=><a key={href} href={href}>{label}<ArrowUpRight size={15} aria-hidden="true"/></a>)}
      </nav>
    </header>
    <section className="discover-section" id="discover-artists">
      <SectionTitle label="01 / THE ROSTER" title="THE NEW WAVE." href="/artists" action="ALL ARTISTS"/>
      {people.length===0?<p className="discover-empty">New artist profiles are coming. <Link href="/artists">Explore artists</Link>.</p>:<div className="discover-card-grid" data-count={Math.min(people.length,6)}>{people.slice(0,6).map(a=><ImageCard key={a.slug} href={`/artists/${a.slug}`} title={a.name} image={a.image} label={a.genre} sub={a.city}/>)}</div>}
    </section>
    <section className="discover-section" id="discover-stories">
      <SectionTitle label="02 / THE EDIT" title="THE STORIES." href="/culture" action="ALL STORIES"/>
      {stories.length===0?<p className="discover-empty">New stories are coming. <Link href="/culture">Explore the edit</Link>.</p>:<div className="discover-card-grid" data-count={Math.min(stories.length,6)}>{stories.slice(0,6).map(a=><ImageCard key={a.slug} href={`/culture/${a.slug}`} title={a.title} image={a.image} label={a.category}/>)}</div>}
    </section>
    <section className="discover-section" id="discover-studio">
      <SectionTitle label="03 / CREATIVE STUDIO" title="MAKE IT MATTER."/>
      <div className="discover-studio-card">
        <KarmaImage src={visuals.studioHero} alt="Karma Curated creative studio"/>
        <div className="discover-studio-copy">
          <p className="eyebrow light">KARMA CURATED STUDIO</p>
          <h3>IDEAS THAT MOVE CULTURE.</h3>
          <p>Artist campaigns, creative direction and brand collaborations.</p>
          <Link href="/studio" className="btn orange">EXPLORE STUDIO <ArrowUpRight size={17}/></Link>
        </div>
      </div>
    </section>
  </main>;
}
