"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Calendar, MapPin, Tag, Users, Ticket, ExternalLink, IndianRupee, Lock, Globe } from "lucide-react";
import { isOpenToExternalColleges, type Event } from "@/data/events";
import { getUser, canRegisterForEvents } from "@/lib/auth";
import { getEventById } from "@/lib/eventsStore";

const categoryStyles: Record<string, { bg: string; color: string; border: string }> = {
  Technical: { bg: "rgba(79, 70, 229, 0.12)", color: "#4f46e5", border: "rgba(79, 70, 229, 0.28)" },
  Cultural: { bg: "rgba(219, 39, 119, 0.12)", color: "#db2777", border: "rgba(219, 39, 119, 0.28)" },
  Workshop: { bg: "rgba(14, 165, 233, 0.12)", color: "#0284c7", border: "rgba(14, 165, 233, 0.28)" },
  Sports: { bg: "rgba(16, 185, 129, 0.12)", color: "#059669", border: "rgba(16, 185, 129, 0.28)" },
};

const defaultBadge = {
  bg: "rgba(79, 70, 229, 0.12)",
  color: "#4f46e5",
  border: "rgba(79, 70, 229, 0.28)",
};

function getSeatsClass(seats: number, registered: number): string {
  const remaining = seats - registered;
  const pct = remaining / seats;
  if (remaining <= 0) return "full";
  if (pct <= 0.12) return "low";
  if (pct <= 0.3) return "mid";
  return "ok";
}

function getSeatLabel(seats: number, registered: number): string {
  const remaining = seats - registered;
  if (remaining <= 0) return "Full";
  if (remaining <= 15) return `Only ${remaining} left`;
  return `${remaining} seats left`;
}

export default function EventCard({ event: initialEvent }: { event: Event }) {
  const [event, setEvent] = useState<Event>(initialEvent);
  const [eligible, setEligible] = useState(true);
  const openAll = isOpenToExternalColleges(event);

  useEffect(() => {
    setEvent(initialEvent);
  }, [initialEvent]);

  useEffect(() => {
    const sync = () => {
      const latest = getEventById(initialEvent.id) || initialEvent;
      setEvent(latest);
      setEligible(canRegisterForEvents(getUser(), latest).allowed);
    };
    sync();
    window.addEventListener("campushub:auth", sync);
    window.addEventListener("campushub:events", sync);
    return () => {
      window.removeEventListener("campushub:auth", sync);
      window.removeEventListener("campushub:events", sync);
    };
  }, [initialEvent]);

  const badgeConfig = categoryStyles[event.category] ?? defaultBadge;
  const seatsClass = getSeatsClass(event.seats, event.registered);
  const seatLabel = getSeatLabel(event.seats, event.registered);
  const isFull = event.registered >= event.seats;

  return (
    <div className="event-card">
      <div style={{ position: "relative", overflow: "hidden" }}>
        <img src={event.image} alt={event.title} className="event-image" />

        <span
          style={{
            position: "absolute",
            top: "12px",
            left: "12px",
            display: "inline-flex",
            alignItems: "center",
            gap: "3px",
            padding: "4px 10px",
            borderRadius: "999px",
            fontSize: "11px",
            fontWeight: 800,
            background: event.fee > 0 ? "rgba(15, 23, 42, 0.84)" : "rgba(5, 150, 105, 0.9)",
            color: "#ffffff",
            backdropFilter: "blur(8px)",
            border: "1px solid rgba(255,255,255,0.16)",
          }}
        >
          {event.fee > 0 ? (
            <>
              <IndianRupee size={11} /> {event.fee}
            </>
          ) : (
            "FREE ENTRY"
          )}
        </span>

        <span
          className={`seats-badge ${seatsClass}`}
          style={{ position: "absolute", top: "12px", right: "12px" }}
        >
          <Users size={11} /> {seatLabel}
        </span>

        {openAll && (
          <span
            style={{
              position: "absolute",
              bottom: "10px",
              left: "12px",
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
              padding: "3px 9px",
              borderRadius: "999px",
              fontSize: "10.5px",
              fontWeight: 700,
              background: "rgba(14, 165, 233, 0.92)",
              color: "#ffffff",
              backdropFilter: "blur(6px)",
            }}
          >
            <Globe size={10} /> All Colleges Welcome
          </span>
        )}
      </div>

      <div style={{ padding: "20px", display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between" }}>
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px", gap: "8px" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                padding: "3px 10px",
                borderRadius: "999px",
                fontSize: "11.5px",
                fontWeight: 700,
                background: badgeConfig.bg,
                color: badgeConfig.color,
                border: `1px solid ${badgeConfig.border}`,
              }}
            >
              <Tag size={10} /> {event.category}
            </span>
            <span className="mono" style={{ fontSize: "11px", color: "var(--text-muted)" }}>
              {event.coeRef}
            </span>
          </div>

          <h3
            style={{
              fontSize: "16.5px",
              fontWeight: 800,
              margin: "0 0 6px",
              lineHeight: 1.3,
              color: "var(--text-primary)",
            }}
          >
            {event.title}
          </h3>

          <p className="muted" style={{ fontSize: "13px", marginBottom: "14px", lineHeight: 1.5 }}>
            {event.description}
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginBottom: "16px" }}>
            <span style={{ display: "flex", alignItems: "center", gap: "7px", fontSize: "12.5px", color: "var(--text-secondary)" }}>
              <Calendar size={13} style={{ color: "var(--primary)", flexShrink: 0 }} /> {event.date}
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: "7px", fontSize: "12.5px", color: "var(--text-secondary)" }}>
              <MapPin size={13} style={{ color: "var(--primary)", flexShrink: 0 }} /> {event.venue}
            </span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "auto" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1.35fr", gap: "9px" }}>
            <Link
              href={`/events/${event.id}`}
              className="outline-btn"
              style={{ fontSize: "13px", padding: "9px 10px", justifyContent: "center" }}
            >
              Details
            </Link>

            {isFull ? (
              <button
                disabled
                className="primary-btn"
                style={{ fontSize: "13px", padding: "9px 10px", opacity: 0.55, cursor: "not-allowed" }}
              >
                Full
              </button>
            ) : !eligible ? (
              <Link
                href={`/events/${event.id}/register`}
                title="Registration restricted to CMRIT USNs containing CR"
                className="outline-btn"
                style={{
                  fontSize: "12px",
                  padding: "9px 8px",
                  justifyContent: "center",
                  gap: "5px",
                  color: "#ef4444",
                  borderColor: "rgba(239, 68, 68, 0.35)",
                }}
              >
                <Lock size={12} /> CMRIT Only
              </Link>
            ) : (
              <Link
                href={`/events/${event.id}/register`}
                className="primary-btn"
                style={{ fontSize: "13px", padding: "9px 10px", justifyContent: "center", gap: "6px" }}
              >
                <Ticket size={13} />
                {event.fee > 0 ? `Register (₹${event.fee})` : "Register Free"}
              </Link>
            )}
          </div>

          {!isFull && eligible && event.formUrl && (
            <a
              href={event.formUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "5px",
                fontSize: "11.5px",
                color: "var(--text-muted)",
                fontWeight: 600,
                padding: "4px",
              }}
            >
              Also open Official Google Form <ExternalLink size={11} />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
