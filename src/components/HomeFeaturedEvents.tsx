"use client";

import { useEffect, useState } from "react";
import EventCard from "@/components/EventCard";
import { getAllEvents, syncEventsFromServer } from "@/lib/eventsStore";
import { events as defaultEvents, type Event } from "@/data/events";

export default function HomeFeaturedEvents() {
  const [featured, setFeatured] = useState<Event[]>(defaultEvents.slice(0, 6));

  useEffect(() => {
    const sync = () => setFeatured(getAllEvents().slice(0, 6));
    sync();
    syncEventsFromServer().catch(() => {});
    window.addEventListener("campushub:events", sync);
    return () => window.removeEventListener("campushub:events", sync);
  }, []);

  return (
    <div className="event-grid">
      {featured.map((event) => (
        <EventCard key={event.id} event={event} />
      ))}
    </div>
  );
}
