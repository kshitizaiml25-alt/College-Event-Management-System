import Link from "next/link";
import { CalendarDays, Instagram, Linkedin, Github, Mail } from "lucide-react";

const quickLinks = [
  { label: "Home", href: "/" },
  { label: "Events", href: "/events" },
  { label: "CoE Calendar 2026–27", href: "/calendar" },
  { label: "About Us", href: "/about" },
  { label: "Contact Us", href: "/contact" },
  { label: "FAQ", href: "/faq" },
];

const legalLinks = [
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms & Conditions", href: "/terms" },
  { label: "Student / Volunteer / Admin Login", href: "/login" },
];

export default function Footer() {
  return (
    <footer
      style={{
        position: "relative",
        zIndex: 1,
        borderTop: "1px solid var(--border)",
        background: "var(--surface)",
        backdropFilter: "blur(14px)",
        transition: "background 0.25s, border-color 0.25s",
      }}
    >
      <div
        className="container"
        style={{
          display: "grid",
          gap: "36px",
          padding: "52px 0 42px",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
        }}
      >
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "18px",
              fontWeight: 800,
              color: "var(--text-primary)",
              marginBottom: "12px",
            }}
          >
            <CalendarDays style={{ color: "var(--primary)" }} size={22} />
            CampusHub × CMRIT
          </div>
          <p className="muted" style={{ maxWidth: "280px", fontSize: "13.5px", marginBottom: "14px" }}>
            Official College Event Portal for CMR Institute of Technology, #132 AECS Layout, Bengaluru – 560037 (NAAC A++).
          </p>
          <a
            href="mailto:events@cmrit.ac.in"
            className="footer-link"
            style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "13px" }}
          >
            <Mail size={13} /> events@cmrit.ac.in
          </a>
        </div>

        <div>
          <h3
            style={{
              marginBottom: "14px",
              fontWeight: 700,
              fontSize: "13px",
              color: "var(--text-primary)",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
            }}
          >
            Quick Links
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "9px" }}>
            {quickLinks.map(({ label, href }) => (
              <Link key={href} href={href} className="footer-link">
                {label}
              </Link>
            ))}
          </div>
        </div>

        <div>
          <h3
            style={{
              marginBottom: "14px",
              fontWeight: 700,
              fontSize: "13px",
              color: "var(--text-primary)",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
            }}
          >
            Portals &amp; Policies
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "9px" }}>
            {legalLinks.map(({ label, href }) => (
              <Link key={href} href={href} className="footer-link">
                {label}
              </Link>
            ))}
          </div>
        </div>

        <div>
          <h3
            style={{
              marginBottom: "14px",
              fontWeight: 700,
              fontSize: "13px",
              color: "var(--text-primary)",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
            }}
          >
            Connect
          </h3>
          <div style={{ display: "flex", gap: "14px", marginBottom: "14px" }}>
            <Instagram size={20} className="footer-icon" />
            <Linkedin size={20} className="footer-icon" />
            <Github size={20} className="footer-icon" />
          </div>
          <p className="muted" style={{ fontSize: "13px" }}>Celebrating 25 Years of Academic &amp; Cultural Excellence.</p>
        </div>
      </div>

      <div
        style={{
          borderTop: "1px solid var(--border)",
          padding: "16px 0",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "16px",
          flexWrap: "wrap",
        }}
      >
        <span style={{ fontSize: "13px", color: "var(--text-muted)" }}>
          © {new Date().getFullYear()} CampusHub × CMR Institute of Technology, Bengaluru.
        </span>
        <span style={{ color: "var(--border)" }}>·</span>
        <Link href="/privacy" className="footer-link" style={{ fontSize: "13px" }}>
          Privacy
        </Link>
        <span style={{ color: "var(--border)" }}>·</span>
        <Link href="/terms" className="footer-link" style={{ fontSize: "13px" }}>
          Terms
        </Link>
      </div>
    </footer>
  );
}
