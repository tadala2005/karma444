
import { getAppearance } from "@/lib/appearance";
import { events } from "@/lib/catalog";
import { EventCard } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Events"
};

export default async function Page() {
  const [eventData, visuals] =
    await Promise.all([
      events(),
      getAppearance()
    ]);

  const upcoming=eventData.filter(e=>new Date(e.date)>new Date());
  const past=eventData.filter(e=>new Date(e.date)<=new Date()).reverse();
  return (
    <main>
      <section
        className="page-banner events-banner cover-managed"
        style={{
          backgroundImage:
            `linear-gradient(90deg, rgba(10,10,10,.86), rgba(10,10,10,.40)), url("${visuals.eventsHero}")`
        }}
      >
        <div className="main-container">
          <p className="eyebrow light">
            KARMA CURATED / EXPERIENCE
          </p>

          <h1>
            YOU HAD
            <br />
            <em>TO BE THERE.</em>
          </h1>

          <p>
            The moments make the movement.
            Find your next night out.
          </p>
        </div>
      </section>

      <section className="main-container section-block">
        <div className="subheading-row">
          <span>THE UPCOMING</span>
          <span>SHOW UP / FEEL IT</span>
        </div>

        <div className="event-grid">
          {upcoming.map(event => (
            <EventCard
              event={event}
              key={event.slug}
            />
          ))}
        </div>

        {!upcoming.length && (
          <p>
            Nothing scheduled yet.
            Check back for upcoming events.
          </p>
        )}
      </section>
      {past.length>0&&<section className="main-container section-block"><h2>PAST EVENTS.</h2><div className="event-grid">{past.map(event=><EventCard key={event.slug} event={event}/>)}</div></section>}
    </main>
  );
}
