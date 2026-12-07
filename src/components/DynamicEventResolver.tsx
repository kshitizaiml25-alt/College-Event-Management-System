"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getAllEvents, syncEventsFromServer } from "@/lib/eventsStore";
import type { Event } from "@/data/events";
import EventRegistrationForm from "@/components/EventRegistrationForm";
import RegisterButton from "@/components/RegisterButton";
import { ArrowLeft, Calendar, MapPin, Building2, IndianRupee } from "lucide-react";

export default function DynamicEventResolver({
  eventId,
  mode,
}: {
  eventId: string;
  mode: "detail" | "register";
}) {
  const [event, setEvent] = useState<Event | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let active = true;
    const localFound = getAllEvents().find((e) => e.id === eventId) || null;
    if (localFound) {
      setEvent(localFound);
      setChecked(true);
    }
    syncEventsFromServer().then((serverList) => {
      if (!active) return;
      const found = serverList.find((e) => e.id === eventId) || null;
      setEvent(found);
      setChecked(true);
    });
    return () => {
      active = false;
    };
  }, [eventId]);

  if (!checked) {
    return (
      <div style={{ padding: "80px 20px", textAlign: "center" }}>
        <p className="muted">Loading event…</p>
      </div>
    );
  }

  if (!event) {
    return (
      <div style={{ padding: "80px 20px", textAlign: "center" }}>
        <h2 style={{ color: "var(--text-primary)", marginBottom: "10px" }}>Event Not Found</h2>
        <Link href="/events" className="primary-btn">
          Browse All Events
        </Link>
      </div>
    );
  }

  if (mode === "register") {
    return <EventRegistrationForm event={event} />;
  }

  return (
    <div style={{ maxWidth: "820px", margin: "0 auto" }}>
      <Link href="/events" style={{ display: "inline-flex", alignItems: "center", gap: "8px", color: "var(--text-muted)", fontSize: "14px", marginBottom: "22px" }}>
        <ArrowLeft size={16} /> Back to Events
      </Link>
      <div className="glass-card" style={{ padding: "28px" }}>
        <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--primary)" }}>{event.category} · {event.coeRef}</span>
        <h1 style={{ fontSize: "28px", fontWeight: 800, color: "var(--text-primary)", margin: "8px 0 14px" }}>{event.title}</h1>
        <p className="muted" style={{ marginBottom: "18px" }}>{event.detailedDescription || event.description}</p>
        <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "22px", fontSize: "14px", color: "var(--text-secondary)" }}>
          <span style={{ display: "flex", alignItems: "center", gap: "8px" }}><Calendar size={15} color="var(--primary)" /> {event.date}</span>
          <span style={{ display: "flex", alignItems: "center", gap: "8px" }}><MapPin size={15} color="var(--primary)" /> {event.venue}</span>
          <span style={{ display: "flex", alignItems: "center", gap: "8px" }}><Building2 size={15} color="var(--primary)" /> {event.organizer}</span>
          <span style={{ display: "flex", alignItems: "center", gap: "8px" }}><IndianRupee size={15} color="var(--primary)" /> {event.fee > 0 ? `₹${event.fee}` : "Free Entry (₹0)"}</span>
        </div>
        <RegisterButton event={event} />
      </div>
    </div>
  );
}
