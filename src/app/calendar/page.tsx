"use client";

import Link from "next/link";
import { CalendarDays, ArrowLeft, Award, Building2 } from "lucide-react";
import { CoeCalendarExplorer } from "@/components/CoeCalendarModal";

export default function CalendarPage() {
  return (
    <section className="section-padding" style={{ minHeight: "calc(100vh - 72px)" }}>
      <div className="container" style={{ maxWidth: "980px" }}>
        <Link
          href="/"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            color: "var(--text-muted)",
            fontSize: "14px",
            marginBottom: "22px",
          }}
        >
          <ArrowLeft size={15} /> Back to Homepage
        </Link>

        <div
          className="glass-card"
          style={{
            padding: "28px",
            marginBottom: "28px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "20px",
          }}
        >
          <div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "12px", fontWeight: 700, color: "var(--primary)", marginBottom: "8px" }}>
              <Award size={14} /> CELEBRATING 25 YEARS · NAAC A++ ACCREDITED
            </div>
            <h1 className="section-heading" style={{ fontSize: "clamp(24px, 3.8vw, 36px)", marginBottom: "6px" }}>
              CMRIT <span className="gradient-text">Calendar of Events</span> (2026–2027)
            </h1>
            <p className="muted" style={{ fontSize: "14px", margin: 0, display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
              <Building2 size={14} style={{ color: "var(--primary)" }} />
              CMR Institute of Technology, #132 AECS Layout, Bengaluru – 560037 · Odd Semester Schedule
            </p>
          </div>

          <div
            style={{
              background: "#ffffff",
              padding: "10px 14px",
              borderRadius: "14px",
              border: "1px solid var(--border)",
              boxShadow: "0 4px 16px rgba(15, 23, 42, 0.08)",
            }}
          >
            <img
              src="/cmrit-logo.jpg"
              alt="CMRIT Logo — Accredited with A++ Grade by NAAC"
              style={{ height: "64px", width: "auto", objectFit: "contain", display: "block" }}
            />
          </div>
        </div>

        <div className="glass-card" style={{ padding: "24px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "18px" }}>
            <CalendarDays size={18} style={{ color: "var(--primary)" }} />
            <h2 style={{ margin: 0, fontSize: "17px", fontWeight: 700, color: "var(--text-primary)" }}>
              Interactive CoE Schedule (July 2026 – February 2027)
            </h2>
          </div>
          <CoeCalendarExplorer />
        </div>
      </div>
    </section>
  );
}
