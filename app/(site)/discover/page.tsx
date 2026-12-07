import Link from "next/link";
import { ArrowUpRight, Headphones, Newspaper, Clapperboard } from "lucide-react";

export const metadata = { title: "Discover" };

const sections = [
  { href: "/artists", title: "Artists", description: "Meet the independent voices shaping Malawian music.", icon: Headphones },
  { href: "/culture", title: "Culture", description: "Read the stories behind the music, fashion and people.", icon: Newspaper },
  { href: "/studio", title: "Studio", description: "Explore creative services and work with Karma.", icon: Clapperboard }
];

export default function DiscoverPage() {
  return (
    <main className="main-container page-pad">
      <p className="eyebrow">KARMA CURATED / DISCOVER</p>
      <h1 className="page-title">DISCOVER.</h1>
      <div className="discover-links">
        {sections.map(({ href, title, description, icon: Icon }) => (
          <Link key={href} href={href} className="discover-link" prefetch={false}>
            <Icon size={25} aria-hidden="true" />
            <h2>{title}</h2>
            <p>{description}</p>
            <ArrowUpRight className="discover-arrow" size={22} aria-hidden="true" />
          </Link>
        ))}
      </div>
    </main>
  );
}
