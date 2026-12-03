"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { X, CalendarDays, Search, ArrowUpRight, Sparkles, Filter } from "lucide-react";
import { coeCalendarEntries, COE_MONTHS, type CoeCategory } from "@/data/coeCalendar";

const categoryMeta: Record<CoeCategory, { bg: string; color: string; border: string }> = {
  "Fest & Cultural": { bg: "rgba(219, 39, 119, 0.12)", color: "#db2777", border: "rgba(219, 39, 119, 0.3)" },
  "Hackathon & Tech": { bg: "rgba(79, 70, 229, 0.12)", color: "#4f46e5", border: "rgba(79, 70, 229, 0.3)" },
  "Workshop & FDP": { bg: "rgba(14, 165, 233, 0.12)", color: "#0284c7", border: "rgba(14, 165, 233, 0.3)" },
  Sports: { bg: "rgba(16, 185, 129, 0.12)", color: "#059669", border: "rgba(16, 185, 129, 0.3)" },
  "Academic & Exam": { bg: "rgba(245, 158, 11, 0.14)", color: "#d97706", border: "rgba(245, 158, 11, 0.35)" },
  Holiday: { bg: "rgba(234, 179, 8, 0.16)", color: "#b45309", border: "rgba(234, 179, 8, 0.4)" },
};

const ALL_CATEGORIES: ("All" | CoeCategory)[] = [
  "All",
  "Fest & Cultural",
  "Hackathon & Tech",
  "Workshop & FDP",
  "Sports",
  "Academic & Exam",
  "Holiday",
];

export function CoeCalendarExplorer({ compact = false }: { compact?: boolean }) {
  const [selectedMonth, setSelectedMonth] = useState<string>("All");
  const [selectedCategory, setSelectedCategory] = useState<"All" | CoeCategory>("All");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    return coeCalendarEntries.filter((entry) => {
      const mOk = selectedMonth === "All" || entry.month === selectedMonth;
      const cOk = selectedCategory === "All" || entry.category === selectedCategory;
      const q = query.trim().toLowerCase();
      const qOk =
        !q ||
        entry.title.toLowerCase().includes(q) ||
        entry.organizer.toLowerCase().includes(q) ||
        entry.date.toLowerCase().includes(q);
      return mOk && cOk && qOk;
    });
  }, [selectedMonth, selectedCategory, query]);

  return (
    <div>
      {/* Search & Filters */}
      <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "20px" }}>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ position: "relative", flex: 1, minWidth: "220px" }}>
            <Search
              size={15}
              style={{
                position: "absolute",
                left: "12px",
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--text-muted)",
              }}
            />
            <input
              className="input-field"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search CoE events, clubs, depts, holidays, IAT dates..."
              style={{ paddingLeft: "36px", fontSize: "13px" }}
            />
          </div>

          <select
            className="input-field"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            style={{ width: "auto", minWidth: "165px", fontSize: "13px", cursor: "pointer" }}
            aria-label="Filter by month"
          >
            <option value="All">All Months (Jul '26 – Feb '27)</option>
            {COE_MONTHS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "12px", color: "var(--text-muted)", marginRight: "4px" }}>
            <Filter size={12} /> Category:
          </span>
          {ALL_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                style={{
                  padding: "5px 12px",
                  borderRadius: "999px",
                  fontSize: "12px",
                  fontWeight: active ? 700 : 500,
                  border: "1px solid",
                  borderColor: active ? "var(--primary)" : "var(--border)",
                  background: active ? "rgba(79, 70, 229, 0.14)" : "var(--surface)",
                  color: active ? "var(--primary)" : "var(--text-secondary)",
                  transition: "all 0.15s",
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results List */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "10px",
          maxHeight: compact ? "430px" : "none",
          overflowY: compact ? "auto" : "visible",
          paddingRight: compact ? "4px" : "0",
        }}
      >
        {filtered.length === 0 ? (
          <div
            style={{
              padding: "36px 20px",
              textAlign: "center",
              background: "var(--surface-alt)",
              borderRadius: "14px",
              border: "1px dashed var(--border)",
            }}
          >
            <p className="muted" style={{ fontSize: "14px", margin: 0 }}>
              No CoE entries match your current filter.
            </p>
          </div>
        ) : (
          filtered.map((item) => {
            const cat = categoryMeta[item.category];
            return (
              <div
                key={item.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "14px",
                  flexWrap: "wrap",
                  padding: "12px 16px",
                  borderRadius: "13px",
                  background: item.highlight ? "var(--surface-solid)" : "var(--surface)",
                  border: item.highlight ? "1px solid rgba(79, 70, 229, 0.28)" : "1px solid var(--border)",
                  boxShadow: item.highlight ? "0 4px 14px rgba(79, 70, 229, 0.08)" : "none",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "14px", flex: 1, minWidth: "240px" }}>
                  <div
                    style={{
                      minWidth: "74px",
                      padding: "7px 10px",
                      borderRadius: "10px",
                      background: "var(--surface-alt)",
                      border: "1px solid var(--border)",
                      textAlign: "center",
                    }}
                  >
                    <div className="mono" style={{ fontSize: "12px", fontWeight: 700, color: "var(--primary)" }}>
                      {item.date}
                    </div>
                    <div style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 600 }}>{item.day}</div>
                  </div>

                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "3px" }}>
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 700,
                          padding: "2px 8px",
                          borderRadius: "999px",
                          background: cat.bg,
                          color: cat.color,
                          border: `1px solid ${cat.border}`,
                        }}
                      >
                        {item.category}
                      </span>
                      <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>{item.month}</span>
                    </div>
                    <h4 style={{ margin: "0 0 2px", fontSize: "14px", fontWeight: 700, color: "var(--text-primary)" }}>
                      {item.title}
                    </h4>
                    <p style={{ margin: 0, fontSize: "12px", color: "var(--text-muted)" }}>
                      Organized by: {item.organizer}
                    </p>
                  </div>
                </div>

                {item.linkedEventId && (
                  <Link
                    href={`/events/${item.linkedEventId}/register`}
                    className="primary-btn"
                    style={{ padding: "7px 13px", fontSize: "12px", borderRadius: "9px", whiteSpace: "nowrap" }}
                  >
                    Register <ArrowUpRight size={13} />
                  </Link>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default function CoeCalendarModal({ onClose }: { onClose: () => void }) {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        background: "rgba(2, 6, 23, 0.68)",
        backdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: "860px",
          background: "var(--modal-bg)",
          border: "1px solid var(--border)",
          borderRadius: "22px",
          padding: "26px",
          boxShadow: "0 24px 70px rgba(0, 0, 0, 0.45)",
          animation: "modalIn 0.2s ease-out",
          maxHeight: "90vh",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: "12px",
            marginBottom: "18px",
            paddingBottom: "14px",
            borderBottom: "1px solid var(--border)",
          }}
        >
          <div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "12px", fontWeight: 700, color: "var(--primary)", marginBottom: "4px" }}>
              <Sparkles size={13} /> CMR INSTITUTE OF TECHNOLOGY, BENGALURU (NAAC A++)
            </div>
            <h2 style={{ margin: 0, fontSize: "21px", fontWeight: 800, color: "var(--text-primary)", display: "flex", alignItems: "center", gap: "8px" }}>
              <CalendarDays size={20} style={{ color: "var(--primary)" }} />
              Calendar of Events (CoE) — Odd Semester 2026–2027
            </h2>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Link
              href="/calendar"
              onClick={onClose}
              className="outline-btn"
              style={{ padding: "7px 12px", fontSize: "12px" }}
            >
              Full Page <ArrowUpRight size={13} />
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close CoE Calendar"
              style={{
                width: "34px",
                height: "34px",
                borderRadius: "9px",
                border: "1px solid var(--border)",
                background: "var(--surface-alt)",
                color: "var(--text-primary)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <CoeCalendarExplorer compact />
      </div>
    </div>
  );
}
