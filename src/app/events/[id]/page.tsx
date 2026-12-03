import { events } from "@/data/events";
import {
  Calendar,
  MapPin,
  Tag,
  ArrowLeft,
  Building2,
  Clock,
  ExternalLink,
  IndianRupee,
  Trophy,
  Users,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import RegisterButton from "@/components/RegisterButton";
import DynamicEventResolver from "@/components/DynamicEventResolver";
import type { Metadata } from "next";

export function generateStaticParams() {
  return events.map((e) => ({ id: e.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const event = events.find((e) => e.id === id);
  if (!event) return { title: "Event Details | CampusHub CMRIT" };
  return {
    title: event.title,
    description: event.description,
    openGraph: { title: event.title, description: event.description, images: [event.image] },
  };
}

const categoryStyles: Record<string, { bg: string; color: string; border: string }> = {
  Technical: { bg: "rgba(79, 70, 229, 0.14)", color: "#4f46e5", border: "rgba(79, 70, 229, 0.3)" },
  Cultural: { bg: "rgba(219, 39, 119, 0.14)", color: "#db2777", border: "rgba(219, 39, 119, 0.3)" },
  Workshop: { bg: "rgba(14, 165, 233, 0.14)", color: "#0284c7", border: "rgba(14, 165, 233, 0.3)" },
  Sports: { bg: "rgba(16, 185, 129, 0.14)", color: "#059669", border: "rgba(16, 185, 129, 0.3)" },
};

export default async function EventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const event = events.find((e) => e.id === id);
  if (!event && id.startsWith("custom-")) {
    return (
      <section className="section-padding" style={{ minHeight: "calc(100vh - 72px)" }}>
        <div className="container">
          <DynamicEventResolver eventId={id} mode="detail" />
        </div>
      </section>
    );
  }
  if (!event) notFound();

  const badge = categoryStyles[event.category] ?? {
    bg: "rgba(79, 70, 229, 0.14)",
    color: "#4f46e5",
    border: "rgba(79, 70, 229, 0.3)",
  };
  const seatsLeft = event.seats - event.registered;
  const pct = Math.round((event.registered / event.seats) * 100);

  return (
    <section className="section-padding" style={{ minHeight: "calc(100vh - 72px)" }}>
      <div className="container" style={{ maxWidth: "940px" }}>
        <Link
          href="/events"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            color: "var(--text-muted)",
            fontSize: "14px",
            marginBottom: "24px",
          }}
        >
          <ArrowLeft size={16} /> Back to Events
        </Link>

        <img
          src={event.image}
          alt={event.title}
          style={{
            width: "100%",
            height: "360px",
            objectFit: "cover",
            borderRadius: "20px",
            marginBottom: "30px",
            display: "block",
            boxShadow: "var(--card-shadow)",
          }}
        />

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "30px", alignItems: "start" }}>
          <div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center", marginBottom: "14px" }}>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                  padding: "5px 13px",
                  borderRadius: "999px",
                  fontSize: "12px",
                  fontWeight: 700,
                  background: badge.bg,
                  color: badge.color,
                  border: `1px solid ${badge.border}`,
                }}
              >
                <Tag size={11} /> {event.category}
              </span>
              <span className="mono" style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: 600 }}>
                {event.coeRef}
              </span>
            </div>

            <h1
              style={{
                fontSize: "clamp(24px, 4vw, 36px)",
                fontWeight: 800,
                marginBottom: "16px",
                lineHeight: 1.2,
                color: "var(--text-primary)",
              }}
            >
              {event.title}
            </h1>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "24px" }}>
              <span style={{ display: "flex", alignItems: "center", gap: "9px", fontSize: "14px", color: "var(--text-secondary)" }}>
                <Calendar size={16} style={{ color: "var(--primary)", flexShrink: 0 }} />
                <strong>Date:</strong> {event.date}
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: "9px", fontSize: "14px", color: "var(--text-secondary)" }}>
                <MapPin size={16} style={{ color: "var(--primary)", flexShrink: 0 }} />
                <strong>Venue:</strong> {event.venue}
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: "9px", fontSize: "14px", color: "var(--text-secondary)" }}>
                <Building2 size={16} style={{ color: "var(--primary)", flexShrink: 0 }} />
                <strong>Organizer:</strong> {event.organizer} ({event.department})
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: "9px", fontSize: "14px", color: "var(--text-secondary)" }}>
                <Clock size={16} style={{ color: "var(--primary)", flexShrink: 0 }} />
                <strong>Deadline:</strong> {event.deadline}
              </span>
              {event.teamSize && (
                <span style={{ display: "flex", alignItems: "center", gap: "9px", fontSize: "14px", color: "var(--text-secondary)" }}>
                  <Users size={16} style={{ color: "var(--primary)", flexShrink: 0 }} />
                  <strong>Team Format:</strong> {event.teamSize}
                </span>
              )}
              {event.prizePool && (
                <span style={{ display: "flex", alignItems: "center", gap: "9px", fontSize: "14px", color: "var(--text-secondary)" }}>
                  <Trophy size={16} style={{ color: "#eab308", flexShrink: 0 }} />
                  <strong>Prizes &amp; Perks:</strong> {event.prizePool}
                </span>
              )}
            </div>

            <h2 style={{ fontSize: "18px", fontWeight: 700, marginBottom: "8px", color: "var(--text-primary)" }}>
              About This Event
            </h2>
            <p className="muted" style={{ fontSize: "15px", lineHeight: 1.75, marginBottom: "20px" }}>
              {event.detailedDescription || event.description}
            </p>

            {event.tags && event.tags.length > 0 && (
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                {event.tags.map((tag) => (
                  <span
                    key={tag}
                    style={{
                      fontSize: "12px",
                      padding: "4px 10px",
                      borderRadius: "6px",
                      background: "var(--surface-alt)",
                      border: "1px solid var(--border)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Right Action Card */}
          <div className="glass-card" style={{ padding: "26px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", paddingBottom: "14px", borderBottom: "1px solid var(--border)" }}>
              <span style={{ fontSize: "13px", color: "var(--text-muted)", fontWeight: 600 }}>Entry Fee (INR)</span>
              <span style={{ fontSize: "24px", fontWeight: 800, color: event.fee > 0 ? "var(--primary)" : "#059669", display: "inline-flex", alignItems: "center" }}>
                {event.fee > 0 ? (
                  <>
                    <IndianRupee size={20} /> {event.fee}
                  </>
                ) : (
                  "FREE (₹0)"
                )}
              </span>
            </div>

            <div style={{ marginBottom: "16px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                <span style={{ fontSize: "13px", color: "var(--text-muted)" }}>Seats Filled</span>
                <span style={{ fontSize: "13px", fontWeight: 700, color: "var(--text-primary)" }}>
                  {event.registered} / {event.seats} ({pct}%)
                </span>
              </div>
              <div style={{ height: "6px", background: "var(--border)", borderRadius: "999px", overflow: "hidden" }}>
                <div
                  style={{
                    height: "100%",
                    width: `${Math.min(pct, 100)}%`,
                    background: pct >= 90 ? "#ef4444" : pct >= 70 ? "#f59e0b" : "var(--primary)",
                    borderRadius: "999px",
                  }}
                />
              </div>
            </div>

            <p style={{ fontSize: "12px", color: seatsLeft <= 15 ? "#ef4444" : "var(--text-muted)", marginBottom: "18px", fontWeight: seatsLeft <= 15 ? 600 : 400 }}>
              {seatsLeft <= 0 ? "Event is fully booked." : `${seatsLeft} seats remaining.`}
            </p>

            <div
              style={{
                background: "var(--surface-alt)",
                border: "1px solid var(--border)",
                borderRadius: "12px",
                padding: "14px",
                marginBottom: "18px",
              }}
            >
              <div style={{ fontWeight: 700, color: "var(--text-primary)", marginBottom: "4px", fontSize: "13px" }}>
                Dual Site + Google Form Registration
              </div>
              <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "12px", lineHeight: 1.5 }}>
                Register online with your USN{event.fee > 0 ? `, pay ₹${event.fee} via UPI/Card,` : ""} and receive an instant QR Entry Pass + Registration Code.
              </p>
            </div>

            <RegisterButton event={event} />

            {event.formUrl && (
              <a
                href={event.formUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="outline-btn"
                style={{ width: "100%", marginTop: "10px", fontSize: "13px" }}
              >
                Open Official Google Form <ExternalLink size={14} />
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
