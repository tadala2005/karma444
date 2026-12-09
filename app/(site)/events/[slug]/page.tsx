import {ShareWhatsApp} from "@/components/share-whatsapp";
import {listingCreator} from "@/lib/creator-catalog";
import {StructuredData} from "@/components/structured-data";
import {KarmaImage} from "@/components/karma-image";
import {event} from "@/lib/catalog";
import {externalEventUrl} from "@/lib/event-listing";
import {notFound} from "next/navigation";
import {CalendarDays,MapPin,Clock3,ArrowLeft,Users} from "lucide-react";
import Link from "next/link";
import {money,dateLabel,timeLabel} from "@/lib/format";
import {RsvpForm} from "@/components/rsvp-form";
import {AddToCart} from "@/components/cart-buttons";
export const dynamic="force-dynamic";
export default async function Page({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;const e=await event(slug);if(!e)notFound();const creator=await listingCreator("TICKET",e.id);const karma=e.ticketingMode==="KARMA";const ended=new Date(e.date)<=new Date();const external=externalEventUrl(e.externalTicketUrl);
 return <main><StructuredData data={{"@type":"Event",name:e.title,description:e.summary,image:e.image,startDate:new Date(e.date).toISOString(),location:{"@type":"Place",name:e.venue,address:{"@type":"PostalAddress",addressLocality:e.city,addressCountry:"MW"}},...(karma&&!ended?{offers:{"@type":"Offer",price:e.price,priceCurrency:"MWK",availability:e.remaining>0?"https://schema.org/InStock":"https://schema.org/SoldOut"}}:{})}}/>
 <section className="event-hero"><KarmaImage priority src={e.image} alt={e.title}/><div className="event-hero-shade"><div className="main-container"><Link href="/events" className="eyebrow light"><ArrowLeft size={15}/> ALL EVENTS</Link><p className="eyebrow light">KARMA CURATED / LIVE</p><h1>{e.title}</h1></div></div></section>
 <section className="main-container event-page-grid"><div className="event-description"><p className="eyebrow">ABOUT THE EVENT</p><h2>BE PART OF<br/>THE MOMENT.</h2><p>{e.summary}</p>{e.organiser&&<p>Organiser: {e.organiser}</p>}{creator&&<p><Link href={`/artists/${creator.slug}`} className="creator-link">FEATURING {creator.name.toUpperCase()} ↗</Link></p>}<div className="inline-links"><ShareWhatsApp path={`/events/${e.slug}`} title={e.title}/><a className="btn outline" href={`/api/events/${e.slug}/calendar`}>ADD TO CALENDAR</a><a className="btn outline" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.venue+", "+e.city+", Malawi")}`} target="_blank" rel="noopener noreferrer">VENUE MAP</a></div><div className="event-facts"><div><CalendarDays size={21}/><span>{dateLabel(e.date)}</span></div><div><Clock3 size={21}/><span>{timeLabel(e.date)} CAT</span></div><div><MapPin size={21}/><span>{e.venue}, {e.city}</span></div>{karma&&<div><Users size={21}/><span>{e.remaining} spots remaining</span></div>}</div></div>
 <aside className="event-book"><p className="eyebrow">YOUR ACCESS</p>{ended?<div className="error-msg">This event has ended.</div>:karma?<><h2>{e.price===0?"FREE ENTRY":money(e.price)}</h2><p>{e.price===0?"Registration required.":"Secure tickets with PayChangu."}</p>{e.remaining===0?<div className="error-msg">Sold out</div>:e.price===0?<RsvpForm eventId={e.id}/>:<AddToCart item={{id:e.id,slug:e.slug,title:e.title,image:e.image,price:e.price,remaining:e.remaining}} kind="TICKET"/>}</>:e.ticketingMode==="EXTERNAL"&&external?<><h2>OFFICIAL TICKETS.</h2><p>Tickets and refunds are managed by the organiser, not Karma.</p><a className="btn orange fill" href={external} target="_blank" rel="noopener noreferrer">OFFICIAL TICKET LINK ↗</a></>:<><h2>EVENT INFORMATION.</h2><p>Editorial listing only. Confirm admission and ticket availability with the organiser.</p></>}{!process.env.DATABASE_URL&&<p className="subtle">Sample event.</p>}</aside></section></main>;
}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const item=await event(slug);if(!item)return {title:"Not found"};return {title:item.title,description:item.summary.slice(0,160),alternates:{canonical:`/events/${slug}`},openGraph:{title:item.title,description:item.summary.slice(0,160),images:[item.image]},twitter:{card:"summary_large_image" as const,images:[item.image]}};}
