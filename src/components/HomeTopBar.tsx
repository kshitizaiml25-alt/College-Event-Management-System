"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, ChevronRight, Sparkles, Award } from "lucide-react";
import CoeCalendarModal from "@/components/CoeCalendarModal";
import { coeCalendarEntries } from "@/data/coeCalendar";

export default function HomeTopBar() {
  const router = useRouter();
  const [calendarOpen, setCalendarOpen] = useState(false);

  const featuredCoe = coeCalendarEntries.filter((e) => e.highlight).slice(0, 3);

  useEffect(() => {
    router.prefetch("/calendar");
  }, [router]);

  return (
    <>
      <div className="home-top-bar">
        {/* TOP-LEFT CORNER: CMRIT CoE Calendar Interactive Card (whole board opens immediately on click) */}
        <div
          className="glass-card"
          onClick={() => setCalendarOpen(true)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setCalendarOpen(true);
            }
          }}
          title="Click anywhere on the CoE board to open full schedule immediately"
          style={{
            padding: "14px 18px",
            maxWidth: "490px",
            width: "100%",
            textAlign: "left",
            borderLeft: "4px solid var(--primary)",
            cursor: "pointer",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", marginBottom: "10px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span
                style={{
                  width: "30px",
                  height: "30px",
                  borderRadius: "8px",
                  background: "rgba(79, 70, 229, 0.14)",
                  color: "var(--primary)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <CalendarDays size={16} />
              </span>
              <div>
                <div style={{ fontSize: "12px", fontWeight: 800, color: "var(--text-primary)", letterSpacing: "-0.01em" }}>
                  CMRIT CoE Calendar · 2026–27
                </div>
                <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                  Odd Semester Official Academic &amp; Fest Schedule
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCalendarOpen(true)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                padding: "6px 11px",
                borderRadius: "8px",
                background: "var(--primary)",
                color: "#ffffff",
                border: "none",
                fontSize: "11px",
                fontWeight: 700,
                whiteSpace: "nowrap",
              }}
            >
              View CoE <ChevronRight size={13} />
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {featuredCoe.map((item) => (
              <div
                key={item.id}
                onClick={() => setCalendarOpen(true)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && setCalendarOpen(true)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "10px",
                  padding: "6px 10px",
                  borderRadius: "8px",
                  background: "var(--surface-alt)",
                  fontSize: "12px",
                  cursor: "pointer",
                }}
              >
                <span style={{ color: "var(--text-primary)", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  <Sparkles size={11} style={{ display: "inline", marginRight: "5px", color: "var(--primary)" }} />
                  {item.title}
                </span>
                <span className="mono" style={{ fontSize: "11px", color: "var(--primary)", fontWeight: 700, flexShrink: 0 }}>
                  {item.date}
                </span>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "9px", fontSize: "11px" }}>
            <span style={{ color: "var(--text-muted)" }}>Jul 2026 – Feb 2027 · 40+ Scheduled Activities</span>
            <Link
              href="/calendar"
              onClick={(e) => e.stopPropagation()}
              style={{ color: "var(--primary)", fontWeight: 700 }}
            >
              Full Calendar →
            </Link>
          </div>
        </div>

        {/* TOP-RIGHT CORNER: Official CMRIT Logo Badge */}
        <div
          className="glass-card"
          style={{
            padding: "12px 16px",
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            gap: "8px",
            flexShrink: 0,
            alignSelf: "flex-start",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              padding: "8px 14px",
              borderRadius: "12px",
              border: "1px solid rgba(15, 23, 42, 0.08)",
              boxShadow: "0 4px 14px rgba(15, 23, 42, 0.08)",
            }}
          >
            <img
              src="/cmrit-logo.jpg"
              alt="CMR Institute of Technology Bengaluru — Celebrating 25 Years · NAAC A++"
              style={{
                height: "68px",
                width: "auto",
                objectFit: "contain",
                display: "block",
              }}
            />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px", fontWeight: 700, color: "var(--text-secondary)" }}>
            <Award size={13} style={{ color: "#eab308" }} />
            <span>CMRIT Bengaluru · AECS Layout · NAAC A++</span>
          </div>
        </div>
      </div>

      {calendarOpen && <CoeCalendarModal onClose={() => setCalendarOpen(false)} />}
    </>
  );
}
