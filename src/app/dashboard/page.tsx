"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Ticket,
  LogOut,
  ArrowRight,
  ExternalLink,
  QrCode,
  CheckCircle2,
  Search,
  PlusCircle,
  Download,
  IndianRupee,
  ShieldCheck,
  HandHelping,
  GraduationCap,
  X,
} from "lucide-react";
import { getUser, logoutUser, getRoleLabel, canRegisterForEvents, type AuthUser } from "@/lib/auth";
import {
  getRegistrations,
  findRegistrationsByQuery,
  toggleCheckIn,
  type Registration,
} from "@/lib/registrations";
import { getAllEvents, addCustomEvent } from "@/lib/eventsStore";
import { type Event } from "@/data/events";
import { useToast } from "@/context/ToastContext";
import QrPass from "@/components/QrPass";

export default function DashboardPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [allEvents, setAllEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  // Selected Ticket QR modal
  const [activePass, setActivePass] = useState<Registration | null>(null);

  // Volunteer / Admin QR & Code verification
  const [verifyQuery, setVerifyQuery] = useState("");
  const [eventFilter, setEventFilter] = useState("All");

  // Admin Create Event form
  const [showCreateEvent, setShowCreateEvent] = useState(false);
  const [newEvent, setNewEvent] = useState({
    title: "",
    category: "Technical",
    date: "",
    deadline: "",
    venue: "",
    organizer: "",
    department: "CSE",
    coeRef: "CoE Odd Sem · Custom",
    seats: "120",
    fee: "0",
    description: "",
    formUrl: "https://forms.gle/PYgY2chrFMb9uGPZ8",
  });

  function refreshData() {
    setRegistrations(getRegistrations());
    setAllEvents(getAllEvents());
  }

  useEffect(() => {
    const u = getUser();
    if (!u) {
      router.push("/login");
      return;
    }
    setUser(u);
    refreshData();
    setLoading(false);

    const onSync = () => refreshData();
    window.addEventListener("campushub:registrations", onSync);
    window.addEventListener("campushub:events", onSync);
    return () => {
      window.removeEventListener("campushub:registrations", onSync);
      window.removeEventListener("campushub:events", onSync);
    };
  }, [router]);

  function handleLogout() {
    logoutUser();
    router.push("/");
  }

  // Personal registrations for Student (matches their email or USN or all local demo registrations)
  const myRegistrations = useMemo(() => {
    if (!user) return [];
    const matched = registrations.filter(
      (r) =>
        r.email.toLowerCase() === user.email.toLowerCase() ||
        (user.usn && r.usn && r.usn.toUpperCase() === user.usn.toUpperCase())
    );
    return matched.length > 0 ? matched : registrations;
  }, [registrations, user]);

  // Verification / Admin directory filtered list
  const directoryList = useMemo(() => {
    const base = verifyQuery.trim() ? findRegistrationsByQuery(verifyQuery) : registrations;
    if (eventFilter === "All") return base;
    return base.filter((r) => r.eventTitle === eventFilter);
  }, [verifyQuery, eventFilter, registrations]);

  const totalRevenueINR = useMemo(
    () => registrations.reduce((sum, r) => sum + (Number(r.feeAmount) || 0), 0),
    [registrations]
  );

  const checkedInCount = useMemo(
    () => registrations.filter((r) => r.checkedIn).length,
    [registrations]
  );

  function handleToggleCheckIn(regId: string) {
    if (!user) return;
    const updated = toggleCheckIn(regId, user.email);
    if (updated) {
      refreshData();
      showToast(
        updated.checkedIn
          ? `Checked in ${updated.name} (${updated.usn})!`
          : `Reverted check-in for ${updated.name}`,
        updated.checkedIn ? "success" : "info"
      );
    }
  }

  function handleCreateEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!newEvent.title.trim() || !newEvent.date.trim() || !newEvent.venue.trim()) {
      showToast("Please fill Event Title, Date, and Venue.", "error");
      return;
    }

    addCustomEvent({
      title: newEvent.title.trim(),
      category: newEvent.category,
      date: newEvent.date.trim(),
      deadline: newEvent.deadline.trim() || newEvent.date.trim(),
      venue: newEvent.venue.trim(),
      image: "https://images.unsplash.com/photo-1523580494863-6f3031224c94?w=900",
      description: newEvent.description.trim() || "Official CMRIT department/club event.",
      detailedDescription: newEvent.description.trim() || "Official CMRIT department/club event published from Admin Console.",
      organizer: newEvent.organizer.trim() || "CMRIT Organizing Committee",
      department: newEvent.department,
      coeRef: newEvent.coeRef,
      seats: Number(newEvent.seats) || 120,
      fee: Number(newEvent.fee) || 0,
      formUrl: newEvent.formUrl.trim() || "https://forms.gle/PYgY2chrFMb9uGPZ8",
      tags: [newEvent.category, newEvent.department, "CMRIT"],
    });

    showToast(`Event "${newEvent.title}" published to Events Directory!`, "success");
    setShowCreateEvent(false);
    setNewEvent({
      title: "",
      category: "Technical",
      date: "",
      deadline: "",
      venue: "",
      organizer: "",
      department: "CSE",
      coeRef: "CoE Odd Sem · Custom",
      seats: "120",
      fee: "0",
      description: "",
      formUrl: "https://forms.gle/PYgY2chrFMb9uGPZ8",
    });
    refreshData();
  }

  function exportCsv() {
    if (registrations.length === 0) {
      showToast("No registrations to export yet.", "warning");
      return;
    }
    const headers = [
      "Registration Code",
      "USN",
      "Name",
      "Email",
      "Phone",
      "Department",
      "Semester",
      "Event",
      "Fee (INR)",
      "Payment Method",
      "Transaction ID",
      "Checked In",
    ];
    const rows = registrations.map((r) => [
      r.registrationCode || r.confirmationId,
      r.usn || "N/A",
      r.name,
      r.email,
      r.phone,
      r.department || "",
      r.semester || "",
      r.eventTitle,
      r.feeAmount ?? 0,
      r.paymentMethod || "Free",
      r.transactionId || "",
      r.checkedIn ? "YES" : "NO",
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers, ...rows].map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const encoded = encodeURI(csvContent);
    const a = document.createElement("a");
    a.href = encoded;
    a.download = `CMRIT-Event-Registrations-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    showToast("Exported CSV attendance & payment report!", "success");
  }

  if (loading) {
    return (
      <section
        className="section-padding"
        style={{
          minHeight: "calc(100vh - 72px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              width: "40px",
              height: "40px",
              border: "3px solid var(--border)",
              borderTopColor: "var(--primary)",
              borderRadius: "50%",
              animation: "spin 0.7s linear infinite",
              margin: "0 auto 16px",
            }}
          />
          <p className="muted">Loading your portal…</p>
        </div>
      </section>
    );
  }

  if (!user) return null;

  const isAdmin = user.role === "admin";
  const isVolunteer = user.role === "volunteer";
  const upcoming = allEvents.filter((e) => !registrations.find((r) => r.eventId === e.id)).slice(0, 3);

  return (
    <section className="section-padding" style={{ minHeight: "calc(100vh - 72px)" }}>
      <div className="container">
        {/* Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: "32px",
            flexWrap: "wrap",
            gap: "16px",
          }}
        >
          <div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: "7px", color: "var(--primary)", fontWeight: 700, fontSize: "13px", marginBottom: "6px" }}>
              {isAdmin ? <ShieldCheck size={15} /> : isVolunteer ? <HandHelping size={15} /> : <GraduationCap size={15} />}
              <span>{getRoleLabel(user.role)} Portal · CMRIT</span>
            </div>
            <h1
              style={{
                fontSize: "clamp(24px, 4vw, 34px)",
                fontWeight: 800,
                color: "var(--text-primary)",
                marginBottom: "4px",
              }}
            >
              Welcome, {user.firstName} {user.lastName}
            </h1>
            <p className="muted" style={{ fontSize: "13.5px", display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", margin: 0 }}>
              <span>{user.email}</span>
              {user.usn && (
                <>
                  <span>•</span>
                  <span className="mono" style={{ color: "var(--primary)", fontWeight: 700 }}>ID/USN: {user.usn}</span>
                </>
              )}
              {user.department && (
                <>
                  <span>•</span>
                  <span>{user.department}</span>
                </>
              )}
            </p>
          </div>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <Link href="/calendar" className="outline-btn" style={{ padding: "9px 15px", fontSize: "13px" }}>
              <CalendarDays size={15} /> CoE Calendar
            </Link>
            <button
              onClick={handleLogout}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "9px 16px",
                borderRadius: "10px",
                border: "1px solid rgba(239, 68, 68, 0.3)",
                background: "rgba(239, 68, 68, 0.1)",
                color: "#ef4444",
                fontWeight: 700,
                fontSize: "13px",
              }}
            >
              <LogOut size={15} /> Log Out
            </button>
          </div>
        </div>

        {/* Non-CMRIT Student Access Notice (e.g. SMVIT MV) */}
        {!canRegisterForEvents(user).allowed && (
          <div
            className="glass-card"
            style={{
              padding: "16px 20px",
              marginBottom: "28px",
              borderLeft: "4px solid #ef4444",
              background: "rgba(239, 68, 68, 0.08)",
            }}
          >
            <div style={{ fontWeight: 800, color: "#ef4444", fontSize: "14px", marginBottom: "4px" }}>
              Browse-Only Access · Event Registration Restricted to CMRIT (CR) USNs
            </div>
            <p style={{ margin: 0, fontSize: "13px", color: "var(--text-secondary)" }}>
              {canRegisterForEvents(user).reason}
            </p>
          </div>
        )}

        {/* Role-Specific Stats Row */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))",
            gap: "16px",
            marginBottom: "36px",
          }}
        >
          <div className="glass-card" style={{ padding: "20px", display: "flex", alignItems: "center", gap: "14px" }}>
            <div style={iconBoxStyle}>
              <Ticket size={20} color="var(--primary)" />
            </div>
            <div>
              <div style={{ fontSize: "24px", fontWeight: 800, color: "var(--text-primary)" }}>
                {isAdmin || isVolunteer ? registrations.length : myRegistrations.length}
              </div>
              <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                {isAdmin || isVolunteer ? "Total Portal Registrations" : "My Registered Events"}
              </div>
            </div>
          </div>

          <div className="glass-card" style={{ padding: "20px", display: "flex", alignItems: "center", gap: "14px" }}>
            <div style={iconBoxStyle}>
              <CalendarDays size={20} color="#0284c7" />
            </div>
            <div>
              <div style={{ fontSize: "24px", fontWeight: 800, color: "var(--text-primary)" }}>{allEvents.length}</div>
              <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>Active Campus Events</div>
            </div>
          </div>

          {(isVolunteer || isAdmin) && (
            <div className="glass-card" style={{ padding: "20px", display: "flex", alignItems: "center", gap: "14px" }}>
              <div style={iconBoxStyle}>
                <CheckCircle2 size={20} color="#16a34a" />
              </div>
              <div>
                <div style={{ fontSize: "24px", fontWeight: 800, color: "var(--text-primary)" }}>{checkedInCount}</div>
                <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>Verified Gate Check-ins</div>
              </div>
            </div>
          )}

          {isAdmin && (
            <div className="glass-card" style={{ padding: "20px", display: "flex", alignItems: "center", gap: "14px" }}>
              <div style={iconBoxStyle}>
                <IndianRupee size={20} color="#d97706" />
              </div>
              <div>
                <div style={{ fontSize: "24px", fontWeight: 800, color: "var(--text-primary)" }}>₹{totalRevenueINR}</div>
                <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>Total Fees Collected (INR)</div>
              </div>
            </div>
          )}
        </div>

        {/* ── ADMIN EVENT STUDIO ── */}
        {isAdmin && (
          <div className="glass-card" style={{ padding: "24px", marginBottom: "34px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
              <div>
                <h2 style={{ margin: "0 0 4px", fontSize: "18px", fontWeight: 800, color: "var(--text-primary)" }}>
                  Admin Event Management Console
                </h2>
                <p className="muted" style={{ margin: 0, fontSize: "13px" }}>
                  Publish new CMRIT club/department events or export registration &amp; payment reports.
                </p>
              </div>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <button type="button" onClick={exportCsv} className="outline-btn" style={{ fontSize: "13px", padding: "9px 14px" }}>
                  <Download size={14} /> Export CSV Report
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateEvent(!showCreateEvent)}
                  className="primary-btn"
                  style={{ fontSize: "13px", padding: "9px 16px" }}
                >
                  <PlusCircle size={15} /> {showCreateEvent ? "Close Form" : "Publish New Event"}
                </button>
              </div>
            </div>

            {showCreateEvent && (
              <form
                onSubmit={handleCreateEvent}
                style={{
                  marginTop: "20px",
                  paddingTop: "20px",
                  borderTop: "1px solid var(--border)",
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                  gap: "14px",
                }}
              >
                <input
                  className="input-field"
                  placeholder="Event Title *"
                  value={newEvent.title}
                  onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                />
                <select
                  className="input-field"
                  value={newEvent.category}
                  onChange={(e) => setNewEvent({ ...newEvent, category: e.target.value })}
                >
                  <option value="Technical">Technical</option>
                  <option value="Cultural">Cultural</option>
                  <option value="Workshop">Workshop</option>
                  <option value="Sports">Sports</option>
                </select>
                <input
                  className="input-field"
                  placeholder="Event Date (e.g. Dec 12, 2026) *"
                  value={newEvent.date}
                  onChange={(e) => setNewEvent({ ...newEvent, date: e.target.value })}
                />
                <input
                  className="input-field"
                  placeholder="Venue (e.g. CMRIT Auditorium) *"
                  value={newEvent.venue}
                  onChange={(e) => setNewEvent({ ...newEvent, venue: e.target.value })}
                />
                <input
                  className="input-field"
                  placeholder="Fee in Rupees (₹) — 0 for Free"
                  type="number"
                  min={0}
                  value={newEvent.fee}
                  onChange={(e) => setNewEvent({ ...newEvent, fee: e.target.value })}
                />
                <input
                  className="input-field"
                  placeholder="Google Form URL"
                  value={newEvent.formUrl}
                  onChange={(e) => setNewEvent({ ...newEvent, formUrl: e.target.value })}
                />
                <input
                  className="input-field"
                  placeholder="Short Description"
                  style={{ gridColumn: "1 / -1" }}
                  value={newEvent.description}
                  onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                />
                <div style={{ gridColumn: "1 / -1" }}>
                  <button type="submit" className="primary-btn" style={{ padding: "10px 22px", fontSize: "13.5px" }}>
                    Save &amp; Publish Event
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* ── VOLUNTEER / ADMIN CHECK-IN & QR VERIFICATION DESK ── */}
        {(isVolunteer || isAdmin) && (
          <div className="glass-card" style={{ padding: "24px", marginBottom: "40px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "18px" }}>
              <div>
                <h2 style={{ margin: "0 0 4px", fontSize: "18px", fontWeight: 800, color: "var(--text-primary)", display: "flex", alignItems: "center", gap: "8px" }}>
                  <QrCode size={19} style={{ color: "var(--primary)" }} />
                  Gate QR / Registration Code Verification Desk
                </h2>
                <p className="muted" style={{ margin: 0, fontSize: "13px" }}>
                  Verify Registration Codes or Student USNs, check ₹ payment status, and mark attendance check-in.
                </p>
              </div>
            </div>

            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginBottom: "18px" }}>
              <div style={{ position: "relative", flex: 1, minWidth: "230px" }}>
                <Search size={15} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                <input
                  className="input-field"
                  placeholder="Enter Registration Code (CMRIT26-...), USN, or Student Name..."
                  value={verifyQuery}
                  onChange={(e) => setVerifyQuery(e.target.value)}
                  style={{ paddingLeft: "36px" }}
                />
              </div>

              <select
                className="input-field"
                value={eventFilter}
                onChange={(e) => setEventFilter(e.target.value)}
                style={{ width: "auto", minWidth: "200px" }}
              >
                <option value="All">All Events</option>
                {allEvents.map((ev) => (
                  <option key={ev.id} value={ev.title}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>

            {directoryList.length === 0 ? (
              <div style={{ padding: "32px", textAlign: "center", background: "var(--surface-alt)", borderRadius: "14px", border: "1px dashed var(--border)" }}>
                <p className="muted" style={{ margin: 0, fontSize: "13.5px" }}>
                  No registrations found matching this query yet. Once a student registers for any event, their Registration Code, USN &amp; QR Pass appear here immediately.
                </p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {directoryList.map((r) => (
                  <div
                    key={r.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "12px",
                      padding: "14px 16px",
                      borderRadius: "12px",
                      background: "var(--surface-alt)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "4px" }}>
                        <span className="mono" style={{ fontSize: "12.5px", fontWeight: 800, color: "var(--primary)" }}>
                          {r.registrationCode || r.confirmationId}
                        </span>
                        <span className="mono" style={{ fontSize: "11.5px", padding: "2px 8px", borderRadius: "6px", background: "var(--surface)", border: "1px solid var(--border)", fontWeight: 700 }}>
                          {r.usn || "N/A"}
                        </span>
                        <span style={{ fontSize: "11px", fontWeight: 700, color: "#16a34a" }}>
                          {r.feeAmount > 0 ? `₹${r.feeAmount} PAID (${r.paymentMethod})` : "FREE"}
                        </span>
                      </div>
                      <div style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-primary)" }}>
                        {r.name} · <span style={{ fontWeight: 500, color: "var(--text-secondary)" }}>{r.eventTitle}</span>
                      </div>
                      <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                        {r.department} {r.semester} · {r.email}
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                      <button
                        type="button"
                        onClick={() => setActivePass(r)}
                        className="outline-btn"
                        style={{ padding: "7px 12px", fontSize: "12px" }}
                      >
                        <QrCode size={14} /> View QR
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleCheckIn(r.id)}
                        style={{
                          padding: "8px 14px",
                          borderRadius: "9px",
                          border: "none",
                          fontSize: "12px",
                          fontWeight: 700,
                          background: r.checkedIn ? "#16a34a" : "var(--primary)",
                          color: "#ffffff",
                        }}
                      >
                        {r.checkedIn ? "✓ Checked In" : "Verify & Check In"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── MY REGISTERED TICKETS & QR PASSES (ALL ROLES / STUDENT FOCUS) ── */}
        <div style={{ marginBottom: "48px" }}>
          <h2 style={{ fontSize: "20px", fontWeight: 800, marginBottom: "16px", color: "var(--text-primary)" }}>
            My Event Passes &amp; QR Tickets
          </h2>

          {myRegistrations.length === 0 ? (
            <div className="glass-card" style={{ padding: "48px 24px", textAlign: "center", borderStyle: "dashed" }}>
              <Ticket size={36} style={{ color: "var(--text-muted)", margin: "0 auto 12px" }} />
              <p style={{ fontWeight: 700, color: "var(--text-primary)", marginBottom: "6px" }}>No event passes yet</p>
              <p className="muted" style={{ fontSize: "14px", marginBottom: "20px" }}>
                Register for an upcoming CMRIT event with your USN to get your verified QR code and registration pass.
              </p>
              <Link href="/events" className="primary-btn">
                Browse CMRIT Events <ArrowRight size={16} />
              </Link>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              {myRegistrations.map((reg) => (
                <div
                  key={reg.id}
                  className="glass-card"
                  style={{
                    padding: "20px 24px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "16px",
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "6px" }}>
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 700,
                          padding: "3px 9px",
                          borderRadius: "999px",
                          background: "rgba(79, 70, 229, 0.14)",
                          color: "var(--primary)",
                        }}
                      >
                        {reg.eventCategory}
                      </span>
                      <span className="mono" style={{ fontSize: "11.5px", fontWeight: 700, color: "var(--text-secondary)" }}>
                        USN: {reg.usn || "N/A"}
                      </span>
                      <span style={{ fontSize: "11.5px", fontWeight: 700, color: "#16a34a" }}>
                        {reg.feeAmount > 0 ? `₹${reg.feeAmount} Paid` : "Free Entry"}
                      </span>
                    </div>

                    <h3 style={{ fontSize: "16.5px", fontWeight: 800, color: "var(--text-primary)", margin: "0 0 4px" }}>
                      {reg.eventTitle}
                    </h3>
                    <div style={{ display: "flex", gap: "16px", fontSize: "12.5px", color: "var(--text-muted)", flexWrap: "wrap" }}>
                      <span>{reg.eventDate}</span>
                      <span>•</span>
                      <span>{reg.eventVenue}</span>
                    </div>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "8px" }}>
                    <span
                      className="mono"
                      style={{
                        fontSize: "12px",
                        fontWeight: 700,
                        padding: "5px 11px",
                        borderRadius: "8px",
                        background: "var(--surface-alt)",
                        color: "var(--primary)",
                        border: "1px solid var(--border)",
                      }}
                    >
                      {reg.registrationCode || reg.confirmationId}
                    </span>

                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        onClick={() => setActivePass(reg)}
                        className="primary-btn"
                        style={{ padding: "7px 14px", fontSize: "12px" }}
                      >
                        <QrCode size={14} /> Open QR Pass
                      </button>
                      {allEvents.find((e) => e.id === reg.eventId)?.formUrl && (
                        <a
                          href={allEvents.find((e) => e.id === reg.eventId)?.formUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="outline-btn"
                          style={{ padding: "7px 12px", fontSize: "12px" }}
                        >
                          Google Form <ExternalLink size={12} />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Suggested Events */}
        {upcoming.length > 0 && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px" }}>
              <h2 style={{ fontSize: "19px", fontWeight: 800, color: "var(--text-primary)", margin: 0 }}>
                Recommended Campus Events
              </h2>
              <Link href="/events" style={{ fontSize: "14px", color: "var(--primary)", fontWeight: 700 }}>
                See all →
              </Link>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "18px" }}>
              {upcoming.map((ev) => (
                <div
                  key={ev.id}
                  className="glass-card"
                  style={{
                    padding: "20px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                  }}
                >
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 700,
                          padding: "2px 8px",
                          borderRadius: "999px",
                          background: "rgba(79, 70, 229, 0.14)",
                          color: "var(--primary)",
                        }}
                      >
                        {ev.category}
                      </span>
                      <span style={{ fontSize: "12px", fontWeight: 700, color: ev.fee > 0 ? "var(--primary)" : "#059669" }}>
                        {ev.fee > 0 ? `₹${ev.fee}` : "Free"}
                      </span>
                    </div>
                    <h3 style={{ fontSize: "15px", fontWeight: 800, color: "var(--text-primary)", marginBottom: "4px" }}>
                      {ev.title}
                    </h3>
                    <p style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "14px" }}>
                      {ev.date} · {ev.venue}
                    </p>
                  </div>
                  {canRegisterForEvents(user).allowed ? (
                    <Link href={`/events/${ev.id}/register`} className="outline-btn" style={{ fontSize: "12.5px", padding: "8px 14px" }}>
                      Register Now
                    </Link>
                  ) : (
                    <Link href={`/events/${ev.id}`} className="outline-btn" style={{ fontSize: "12.5px", padding: "8px 14px" }}>
                      View Details (CR Only)
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* QR Pass Modal */}
      {activePass && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(2, 6, 23, 0.72)",
            backdropFilter: "blur(8px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
          onClick={() => setActivePass(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "680px",
              background: "var(--modal-bg)",
              borderRadius: "20px",
              padding: "22px",
              border: "1px solid var(--border)",
              boxShadow: "0 24px 64px rgba(0,0,0,0.45)",
              maxHeight: "92vh",
              overflowY: "auto",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <h3 style={{ margin: 0, fontSize: "17px", fontWeight: 800, color: "var(--text-primary)" }}>
                Official CMRIT Entry Pass
              </h3>
              <button
                type="button"
                onClick={() => setActivePass(null)}
                style={{
                  background: "var(--surface-alt)",
                  border: "1px solid var(--border)",
                  borderRadius: "8px",
                  padding: "5px",
                  color: "var(--text-primary)",
                }}
              >
                <X size={18} />
              </button>
            </div>

            <QrPass
              registrationCode={activePass.registrationCode || activePass.confirmationId}
              eventTitle={activePass.eventTitle}
              eventCategory={activePass.eventCategory}
              eventDate={activePass.eventDate}
              eventVenue={activePass.eventVenue}
              name={activePass.name}
              usn={activePass.usn || "N/A"}
              email={activePass.email}
              department={activePass.department || "CMRIT"}
              semester={activePass.semester || activePass.year}
              feeAmount={activePass.feeAmount ?? 0}
              paymentMethod={activePass.paymentMethod || "Free Entry"}
              transactionId={activePass.transactionId || activePass.confirmationId}
            />
          </div>
        </div>
      )}
    </section>
  );
}

const iconBoxStyle: React.CSSProperties = {
  padding: "12px",
  borderRadius: "12px",
  background: "var(--surface-alt)",
  border: "1px solid var(--border)",
};
