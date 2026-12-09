
import {colorSwatch,type ShopVariant} from "@/lib/variant-choice";
import {KarmaImage} from "@/components/karma-image";

import Link from "next/link";

import {
  ArrowUpRight
} from "lucide-react";

import {
  dateLabel,
  money,
  timeLabel
} from "@/lib/format";

export function SectionTitle({
  label,
  title,
  href,
  action = "VIEW ALL"
}: {
  label: string;
  title: string;
  href?: string;
  action?: string;
}) {
  return (
    <div className="section-heading">
      <div>
        <p className="eyebrow">
          {label}
        </p>

        <h2>{title}</h2>
      </div>

      {href && (
        <Link
          className="text-link"
          href={href}
        >
          {action}
          <ArrowUpRight size={17} />
        </Link>
      )}
    </div>
  );
}

export function ImageCard({
  image,
  title,
  label,
  href,
  sub
}: {
  image: string;
  title: string;
  label: string;
  href: string;
  sub?: string;
}) {
  return (
    <Link
      href={href}
      className="editorial-card"
    >
      <div className="card-image">
        <KarmaImage
          src={image}
          alt={title}
        />

        <span className="card-arrow">
          <ArrowUpRight size={21} />
        </span>
      </div>

      <div className="card-meta">
        <span>{label}</span>
        {sub && <span>{sub}</span>}
      </div>

      <h3>{title}</h3>
    </Link>
  );
}

export function ProductCard({
  product
}: {
  product: {
    id: string;
    slug: string;
    name: string;
    image: string;
    price: number;
    stock: number;
    category: string;
    variants?: ShopVariant[];
  };
}) {
  const hasStock=product.stock>0&&(!product.variants?.length||product.variants.some(v=>v.stock>0))&&!(product.variants?.length===0&&/skull|headwear/i.test(product.name+" "+product.category));
  return (
    <Link
      href={`/shop/${product.slug}`}
      className="product-card"
    >
      <div className="product-image">
        <KarmaImage
          src={product.image}
          alt={product.name}
        />

        <span className="product-tag">
          {hasStock
            ? "KARMA CURATED"
            : "SOLD OUT"}
        </span>
      </div>

      <div className="product-bottom">
        <span className="eyebrow">
          {product.category}
        </span>

        <h3>{product.name}</h3>

        <span>{money(product.price)}</span>
        {!!product.variants?.length&&<div className="card-variant-preview"><div className="card-swatches">{[...new Set(product.variants.map(v=>v.color))].slice(0,6).map(color=><span key={color} title={color} aria-label={color} style={{background:colorSwatch(color,product.variants?.find(v=>v.color===color&&v.swatch)?.swatch)}}/>)}</div><small>{[...new Set(product.variants.map(v=>v.color))].length} colours · {[...new Set(product.variants.map(v=>v.size))].length} sizes</small></div>}
      </div>
    </Link>
  );
}

export function EventCard({
  event
}: {
  event: {
    slug: string;
    title: string;
    image: string;
    date: Date | string;
    city: string;
    venue: string;
    price: number;
    ticketingMode?:string;
  };
}) {
  return (
    <Link
      href={`/events/${event.slug}`}
      className="event-card"
    >
      <div className="event-photo">
        <KarmaImage
          src={event.image}
          alt={event.title}
        />
      </div>

      <div className="event-details">
        <div className="event-day">
          <b>
            {dateLabel(event.date).slice(0, 2)}
          </b>

          <span>
            {dateLabel(event.date)
              .slice(3, 6)
              .toUpperCase()}
          </span>
        </div>

        <div className="event-text">
          <p className="eyebrow">
            {event.city}
            {" / "}
            {dateLabel(event.date)} · {timeLabel(event.date)} CAT
          </p>

          <h3>{event.title}</h3>
          <small>{event.venue}</small>

          <strong>
            {event.ticketingMode==="EDITORIAL"?"EVENT INFO":event.ticketingMode==="EXTERNAL"?"OFFICIAL TICKETS":event.price===0?"FREE RSVP":money(event.price)}
          </strong>
        </div>

        <ArrowUpRight size={22} />
      </div>
    </Link>
  );
}
