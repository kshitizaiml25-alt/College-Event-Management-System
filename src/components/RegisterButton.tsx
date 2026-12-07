"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Ticket, ArrowRight, Lock } from "lucide-react";
import type { Event } from "@/data/events";
import { getUser, canRegisterForEvents } from "@/lib/auth";
import { getEventById, syncEventsFromServer } from "@/lib/eventsStore";

interface Props {
  event: Pick<
    Event,
    "id" | "title" | "date" | "venue" | "category" | "formUrl" | "seats" | "registered" | "fee" | "allowExternalColleges"
  >;
}

export default function RegisterButton({ event: initialEvent }: Props) {
  const [event, setEvent] = useState(initialEvent);
  const [eligibility, setEligibility] = useState<{ allowed: boolean; reason?: string }>({ allowed: true });

  useEffect(() => {
    const sync = () => {
      const latest = getEventById(initialEvent.id) || initialEvent;
      setEvent(latest);
      setEligibility(canRegisterForEvents(getUser(), latest));
    };
    sync();
    syncEventsFromServer().catch(() => {});
    window.addEventListener("campushub:auth", sync);
    window.addEventListener("campushub:events", sync);
    return () => {
      window.removeEventListener("campushub:auth", sync);
      window.removeEventListener("campushub:events", sync);
    };
  }, [initialEvent]);

  const isFull = event.registered >= event.seats;

  if (isFull) {
    return (
      <button
        disabled
        className="primary-btn"
        style={{
          width: "100%",
          opacity: 0.6,
          cursor: "not-allowed",
        }}
      >
        Registration Full
      </button>
    );
  }

  if (!eligibility.allowed) {
    return (
      <div
        style={{
          padding: "12px 14px",
          borderRadius: "12px",
          background: "rgba(239, 68, 68, 0.1)",
          border: "1px solid rgba(239, 68, 68, 0.3)",
          color: "#ef4444",
          fontSize: "12.5px",
          fontWeight: 700,
          textAlign: "center",
          display: "flex",
          flexDirection: "column",
          gap: "6px",
          alignItems: "center",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <Lock size={14} /> CMRIT USN (CR) Required
        </span>
        <span style={{ fontSize: "11.5px", fontWeight: 500, color: "var(--text-secondary)" }}>
          External students can register for SPARDHA&apos;26 &amp; Cultural events.
        </span>
      </div>
    );
  }

  return (
    <Link
      href={`/events/${event.id}/register`}
      className="primary-btn"
      style={{
        width: "100%",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "8px",
        padding: "13px 18px",
        fontSize: "14px",
        fontWeight: 700,
      }}
    >
      <Ticket size={16} />
      <span>{event.fee > 0 ? `Register Now · ₹${event.fee}` : "Register Free & Get QR"}</span>
      <ArrowRight size={15} />
    </Link>
  );
}
