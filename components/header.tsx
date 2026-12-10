
"use client";

import Link from "next/link";
import Image from "next/image";

import {
  usePathname
} from "next/navigation";

import {
  Search,
  ShoppingBag,
  House,
  Compass,
  Ticket,
  UserRound,
  UserCircle2
} from "lucide-react";

import {
  useEffect,
  useState
} from "react";

import { useCart } from "./cart-store";

const links = [
  ["/discover", "DISCOVER"],
  ["/events", "EVENTS"],
  ["/shop", "SHOP"]
];

const mobileLinks = [
  { href: "/", label: "Home", icon: House, sections: ["/"] },
  { href: "/discover", label: "Discover", icon: Compass, sections: ["/discover", "/artists", "/culture", "/studio"] },
  { href: "/events", label: "Events", icon: Ticket, sections: ["/events", "/rsvp"] },
  { href: "/shop", label: "Shop", icon: ShoppingBag, sections: ["/shop", "/cart", "/checkout", "/order"] },
  { href: "/account", label: "Account", icon: UserRound, sections: ["/account", "/login", "/register", "/admin", "/wishlist", "/recover"] }
];

function matchesSection(path: string, section: string) {
  return path === section || (section !== "/" && path.startsWith(section + "/"));
}

export function Header() {
  const pathname = usePathname();

  const [mounted, setMounted] = useState(false);

  const items = useCart(
    state => state.items
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    // The bag is already updated by mutations. Refresh on entry to commerce
    // routes or after a full reload, not on every editorial navigation.
    if(!useCart.getState().ready || pathname==="/cart" || pathname==="/checkout" || pathname==="/order") void useCart.getState().load();
  }, [pathname]);

  useEffect(() => {
    const refresh=()=>{void useCart.getState().load();};
    window.addEventListener("focus",refresh);
    return ()=>window.removeEventListener("focus",refresh);
  }, []);

  const count = mounted
    ? items.reduce(
        (total, item) =>
          total + item.quantity,
        0
      )
    : 0;

  return (
    <>
      <div className="topline">
        <span>
          KARMA CURATED / INDEPENDENT CULTURE FROM MALAWI
        </span>

        <span className="topline-right">
          MUSIC · STYLE · EVENTS · PEOPLE
          {" "}
          <span className="dot">●</span>
          {" "}
          WHAT YOU DESERVE
        </span>
      </div>

      <header className="site-header">
        <div className="header-inner">
          <Link
            className="wordmark"
            href="/"
            aria-label="Karma Curated homepage"
          >
            <Image
              src="/brand/karma-logo.webp"
              alt=""
              width={480}
              height={296}
              className="header-brand-image"
              unoptimized
              priority
            />
          </Link>

          <nav
            className="desktop-nav"
            aria-label="Main navigation"
          >
            {links.map(([url, title]) => (
              <Link
                key={url}
                href={url}
                className={
                  mobileLinks.find(item => item.href === url)?.sections.some(section => matchesSection(pathname, section))
                    ? "active"
                    : ""
                }
              >
                {title}
              </Link>
            ))}
          </nav>

          <div className="header-actions">
            <Link href="/search" aria-label="Search Karma" className="icon-link"><Search size={20}/></Link>
            <Link
              href="/account"
              aria-label="Account"
              className="icon-link desktop-account-link"
            >
              <UserCircle2 size={20} />
            </Link>

            <Link
              href="/cart"
              className="bag-link"
              aria-label={`Shopping bag: ${count} items`}
            >
              <ShoppingBag size={19} />

              <span className="bag-count">
                {count}
              </span>
            </Link>

          </div>
        </div>
      </header>

      <nav className="bottom-nav" aria-label="Mobile navigation">
        {mobileLinks.map(({ href, label, icon: Icon, sections }) => {
          const active = sections.some(section => matchesSection(pathname, section));
          return (
            <Link
              key={href}
              href={href}
              prefetch={false}
              className={`bottom-nav-link${active ? " active" : ""}`}
              aria-current={active ? (pathname === href ? "page" : "location") : undefined}
            >
              <Icon size={22} strokeWidth={active ? 2.5 : 1.8} aria-hidden="true" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
