"use client";

import { useState, useEffect } from "react";
import EventCard from "@/components/EventCard";
import MiniDatePicker from "@/components/MiniDatePicker";
import { getAllEvents, syncEventsFromServer } from "@/lib/eventsStore";
import { events as defaultEvents, type Event } from "@/data/events";
import { Search, CalendarDays } from "lucide-react";

const categories = ["All", "Technical", "Cultural", "Workshop", "Sports"];

export default function EventsPage() {
  const [search, setSearch] = useState("");
  const [active, setActive] = useState("All");
  const [priceFilter, setPriceFilter] = useState<"All" | "Free" | "Paid">("All");
  const [dateFilter, setDateFilter] = useState("");
  const [allEvents, setAllEvents] = useState<Event[]>(defaultEvents);

  useEffect(() => {
    setAllEvents(getAllEvents());
    syncEventsFromServer().then((list) => setAllEvents(list));
    const sync = () => setAllEvents(getAllEvents());
    window.addEventListener("campushub:events", sync);
    return () => window.removeEventListener("campushub:events", sync);
  }, []);

  const filtered = allEvents.filter((e) => {
    const matchCat = active === "All" || e.category === active;
    const matchPrice =
      priceFilter === "All" ||
      (priceFilter === "Free" && e.fee === 0) ||
      (priceFilter === "Paid" && e.fee > 0);
    const matchDate = !dateFilter.trim() || e.date.toLowerCase().includes(dateFilter.trim().toLowerCase());
    const q = search.toLowerCase();
    const matchSearch =
      e.title.toLowerCase().includes(q) ||
      e.description.toLowerCase().includes(q) ||
      e.venue.toLowerCase().includes(q) ||
      e.organizer.toLowerCase().includes(q);
    return matchCat && matchPrice && matchDate && matchSearch;
  });

  return (
    <section className="section-padding" style={{ minHeight: "calc(100vh - 72px)" }}>
      <div className="container">
        <div style={{ marginBottom: "34px" }}>
          <p style={{ color: "var(--primary)", fontWeight: 700, fontSize: "13px", marginBottom: "6px" }}>
            CMRIT ODD SEM 2026–2027 DIRECTORY
          </p>
          <h1 className="section-heading">
            Explore <span className="gradient-text">Campus Events</span>
          </h1>
          <p className="muted" style={{ margin: 0 }}>
            Discover hackathons, AURA&apos;26 cultural fest, SPARDHA&apos;26 sports, workshops &amp; IEEE expos.
          </p>
        </div>

        {/* Search + Date + Category + Fee Filter */}
        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginBottom: "32px", alignItems: "center" }}>
          <div style={{ position: "relative", flex: "1.4", minWidth: "220px" }}>
            <Search
              size={16}
              style={{
                position: "absolute",
                left: "14px",
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--text-muted)",
              }}
            />
            <input
              className="input-field"
              placeholder="Search by event, club, department, or venue…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: "40px" }}
              aria-label="Search events"
            />
          </div>

          <div style={{ minWidth: "190px" }}>
            <MiniDatePicker
              value={dateFilter}
              onChange={setDateFilter}
              placeholder="Filter by date…"
            />
          </div>

          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {categories.map((cat) => {
              const isSelected = active === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setActive(cat)}
                  style={{
                    padding: "9px 15px",
                    borderRadius: "10px",
                    fontSize: "13.5px",
                    fontWeight: isSelected ? 700 : 500,
                    border: "1px solid",
                    borderColor: isSelected ? "var(--primary)" : "var(--border)",
                    background: isSelected ? "rgba(79, 70, 229, 0.14)" : "var(--surface)",
                    color: isSelected ? "var(--primary)" : "var(--text-secondary)",
                    transition: "all 0.2s",
                  }}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <select
            className="input-field"
            value={priceFilter}
            onChange={(e) => setPriceFilter(e.target.value as "All" | "Free" | "Paid")}
            style={{ width: "auto", fontSize: "13.5px", cursor: "pointer" }}
            aria-label="Filter by entry fee"
          >
            <option value="All">All Fees</option>
            <option value="Free">Free Entry (₹0)</option>
            <option value="Paid">Paid Events (₹)</option>
          </select>
        </div>

        {filtered.length > 0 ? (
          <div className="event-grid">
            {filtered.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        ) : (
          <div
            className="glass-card"
            style={{
              textAlign: "center",
              padding: "64px 20px",
              marginTop: "18px",
            }}
          >
            <div
              style={{
                display: "inline-flex",
                padding: "16px",
                borderRadius: "50%",
                background: "var(--surface-alt)",
                marginBottom: "16px",
                color: "var(--primary)",
              }}
            >
              <CalendarDays size={32} />
            </div>
            <h3 style={{ fontSize: "20px", fontWeight: 700, marginBottom: "8px", color: "var(--text-primary)" }}>
              No events found
            </h3>
            <p className="muted" style={{ maxWidth: "420px", margin: "0 auto 20px", fontSize: "14px" }}>
              Try clearing your search query, date filter, or switching category/fee filters.
            </p>
            <button
              onClick={() => {
                setSearch("");
                setDateFilter("");
                setActive("All");
                setPriceFilter("All");
              }}
              className="outline-btn"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
