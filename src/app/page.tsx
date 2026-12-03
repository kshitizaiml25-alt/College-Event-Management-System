import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  QrCode,
  IndianRupee,
  ShieldCheck,
  GraduationCap,
  HandHelping,
  Sparkles,
  Award,
  Layers,
} from "lucide-react";
import EventCard from "@/components/EventCard";
import HomeTopBar from "@/components/HomeTopBar";
import { events } from "@/data/events";

const stats = [
  { label: "Years of CMRIT", value: "25+" },
  { label: "NAAC Accreditation", value: "A++" },
  { label: "Odd Sem CoE Events", value: "40+" },
  { label: "Active Student Clubs", value: "18+" },
];

const roleHighlights = [
  {
    icon: <GraduationCap size={26} />,
    role: "For Students",
    title: "USN Registration, ₹ UPI Pay & QR Passes",
    desc: "Register with your USN and department, complete Rupee fee checkout, sync with Google Forms, and get an instant QR entry pass.",
  },
  {
    icon: <HandHelping size={26} />,
    role: "For Volunteers",
    title: "Instant Gate QR & Code Verification",
    desc: "Verify student Registration Codes or USNs at auditorium entrances, track attendance check-ins live, and manage fest shifts.",
  },
  {
    icon: <ShieldCheck size={26} />,
    role: "For Faculty & Admins",
    title: "Live Console, Event Studio & Revenue",
    desc: "Publish new department or club events, audit ₹ fee collections, filter participants by USN/branch, and export attendance sheets.",
  },
];

const clubs = [
  "IEEE CMRIT SB & ComSoc",
  "CodeChef CMRIT Chapter",
  "GeeksforGeeks Club",
  "I&E Cell & IIC",
  "CoE-XAI & CoE-NLP",
  "Makerspace & Robotics",
  "Student Cultural Committee",
  "NSS & Youth Red Cross (YRC)",
];

export default function HomePage() {
  const featured = events.slice(0, 6);

  return (
    <>
      {/* ── Hero + Institutional Top Corners (Top-Left CoE Calendar & Top-Right CMRIT Logo) ── */}
      <section style={{ padding: "28px 0 68px" }}>
        <div className="container">
          <HomeTopBar />

          <div style={{ textAlign: "center", maxWidth: "820px", margin: "0 auto" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                marginBottom: "18px",
                padding: "6px 16px",
                borderRadius: "999px",
                background: "var(--hero-tag-bg)",
                border: "1px solid var(--hero-tag-border)",
                fontSize: "12.5px",
                color: "var(--hero-tag-text)",
                fontWeight: 700,
              }}
            >
              <Award size={14} /> Official Event Portal · CMR Institute of Technology, Bengaluru
            </span>

            <h1
              className="section-heading"
              style={{
                fontSize: "clamp(34px, 5.5vw, 60px)",
                lineHeight: 1.12,
                marginBottom: "18px",
              }}
            >
              One Unified Campus Portal for{" "}
              <span className="gradient-text">CMRIT Fests &amp; CoE Events</span>
            </h1>

            <p
              className="muted"
              style={{
                maxWidth: "640px",
                margin: "0 auto 30px",
                fontSize: "clamp(15px, 1.9vw, 17.5px)",
              }}
            >
              Explore the 2026–2027 Calendar of Events, register with your USN across CampusHub &amp; Google Forms,
              pay fees seamlessly in ₹, and receive verified QR Entry Passes.
            </p>

            <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap", marginBottom: "26px" }}>
              <Link href="/events" className="primary-btn">
                Explore All Events <ArrowRight size={17} />
              </Link>
              <Link href="/calendar" className="outline-btn">
                <CalendarDays size={16} /> CoE Calendar 2026–27
              </Link>
              <Link href="/login" className="outline-btn">
                Student / Volunteer / Admin Login
              </Link>
            </div>

            {/* Quick Capabilities Pill Strip */}
            <div style={{ display: "flex", justifyContent: "center", gap: "18px", flexWrap: "wrap", fontSize: "12.5px", color: "var(--text-muted)", fontWeight: 600 }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                <QrCode size={14} style={{ color: "var(--primary)" }} /> Instant Scannable QR Tickets
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                <IndianRupee size={14} style={{ color: "var(--primary)" }} /> UPI &amp; INR Fee Checkout
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                <Layers size={14} style={{ color: "var(--primary)" }} /> Dual Site + Google Form Sync
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats Strip ── */}
      <section
        style={{
          background: "var(--surface)",
          backdropFilter: "blur(14px)",
          borderTop: "1px solid var(--border)",
          borderBottom: "1px solid var(--border)",
        }}
      >
        <div
          className="container"
          style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}
        >
          {stats.map((s, i) => (
            <div
              key={i}
              style={{
                padding: "28px 18px",
                textAlign: "center",
                borderRight: i < stats.length - 1 ? "1px solid var(--border)" : "none",
              }}
            >
              <div
                className="gradient-text"
                style={{
                  fontSize: "clamp(26px, 3.8vw, 36px)",
                  fontWeight: 800,
                }}
              >
                {s.value}
              </div>
              <div style={{ color: "var(--text-muted)", fontSize: "13px", fontWeight: 600, marginTop: "4px" }}>
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Featured CMRIT Events ── */}
      <section className="section-padding">
        <div className="container">
          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
              marginBottom: "34px",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <div>
              <p style={{ color: "var(--primary)", fontWeight: 700, fontSize: "13px", marginBottom: "6px" }}>
                ODD SEMESTER 2026–2027 LINEUP
              </p>
              <h2 className="section-heading" style={{ margin: 0 }}>
                Upcoming <span className="gradient-text">CMRIT Events</span>
              </h2>
            </div>
            <Link
              href="/events"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                color: "var(--primary)",
                fontWeight: 700,
                fontSize: "14px",
              }}
            >
              View all events <ArrowRight size={16} />
            </Link>
          </div>

          <div className="event-grid">
            {featured.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </div>
      </section>

      {/* ── Role-Based College Ecosystem ── */}
      <section
        className="section-padding"
        style={{
          background: "var(--surface-alt)",
          borderTop: "1px solid var(--border)",
          borderBottom: "1px solid var(--border)",
        }}
      >
        <div className="container" style={{ textAlign: "center" }}>
          <p style={{ color: "var(--primary)", fontWeight: 700, fontSize: "13px", marginBottom: "8px" }}>
            <Sparkles size={13} style={{ display: "inline", marginRight: "5px" }} />
            BUILT FOR EVERY CAMPUS STAKEHOLDER
          </p>
          <h2 className="section-heading" style={{ marginBottom: "42px" }}>
            Dedicated Portals for <span className="gradient-text">Students, Volunteers &amp; Admins</span>
          </h2>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "24px" }}>
            {roleHighlights.map((item, i) => (
              <div key={i} className="glass-card" style={{ padding: "32px 26px", textAlign: "left" }}>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "52px",
                    height: "52px",
                    borderRadius: "13px",
                    background: "rgba(79, 70, 229, 0.12)",
                    color: "var(--primary)",
                    marginBottom: "16px",
                  }}
                >
                  {item.icon}
                </div>
                <div style={{ fontSize: "11px", fontWeight: 800, color: "var(--primary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "6px" }}>
                  {item.role}
                </div>
                <h3 style={{ fontSize: "18px", fontWeight: 800, marginBottom: "10px", color: "var(--text-primary)" }}>
                  {item.title}
                </h3>
                <p className="muted" style={{ fontSize: "13.5px", margin: 0 }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Active CMRIT Clubs & Centers of Excellence ── */}
      <section style={{ padding: "54px 0 18px" }}>
        <div className="container" style={{ textAlign: "center" }}>
          <p style={{ fontSize: "12.5px", fontWeight: 700, color: "var(--text-muted)", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: "18px" }}>
            Participating CMRIT Clubs, Societies &amp; Centers of Excellence
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", justifyContent: "center" }}>
            {clubs.map((c) => (
              <span
                key={c}
                style={{
                  padding: "8px 14px",
                  borderRadius: "999px",
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  fontSize: "12.5px",
                  fontWeight: 600,
                  color: "var(--text-secondary)",
                }}
              >
                {c}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section className="section-padding">
        <div className="container">
          <div
            style={{
              borderRadius: "24px",
              background: "linear-gradient(135deg, #4f46e5 0%, #6366f1 45%, #0284c7 100%)",
              padding: "56px 32px",
              textAlign: "center",
              boxShadow: "0 20px 60px rgba(79, 70, 229, 0.3)",
            }}
          >
            <h2
              style={{
                fontSize: "clamp(24px, 4vw, 40px)",
                fontWeight: 800,
                color: "white",
                marginBottom: "12px",
              }}
            >
              Ready to Participate in CMRIT 2026–27?
            </h2>
            <p
              style={{
                color: "rgba(255, 255, 255, 0.9)",
                maxWidth: "540px",
                margin: "0 auto 28px",
                fontSize: "16px",
              }}
            >
              Sign up with your CMRIT USN or Staff ID, explore events, complete registration in seconds, and get your verified QR pass.
            </p>
            <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
              <Link
                href="/signup"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  background: "white",
                  color: "#4338ca",
                  padding: "13px 26px",
                  borderRadius: "12px",
                  fontWeight: 800,
                  fontSize: "14.5px",
                  boxShadow: "0 6px 20px rgba(0, 0, 0, 0.16)",
                }}
              >
                Create Portal Account <ArrowRight size={16} />
              </Link>
              <Link
                href="/events"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  background: "rgba(255,255,255,0.14)",
                  color: "white",
                  padding: "13px 24px",
                  borderRadius: "12px",
                  fontWeight: 700,
                  fontSize: "14.5px",
                  border: "1px solid rgba(255,255,255,0.28)",
                }}
              >
                Browse Events
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
