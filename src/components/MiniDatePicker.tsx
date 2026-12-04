"use client";

import { useState, useRef, useEffect } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

interface MiniDatePickerProps {
  value: string;
  onChange: (formattedDate: string) => void;
  placeholder?: string;
  label?: string;
}

function parseInitialMonthYear(val: string): { month: number; year: number; selectedDay: number | null } {
  const parsed = new Date(val);
  if (!isNaN(parsed.getTime())) {
    return { month: parsed.getMonth(), year: parsed.getFullYear(), selectedDay: parsed.getDate() };
  }
  return { month: 9, year: 2026, selectedDay: null }; // Default Oct 2026 (Odd Sem)
}

export default function MiniDatePicker({ value, onChange, placeholder = "Select date...", label }: MiniDatePickerProps) {
  const [open, setOpen] = useState(false);
  const init = parseInitialMonthYear(value);
  const [viewMonth, setViewMonth] = useState(init.month);
  const [viewYear, setViewYear] = useState(init.year);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    const p = parseInitialMonthYear(value);
    if (p.selectedDay !== null) {
      setViewMonth(p.month);
      setViewYear(p.year);
    }
  }, [value]);

  const firstDayIndex = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  function prevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function selectDay(day: number) {
    const padded = day < 10 ? `0${day}` : `${day}`;
    onChange(`${MONTHS[viewMonth]} ${padded}, ${viewYear}`);
    setOpen(false);
  }

  const currentSelection = parseInitialMonthYear(value);

  return (
    <div ref={containerRef} style={{ position: "relative" }}>
      {label && (
        <label style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "5px", display: "block" }}>
          {label}
        </label>
      )}
      <div style={{ position: "relative" }}>
        <input
          type="text"
          className="input-field"
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          style={{ paddingRight: "38px" }}
        />
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-label="Open mini calendar"
          style={{
            position: "absolute",
            right: "8px",
            top: "50%",
            transform: "translateY(-50%)",
            background: "rgba(79, 70, 229, 0.12)",
            border: "none",
            borderRadius: "7px",
            color: "var(--primary)",
            width: "28px",
            height: "28px",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <CalendarIcon size={14} />
        </button>
      </div>

      {open && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 6px)",
            left: 0,
            zIndex: 120,
            width: "268px",
            background: "var(--modal-bg)",
            border: "1px solid var(--border-subtle)",
            borderRadius: "14px",
            padding: "12px",
            boxShadow: "0 16px 40px rgba(0, 0, 0, 0.25)",
            animation: "modalIn 0.15s ease-out",
          }}
        >
          {/* Header Month/Year Nav */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
            <button type="button" onClick={prevMonth} style={navBtnStyle} aria-label="Previous month">
              <ChevronLeft size={14} />
            </button>
            <span style={{ fontSize: "13px", fontWeight: 800, color: "var(--text-primary)" }}>
              {MONTHS[viewMonth]} {viewYear}
            </span>
            <button type="button" onClick={nextMonth} style={navBtnStyle} aria-label="Next month">
              <ChevronRight size={14} />
            </button>
          </div>

          {/* Weekdays */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "2px", marginBottom: "4px", textAlign: "center" }}>
            {WEEKDAYS.map((w) => (
              <span key={w} style={{ fontSize: "10.5px", fontWeight: 700, color: "var(--text-muted)", padding: "3px 0" }}>
                {w}
              </span>
            ))}
          </div>

          {/* Days Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "3px" }}>
            {Array.from({ length: firstDayIndex }).map((_, i) => (
              <span key={`empty-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const isSelected =
                currentSelection.selectedDay === day &&
                currentSelection.month === viewMonth &&
                currentSelection.year === viewYear;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => selectDay(day)}
                  style={{
                    height: "30px",
                    borderRadius: "7px",
                    border: "none",
                    fontSize: "12px",
                    fontWeight: isSelected ? 800 : 600,
                    background: isSelected ? "var(--primary)" : "transparent",
                    color: isSelected ? "#ffffff" : "var(--text-primary)",
                    transition: "background 0.15s",
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) e.currentTarget.style.background = "var(--surface-alt)";
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) e.currentTarget.style.background = "transparent";
                  }}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

const navBtnStyle: React.CSSProperties = {
  width: "26px",
  height: "26px",
  borderRadius: "7px",
  border: "1px solid var(--border)",
  background: "var(--surface-alt)",
  color: "var(--text-primary)",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
};
