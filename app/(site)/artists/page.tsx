import {ArtistDirectory} from "@/components/artist-directory";

import {KarmaImage} from "@/components/karma-image";

import { getAppearance } from "@/lib/appearance";
import { artists } from "@/lib/catalog";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Artists"
};

export default async function Page() {
  const [data, visuals] = await Promise.all([
    artists(),
    getAppearance()
  ]);

  return (
    <main>
      <section
        className="page-banner dark-banner cover-managed"
        style={{
          backgroundImage:
            `linear-gradient(90deg, rgba(10,10,10,.86), rgba(10,10,10,.40)), url("${visuals.artistsHero}")`
        }}
      >
        <div className="main-container">
          <p className="eyebrow light">
            KARMA CURATED / THE ROSTER
          </p>

          <h1>
            THE PEOPLE
            <br />
            <em>BEHIND THE SOUND.</em>
          </h1>

          <p>
            Independent voices.
            Unfiltered expression.
            Discover the artists moving
            culture forward.
          </p>
        </div>
      </section>

      <section className="main-container section-block">
        <ArtistDirectory artists={data.map(({id,slug,name,genre,city,bio,image,featured})=>({id,slug,name,genre,city,bio,image,featured}))}/>
      </section>
    </main>
  );
}
