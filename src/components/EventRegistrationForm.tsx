"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  ArrowLeft,
  CheckCircle,
  Ticket,
  Calendar,
  MapPin,
  Mail,
  ExternalLink,
  IndianRupee,
  CreditCard,
  Smartphone,
  ShieldCheck,
  ArrowRight,
  Lock,
  MessageCircle,
  Globe,
  Landmark,
  Users,
  Plus,
  Trash2,
} from "lucide-react";
import { isOpenToExternalColleges, OFFICIAL_WHATSAPP_GROUP_URL, type Event } from "@/data/events";
import { getEventById, syncEventsFromServer } from "@/lib/eventsStore";
import {
  createRegistrationOnServer,
  isAlreadyRegistered,
  syncRegistrationsFromServer,
  type Registration,
} from "@/lib/registrations";
import {
  getUser,
  logoutUser,
  syncSessionFromServer,
  canRegisterForEvents,
  isCmritUsn,
  isSmvitUsn,
  type AuthUser,
} from "@/lib/auth";
import { useToast } from "@/context/ToastContext";
import QrPass from "@/components/QrPass";
import { downloadEventIcs } from "@/lib/icsCalendar";

interface Props {
  event: Event;
}

const eventQuestions: Record<string, { label: string; options: string[] }> = {
  "1": {
    label: "Hackathon Track / Domain",
    options: [
      "Agentic AI & Automation",
      "FinTech & Digital India",
      "HealthTech & MedTech",
      "Smart Campus & Sustainability",
      "Open Innovation",
    ],
  },
  "2": {
    label: "AURA'26 Participation Category",
    options: [
      "Battle of Bands / Instrumental",
      "Group Dance / Choreography",
      "Solo Singing / Classical",
      "Street Play / Theatre",
      "Fashion Walk & Fest Audience Pass",
    ],
  },
  "3": {
    label: "AI & Python Experience Level",
    options: [
      "Beginner (Python Basics)",
      "Intermediate (Built Web/ML Mini Projects)",
      "Advanced (LLMs, RAG & APIs)",
    ],
  },
  "4": {
    label: "SPARDHA'26 Sports Discipline",
    options: [
      "Cricket Tournament",
      "Football Championship",
      "Basketball 3x3",
      "Athletics (100m / 400m / Relay)",
      "Badminton Singles / Doubles",
      "Chess Championship",
    ],
  },
  "5": {
    label: "TEDx-CMRIT Delegate Interest",
    options: [
      "AI & Deep Tech",
      "Entrepreneurship & Design",
      "Arts, Culture & Leadership",
      "Full Day Delegate Pass",
    ],
  },
  "6": {
    label: "Texplore-2026 Project Domain",
    options: [
      "IoT & Smart Automation",
      "Robotics & Drones",
      "Embedded Systems & VLSI",
      "Visitor / Tech Enthusiast Pass",
    ],
  },
  "7": {
    label: "Hack-a-Matrix Problem Track",
    options: [
      "Predictive Analytics",
      "Mathematical Optimization",
      "Computer Vision & Imaging",
    ],
  },
  "8": {
    label: "Code Sprint Division",
    options: [
      "Div 1 (3rd & 4th Year / PG)",
      "Div 2 (1st & 2nd Year)",
    ],
  },
};

export default function EventRegistrationForm({ event: initialEvent }: Props) {
  const { showToast } = useToast();
  const [event, setEvent] = useState<Event>(initialEvent);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const [step, setStep] = useState<"details" | "payment" | "confirmed">("details");
  const [openGoogleFormOnSubmit, setOpenGoogleFormOnSubmit] = useState(true);
  const [showEmbeddedForm, setShowEmbeddedForm] = useState(false);

  const [form, setForm] = useState({
    name: "",
    usn: "",
    email: "",
    phone: "",
    department: "CSE",
    semester: "5th Sem",
    college: "CMR Institute of Technology, Bengaluru",
    eventSpecificAnswer: "",
  });

  useEffect(() => {
    function loadAuthAndEvent() {
      const latestEvent = getEventById(initialEvent.id);
      if (latestEvent) setEvent(latestEvent);
      const u = getUser();
      setCurrentUser(u);
      if (u) {
        setForm((prev) => ({
          ...prev,
          name: prev.name || `${u.firstName} ${u.lastName}`,
          usn: prev.usn || u.usn || "",
          email: prev.email || u.email,
          department: u.department || prev.department,
          college: u.college || prev.college,
        }));
      }
      setHydrated(true);
    }
    loadAuthAndEvent();
    syncEventsFromServer().catch(() => {});
    syncSessionFromServer().catch(() => {});
    syncRegistrationsFromServer().catch(() => {});
    window.addEventListener("campushub:auth", loadAuthAndEvent);
    window.addEventListener("campushub:events", loadAuthAndEvent);
    return () => {
      window.removeEventListener("campushub:auth", loadAuthAndEvent);
      window.removeEventListener("campushub:events", loadAuthAndEvent);
    };
  }, [initialEvent.id]);

  // Rupee Payment state
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "NetBanking" | "Debit / Credit Card">("UPI");
  const [upiApp, setUpiApp] = useState("GPay");
  const [bankName, setBankName] = useState("SBI");
  const [upiQrUrl, setUpiQrUrl] = useState("");
  const [utrNumber, setUtrNumber] = useState("");
  const [netBankingRef, setNetBankingRef] = useState("");
  const [cardLast4, setCardLast4] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [completedReg, setCompletedReg] = useState<Registration | null>(null);
  const [emailStatus, setEmailStatus] = useState<{ sent: boolean; message?: string } | null>(null);

  // Team / Squad Registration state
  const [teamName, setTeamName] = useState("");
  const [teamMembers, setTeamMembers] = useState<{ name: string; usn: string }[]>([]);
  const isTeamEvent = Boolean(event.teamSize && /2|3|4|squad|group|team/i.test(event.teamSize));

  // Waitlist state (when event is full)
  const [waitlistJoined, setWaitlistJoined] = useState<{ position: number; email: string } | null>(null);
  const [waitlistLoading, setWaitlistLoading] = useState(false);

  const isPaidEvent = event.fee > 0;
  const extraQuestion = eventQuestions[event.id] || {
    label: "Participation Category",
    options: ["Active Participant", "Team Member", "General Attendee"],
  };

  // Generate dynamic UPI Payment QR Code only when entering payment step (avoids regenerating on every keystroke)
  useEffect(() => {
    if (isPaidEvent && step === "payment") {
      const upiLink = `upi://pay?pa=cmrit.events@okicici&pn=CMRIT%20CampusHub&am=${event.fee}&cu=INR&tn=${encodeURIComponent(
        `${event.title} (${form.usn || "CMRIT"})`
      )}`;
      QRCode.toDataURL(upiLink, { width: 200, margin: 2 })
        .then(setUpiQrUrl)
        .catch(() => setUpiQrUrl(""));
    }
  }, [isPaidEvent, step, event.fee, event.title, form.usn]);

  const openToExternal = isOpenToExternalColleges(event);

  function validateDetails() {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = "Full Name is required.";
    if (!form.usn.trim() || form.usn.trim().length < 5) {
      errs.usn = openToExternal
        ? "Valid Student USN / College ID is required."
        : "Valid CMRIT USN is required (e.g. 1CR23CS045).";
    } else if (!openToExternal && !isCmritUsn(form.usn)) {
      errs.usn = isSmvitUsn(form.usn)
        ? `SMVIT USN (${form.usn.toUpperCase()}) can register for SPARDHA'26 & Cultural Fests, not internal CMRIT events.`
        : `Invalid USN (${form.usn.toUpperCase()}). Only CMRIT USNs containing "CR" can register for this event.`;
    }
    if (!form.email.trim()) {
      errs.email = "Email Address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      errs.email = "Enter a valid email address.";
    }
    if (!form.phone.trim()) {
      errs.phone = "Contact Phone Number is required.";
    } else if (!/^[6-9]\d{9}$/.test(form.phone.replace(/\s/g, ""))) {
      errs.phone = "Enter a valid 10-digit Indian mobile number.";
    }
    if (!form.department) errs.department = "Department is required.";
    if (!form.semester) errs.semester = "Semester is required.";
    if (!form.college.trim()) errs.college = "Institution Name is required.";
    if (!form.eventSpecificAnswer) errs.eventSpecificAnswer = "Please select an option.";
    return errs;
  }

  function handleDetailsContinue(e: React.FormEvent) {
    e.preventDefault();
    const errs = validateDetails();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      showToast("Please complete all required details including USN.", "error");
      return;
    }

    if (isAlreadyRegistered(event.id, form.email, form.usn)) {
      showToast("This Email or USN is already registered for this event.", "warning");
      setErrors({ usn: "Email or USN already registered for this event." });
      return;
    }

    setErrors({});

    // Open Google Form synchronously on click if dual-sync is checked
    if (openGoogleFormOnSubmit && event.formUrl) {
      window.open(event.formUrl, "_blank", "noopener,noreferrer");
    }

    if (isPaidEvent) {
      setStep("payment");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      finalizeRegistration("Free Entry", "Free Entry", "FREE-CMRIT-2026");
    }
  }

  async function handlePaymentSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (paymentMethod === "UPI") {
      if (!utrNumber.trim() || utrNumber.trim().length < 8) {
        setErrors({ utr: "Enter a valid UPI Reference / UTR ID (min 8 characters) or click Instant Test Pay." });
        return;
      }
      await finalizeRegistration("UPI", `UPI (${upiApp})`, utrNumber.trim().toUpperCase());
    } else if (paymentMethod === "NetBanking") {
      if (!netBankingRef.trim() || netBankingRef.trim().length < 6) {
        setErrors({ netbanking: "Enter a valid NetBanking Reference / IMPS ID (min 6 chars) or click Instant Test Pay." });
        return;
      }
      await finalizeRegistration("NetBanking", `NetBanking (${bankName})`, netBankingRef.trim().toUpperCase());
    } else {
      if (!cardLast4.trim() || cardLast4.trim().length < 4) {
        setErrors({ card: "Enter last 4 digits of card or click Instant Test Pay." });
        return;
      }
      const digits = cardLast4.trim();
      await finalizeRegistration(
        "Debit / Credit Card",
        `Debit / Credit Card (•••• ${digits})`,
        `CARD-${digits}-${Date.now().toString().slice(-4)}`
      );
    }
  }

  function simulateInstantPayment() {
    if (paymentMethod === "UPI") {
      const autoTxn = `UPI${Math.floor(100000000000 + Math.random() * 899999999999)}`;
      setUtrNumber(autoTxn);
      setErrors({});
      finalizeRegistration("UPI", `UPI (${upiApp})`, autoTxn);
    } else if (paymentMethod === "NetBanking") {
      const bankCode = bankName.split(" ")[0].toUpperCase();
      const autoTxn = `NB-${bankCode}-${Math.floor(100000 + Math.random() * 899999)}`;
      setNetBankingRef(autoTxn);
      setErrors({});
      finalizeRegistration("NetBanking", `NetBanking (${bankName})`, autoTxn);
    } else {
      const autoTxn = `CARD-4242-${Date.now().toString().slice(-4)}`;
      setCardLast4("4242");
      setErrors({});
      finalizeRegistration("Debit / Credit Card", "Debit / Credit Card (•••• 4242)", autoTxn);
    }
  }

  async function finalizeRegistration(
    method: "Free Entry" | "UPI" | "NetBanking" | "Debit / Credit Card",
    sourceLabel: string,
    txnId: string
  ) {
    setLoading(true);
    const cleanedMembers = teamMembers
      .filter((m) => m.name.trim() || m.usn.trim())
      .map((m) => ({ name: m.name.trim(), usn: m.usn.trim().toUpperCase() }));

    const result = await createRegistrationOnServer({
      eventId: event.id,
      eventTitle: event.title,
      eventDate: event.date,
      eventVenue: event.venue,
      eventCategory: event.category,
      name: form.name.trim(),
      usn: form.usn.trim().toUpperCase(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      department: form.department,
      semester: form.semester,
      college: form.college.trim(),
      year: `${form.department} · ${form.semester} (${form.eventSpecificAnswer})`,
      eventSpecificAnswer: form.eventSpecificAnswer,
      feeAmount: event.fee,
      paymentStatus: event.fee > 0 ? "paid" : "free",
      paymentMethod: method,
      paymentSource: sourceLabel,
      transactionId: txnId,
      ...(teamName.trim() ? { teamName: teamName.trim() } : {}),
      ...(cleanedMembers.length > 0 ? { teamMembers: cleanedMembers } : {}),
      whatsappUrl:
        event.whatsappUrl && !event.whatsappUrl.includes("chat.whatsapp.com/CMRIT")
          ? event.whatsappUrl
          : OFFICIAL_WHATSAPP_GROUP_URL,
    });

    if (!result.success || !result.registration) {
      setLoading(false);
      showToast(result.error || "Could not complete registration.", "error");
      return;
    }

    const reg = result.registration;
    // Show confirmation, QR Pass & WhatsApp link IMMEDIATELY
    setCompletedReg(reg);
    setLoading(false);
    setStep("confirmed");
    showToast(`Registration confirmed! Code: ${reg.registrationCode}`, "success");
    window.scrollTo({ top: 0, behavior: "smooth" });

    // Dispatch email ticket in the background (non-blocking)
    fetch("/api/send-ticket", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studentName: reg.name,
        studentUsn: reg.usn,
        studentEmail: reg.email,
        department: `${reg.department} (${reg.semester})`,
        eventTitle: event.title,
        eventDate: event.date,
        eventVenue: event.venue,
        eventCategory: event.category,
        confirmationId: reg.registrationCode,
        college: reg.college,
        year: `${form.eventSpecificAnswer}`,
        feeAmount: event.fee,
        paymentMethod: sourceLabel,
        transactionId: txnId,
        whatsappUrl: reg.whatsappUrl,
      }),
    })
      .then((res) => res.json())
      .then((emailData) => {
        if (emailData.emailSent) {
          setEmailStatus({ sent: true, message: `Official QR Pass sent to ${reg.email}` });
        } else {
          setEmailStatus({ sent: false });
        }
      })
      .catch(() => {
        setEmailStatus({ sent: false });
      });
  }

  async function handleJoinWaitlist(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.usn.trim() || !form.email.trim()) {
      showToast("Enter Full Name, USN, and Email to join the waitlist.", "error");
      return;
    }
    setWaitlistLoading(true);
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: event.id,
          eventTitle: event.title,
          name: form.name.trim(),
          usn: form.usn.trim().toUpperCase(),
          email: form.email.trim(),
          phone: form.phone.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.error || "Could not join waitlist.", "error");
        return;
      }
      setWaitlistJoined({ position: data.position || 1, email: form.email.trim() });
      showToast(data.message || "Joined event waitlist!", "success");
    } catch {
      showToast("Network error while joining waitlist.", "error");
    } finally {
      setWaitlistLoading(false);
    }
  }

  const eligibility = canRegisterForEvents(currentUser, event);
  const isEventFull = event.registered >= event.seats;

  if (hydrated && isEventFull && step !== "confirmed") {
    return (
      <div style={{ maxWidth: "660px", margin: "0 auto", padding: "24px 12px 60px" }}>
        <Link
          href={`/events/${event.id}`}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            color: "var(--text-muted)",
            fontSize: "14px",
            marginBottom: "18px",
          }}
        >
          <ArrowLeft size={16} /> Back to Event Details
        </Link>

        <div
          className="glass-card"
          style={{
            padding: "32px 26px",
            borderTop: "6px solid #f59e0b",
          }}
        >
          <div style={{ textAlign: "center", marginBottom: "22px" }}>
            <Lock size={34} style={{ color: "#d97706", margin: "0 auto 12px" }} />
            <h1 style={{ fontSize: "24px", fontWeight: 800, color: "var(--text-primary)", marginBottom: "8px" }}>
              Registration Full ({event.seats} / {event.seats} Seats Taken)
            </h1>
            <p className="muted" style={{ fontSize: "14px", lineHeight: 1.6, margin: 0 }}>
              All seats for <strong>{event.title}</strong> are currently filled. Join the waitlist below to get notified via Gmail automatically if a seat opens!
            </p>
          </div>

          {waitlistJoined ? (
            <div
              style={{
                padding: "16px",
                borderRadius: "12px",
                background: "rgba(22, 163, 74, 0.12)",
                border: "1px solid rgba(22, 163, 74, 0.35)",
                color: "#16a34a",
                textAlign: "center",
                fontWeight: 700,
                fontSize: "13.5px",
                marginBottom: "18px",
              }}
            >
              ✓ Waitlisted at Position #{waitlistJoined.position}! We will email{" "}
              <span className="mono">{waitlistJoined.email}</span> if a seat opens up.
            </div>
          ) : (
            <form
              onSubmit={handleJoinWaitlist}
              style={{
                padding: "18px",
                borderRadius: "14px",
                background: "var(--surface-alt)",
                border: "1px solid var(--border)",
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                gap: "12px",
                marginBottom: "18px",
              }}
            >
              <div style={{ gridColumn: "1 / -1", fontSize: "13px", fontWeight: 800, color: "var(--primary)" }}>
                Join Priority Waitlist (Auto Gmail Alert)
              </div>
              <input
                className="input-field"
                placeholder="Full Name *"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <input
                className="input-field mono"
                placeholder="USN (e.g. 1CR23CS045) *"
                value={form.usn}
                onChange={(e) => setForm({ ...form, usn: e.target.value.toUpperCase() })}
              />
              <input
                className="input-field"
                type="email"
                placeholder="Email for seat alert *"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
              <input
                className="input-field"
                placeholder="Mobile Number"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
              <div style={{ gridColumn: "1 / -1" }}>
                <button type="submit" className="primary-btn" disabled={waitlistLoading} style={{ width: "100%" }}>
                  {waitlistLoading ? "Joining Waitlist…" : "Join Waitlist & Notify Me"}
                </button>
              </div>
            </form>
          )}

          <div style={{ textAlign: "center" }}>
            <Link href="/events" className="outline-btn">
              Explore Other Open Events <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Block registration UI if logged-in student does NOT have a CMRIT "CR" USN (e.g. SMVIT "MV")
  if (hydrated && !eligibility.allowed) {
    return (
      <div style={{ maxWidth: "660px", margin: "0 auto", padding: "24px 12px 60px" }}>
        <Link
          href={`/events/${event.id}`}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            color: "var(--text-muted)",
            fontSize: "14px",
            marginBottom: "18px",
          }}
        >
          <ArrowLeft size={16} /> Back to Event Details
        </Link>

        <div
          className="glass-card"
          style={{
            padding: "36px 28px",
            borderTop: "6px solid #ef4444",
            textAlign: "center",
          }}
        >
          <div
            style={{
              width: "60px",
              height: "60px",
              borderRadius: "50%",
              background: "rgba(239, 68, 68, 0.12)",
              color: "#ef4444",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: "16px",
            }}
          >
            <Lock size={28} />
          </div>

          <h1 style={{ fontSize: "24px", fontWeight: 800, color: "var(--text-primary)", marginBottom: "10px" }}>
            Event Registration Restricted to CMRIT Students
          </h1>
          <p className="muted" style={{ fontSize: "14.5px", maxWidth: "520px", margin: "0 auto 18px" }}>
            {eligibility.reason}
          </p>

          <div
            style={{
              background: "var(--surface-alt)",
              border: "1px solid var(--border)",
              borderRadius: "12px",
              padding: "14px 18px",
              marginBottom: "24px",
              fontSize: "13px",
              color: "var(--text-secondary)",
              display: "inline-block",
              textAlign: "left",
            }}
          >
            <div><strong>Signed In Account:</strong> {currentUser?.firstName} {currentUser?.lastName} ({currentUser?.email})</div>
            <div><strong>Account USN:</strong> <span className="mono" style={{ color: "#ef4444", fontWeight: 700 }}>{currentUser?.usn}</span></div>
            <div><strong>Requirement:</strong> USN must contain <span className="mono" style={{ color: "#16a34a", fontWeight: 700 }}>CR</span> (e.g. 1CR23CS045)</div>
          </div>

          <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
            <Link href="/events" className="outline-btn">
              Browse Events
            </Link>
            <Link href="/calendar" className="outline-btn">
              View CoE Calendar
            </Link>
            <button
              type="button"
              onClick={() => {
                logoutUser();
                showToast("Signed out. Sign in with a CMRIT (CR) USN to register.", "info");
              }}
              className="primary-btn"
            >
              Switch to CMRIT Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── STEP 3: Confirmed Ticket + Scannable QR Code ──
  if (step === "confirmed" && completedReg) {
    return (
      <div style={{ maxWidth: "740px", margin: "0 auto", padding: "24px 12px 60px" }}>
        <div className="glass-card" style={{ padding: "36px 28px", textAlign: "center" }}>
          <CheckCircle size={56} style={{ color: "#16a34a", margin: "0 auto 14px" }} />
          <h1 style={{ fontSize: "26px", fontWeight: 800, color: "var(--text-primary)", marginBottom: "6px" }}>
            Registration Confirmed!
          </h1>
          <p className="muted" style={{ fontSize: "14px", marginBottom: "16px" }}>
            Your seat for <strong>{event.title}</strong> is locked with USN{" "}
            <strong className="mono">{completedReg.usn}</strong>.
          </p>

          <div style={{ display: "flex", justifyContent: "center", gap: "10px", flexWrap: "wrap", marginBottom: "22px" }}>
            {emailStatus?.sent ? (
              <span style={pillGreen}>
                <Mail size={14} /> QR Pass emailed to {completedReg.email}
              </span>
            ) : (
              <span style={pillPrimary}>
                <Ticket size={14} /> QR Pass saved to your Dashboard
              </span>
            )}
            <a
              href={event.formUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={pillOutline}
            >
              Official Google Form <ExternalLink size={13} />
            </a>
          </div>

          <QrPass
            registrationCode={completedReg.registrationCode}
            eventTitle={completedReg.eventTitle}
            eventCategory={completedReg.eventCategory}
            eventDate={completedReg.eventDate}
            eventVenue={completedReg.eventVenue}
            name={completedReg.name}
            usn={completedReg.usn}
            email={completedReg.email}
            department={completedReg.department}
            semester={completedReg.semester}
            feeAmount={completedReg.feeAmount}
            paymentMethod={completedReg.paymentMethod}
            transactionId={completedReg.transactionId}
          />

          {/* Event WhatsApp Group Invite (appears immediately after registration) */}
          <div
            className="no-print"
            style={{
              background: "rgba(22, 163, 74, 0.1)",
              border: "1px solid rgba(22, 163, 74, 0.3)",
              borderRadius: "14px",
              padding: "16px 20px",
              marginBottom: "22px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
              flexWrap: "wrap",
              textAlign: "left",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <span
                style={{
                  width: "40px",
                  height: "40px",
                  borderRadius: "10px",
                  background: "#16a34a",
                  color: "#ffffff",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <MessageCircle size={20} />
              </span>
              <div>
                <div style={{ fontSize: "14px", fontWeight: 800, color: "var(--text-primary)" }}>
                  Join {event.title} Official WhatsApp Group
                </div>
                <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                  Get schedule alerts, room numbers, match fixtures &amp; coordinator updates.
                </div>
              </div>
            </div>
            <a
              href={
                completedReg.whatsappUrl && !completedReg.whatsappUrl.includes("chat.whatsapp.com/CMRIT")
                  ? completedReg.whatsappUrl
                  : OFFICIAL_WHATSAPP_GROUP_URL
              }
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: "#16a34a",
                color: "#ffffff",
                padding: "9px 16px",
                borderRadius: "10px",
                fontSize: "13px",
                fontWeight: 700,
              }}
            >
              Join WhatsApp Group <ExternalLink size={14} />
            </a>
          </div>

          <div className="no-print" style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => {
                downloadEventIcs({
                  title: completedReg.eventTitle,
                  dateText: completedReg.eventDate,
                  venue: completedReg.eventVenue,
                  passCode: completedReg.registrationCode,
                  usn: completedReg.usn,
                  teamName: completedReg.teamName,
                });
                showToast("Downloaded .ics event calendar reminder!", "success");
              }}
              className="outline-btn"
            >
              <Calendar size={15} /> Add to Calendar (.ics)
            </button>
            <Link href="/dashboard" className="primary-btn">
              Open My Dashboard
            </Link>
            <Link href="/events" className="outline-btn">
              Browse More Events
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ── STEP 2: Rupee (₹) Payment Gateway ──
  if (step === "payment") {
    return (
      <div style={{ maxWidth: "640px", margin: "0 auto", padding: "20px 12px 60px" }}>
        <button
          type="button"
          onClick={() => setStep("details")}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            color: "var(--text-muted)",
            background: "none",
            border: "none",
            fontSize: "14px",
            marginBottom: "18px",
          }}
        >
          <ArrowLeft size={16} /> Edit Participant Details
        </button>

        <div className="glass-card" style={{ padding: "30px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", marginBottom: "20px", flexWrap: "wrap" }}>
            <div>
              <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--primary)", textTransform: "uppercase" }}>
                Step 2 of 2 · Fee Payment (INR)
              </span>
              <h1 style={{ fontSize: "23px", fontWeight: 800, color: "var(--text-primary)", margin: "4px 0 4px" }}>
                Complete Event Fee Payment
              </h1>
              <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: 0 }}>
                {form.name} · <span className="mono">{form.usn.toUpperCase()}</span>
              </p>
            </div>
            <div
              style={{
                padding: "10px 16px",
                borderRadius: "12px",
                background: "rgba(79, 70, 229, 0.12)",
                border: "1px solid rgba(79, 70, 229, 0.25)",
                textAlign: "right",
              }}
            >
              <div style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 600 }}>Total Payable</div>
              <div style={{ fontSize: "24px", fontWeight: 800, color: "var(--primary)", display: "flex", alignItems: "center" }}>
                <IndianRupee size={20} /> {event.fee}
              </div>
            </div>
          </div>

          {/* Payment Summary Table */}
          <div
            style={{
              background: "var(--surface-alt)",
              borderRadius: "12px",
              padding: "14px 16px",
              border: "1px solid var(--border)",
              marginBottom: "20px",
              fontSize: "13px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
              <span style={{ color: "var(--text-muted)" }}>{event.title} Registration</span>
              <strong style={{ color: "var(--text-primary)" }}>₹{event.fee}.00</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
              <span style={{ color: "var(--text-muted)" }}>CMRIT Student Platform Fee</span>
              <span style={{ color: "#16a34a", fontWeight: 700 }}>₹0.00 (Waived)</span>
            </div>
            <hr style={{ borderColor: "var(--border)", margin: "8px 0" }} />
            <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800, fontSize: "14px" }}>
              <span>Net Payable (INR)</span>
              <span style={{ color: "var(--primary)" }}>₹{event.fee}.00</span>
            </div>
          </div>

          {/* Payment Source Switcher */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "10px", marginBottom: "20px" }}>
            <button
              type="button"
              onClick={() => {
                setPaymentMethod("UPI");
                setErrors({});
              }}
              style={{
                padding: "12px",
                borderRadius: "12px",
                border: paymentMethod === "UPI" ? "2px solid var(--primary)" : "1px solid var(--border)",
                background: paymentMethod === "UPI" ? "rgba(79, 70, 229, 0.1)" : "var(--surface)",
                color: paymentMethod === "UPI" ? "var(--primary)" : "var(--text-secondary)",
                fontWeight: 700,
                fontSize: "13px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
              }}
            >
              <Smartphone size={16} /> UPI / QR
            </button>
            <button
              type="button"
              onClick={() => {
                setPaymentMethod("NetBanking");
                setErrors({});
              }}
              style={{
                padding: "12px",
                borderRadius: "12px",
                border: paymentMethod === "NetBanking" ? "2px solid var(--primary)" : "1px solid var(--border)",
                background: paymentMethod === "NetBanking" ? "rgba(79, 70, 229, 0.1)" : "var(--surface)",
                color: paymentMethod === "NetBanking" ? "var(--primary)" : "var(--text-secondary)",
                fontWeight: 700,
                fontSize: "13px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
              }}
            >
              <Landmark size={16} /> NetBanking
            </button>
            <button
              type="button"
              onClick={() => {
                setPaymentMethod("Debit / Credit Card");
                setErrors({});
              }}
              style={{
                padding: "12px",
                borderRadius: "12px",
                border: paymentMethod === "Debit / Credit Card" ? "2px solid var(--primary)" : "1px solid var(--border)",
                background: paymentMethod === "Debit / Credit Card" ? "rgba(79, 70, 229, 0.1)" : "var(--surface)",
                color: paymentMethod === "Debit / Credit Card" ? "var(--primary)" : "var(--text-secondary)",
                fontWeight: 700,
                fontSize: "13px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
              }}
            >
              <CreditCard size={16} /> Debit / Credit Card
            </button>
          </div>

          <form onSubmit={handlePaymentSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {paymentMethod === "UPI" ? (
              <div
                style={{
                  background: "var(--surface-alt)",
                  borderRadius: "14px",
                  padding: "18px",
                  border: "1px solid var(--border)",
                  display: "flex",
                  gap: "18px",
                  alignItems: "center",
                  flexWrap: "wrap",
                }}
              >
                {upiQrUrl && (
                  <div style={{ background: "#fff", padding: "10px", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
                    <img src={upiQrUrl} alt="UPI Payment QR" style={{ width: "135px", height: "135px", display: "block" }} />
                  </div>
                )}
                <div style={{ flex: 1, minWidth: "220px" }}>
                  <p style={{ fontSize: "13px", fontWeight: 700, color: "var(--text-primary)", margin: "0 0 4px" }}>
                    Scan UPI QR to Pay ₹{event.fee}
                  </p>
                  <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: "0 0 10px" }}>
                    College UPI ID: <strong className="mono">cmrit.events@okicici</strong>
                  </p>
                  <label style={questionLabelStyle}>UPI App Used</label>
                  <select
                    className="input-field"
                    value={upiApp}
                    onChange={(e) => setUpiApp(e.target.value)}
                    style={{ marginBottom: "10px" }}
                  >
                    <option value="GPay">Google Pay (GPay)</option>
                    <option value="PhonePe">PhonePe</option>
                    <option value="Paytm">Paytm UPI</option>
                    <option value="BHIM / Other">BHIM / Other UPI App</option>
                  </select>
                  <label style={questionLabelStyle}>Enter 12-Digit UPI UTR / Reference Number *</label>
                  <input
                    className="input-field mono"
                    placeholder="e.g. 429812345678"
                    value={utrNumber}
                    onChange={(e) => {
                      setUtrNumber(e.target.value);
                      setErrors({});
                    }}
                  />
                  {errors.utr && <p style={errorTextStyle}>{errors.utr}</p>}
                </div>
              </div>
            ) : paymentMethod === "NetBanking" ? (
              <div
                style={{
                  background: "var(--surface-alt)",
                  borderRadius: "14px",
                  padding: "18px",
                  border: "1px solid var(--border)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                }}
              >
                <div>
                  <label style={questionLabelStyle}>Select Bank (NetBanking) *</label>
                  <select
                    className="input-field"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                  >
                    <option value="SBI">State Bank of India (SBI)</option>
                    <option value="HDFC Bank">HDFC Bank</option>
                    <option value="ICICI Bank">ICICI Bank</option>
                    <option value="Axis Bank">Axis Bank</option>
                    <option value="Kotak Mahindra">Kotak Mahindra Bank</option>
                    <option value="Other Bank">Other Bank NetBanking</option>
                  </select>
                </div>
                <div>
                  <label style={questionLabelStyle}>NetBanking Reference / IMPS Transaction ID *</label>
                  <input
                    className="input-field mono"
                    placeholder="e.g. NB-SBI-984512"
                    value={netBankingRef}
                    onChange={(e) => {
                      setNetBankingRef(e.target.value);
                      setErrors({});
                    }}
                  />
                  {errors.netbanking && <p style={errorTextStyle}>{errors.netbanking}</p>}
                </div>
              </div>
            ) : (
              <div
                style={{
                  background: "var(--surface-alt)",
                  borderRadius: "14px",
                  padding: "18px",
                  border: "1px solid var(--border)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                }}
              >
                <label style={questionLabelStyle}>Debit / Credit Card Last 4 Digits (Visa / Mastercard / RuPay)</label>
                <input
                  className="input-field mono"
                  maxLength={4}
                  placeholder="e.g. 4242"
                  value={cardLast4}
                  onChange={(e) => {
                    setCardLast4(e.target.value);
                    setErrors({});
                  }}
                />
                {errors.card && <p style={errorTextStyle}>{errors.card}</p>}
              </div>
            )}

            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "6px" }}>
              <button
                type="submit"
                className="primary-btn"
                disabled={loading}
                style={{ flex: 1, minWidth: "200px" }}
              >
                {loading ? "Verifying Payment…" : `Verify ₹${event.fee} & Generate QR Pass`}
              </button>

              <button
                type="button"
                onClick={simulateInstantPayment}
                disabled={loading}
                className="outline-btn"
                style={{ fontSize: "13px" }}
              >
                <ShieldCheck size={15} style={{ color: "#16a34a" }} /> Instant Test Pay ₹{event.fee}
              </button>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11.5px", color: "var(--text-muted)", justifyContent: "center" }}>
              <Lock size={12} /> Registration is confirmed only after ₹{event.fee} payment verification.
            </div>
          </form>
        </div>
      </div>
    );
  }

  // ── STEP 1: Participant Form + Dual Google Form Option ──
  return (
    <div style={{ maxWidth: "720px", margin: "0 auto", padding: "18px 12px 60px" }}>
      <Link
        href={`/events/${event.id}`}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "8px",
          color: "var(--text-muted)",
          fontSize: "14px",
          marginBottom: "18px",
        }}
      >
        <ArrowLeft size={16} /> Back to Event Details
      </Link>

      {/* Dual Registration Banner: In-Site + Google Form */}
      <div
        className="glass-card"
        style={{
          padding: "16px 20px",
          marginBottom: "18px",
          borderLeft: "4px solid #0ea5e9",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div>
          <div style={{ fontSize: "13px", fontWeight: 700, color: "var(--text-primary)" }}>
            Dual Registration: CampusHub Portal + Official Google Form
          </div>
          <p style={{ margin: "2px 0 0", fontSize: "12px", color: "var(--text-muted)" }}>
            Complete this form for your USN Verification, Rupee Payment &amp; QR Pass — we also sync with the Google Form.
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setShowEmbeddedForm(!showEmbeddedForm)}
            className="outline-btn"
            style={{ padding: "7px 12px", fontSize: "12px" }}
          >
            {showEmbeddedForm ? "Hide Embedded Form" : "Preview Google Form Here"}
          </button>
          <a
            href={event.formUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="primary-btn"
            style={{ padding: "7px 13px", fontSize: "12px" }}
          >
            Open Google Form <ExternalLink size={13} />
          </a>
        </div>
      </div>

      {showEmbeddedForm && (
        <div className="glass-card" style={{ padding: "14px", marginBottom: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
            <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--primary)" }}>
              Official Google Form Window ({event.title})
            </span>
            <a href={event.formUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: "12px", color: "var(--primary)", fontWeight: 600 }}>
              Open in New Tab ↗
            </a>
          </div>
          <iframe
            src={event.formUrl}
            title={`${event.title} Google Form`}
            style={{ width: "100%", height: "420px", border: "1px solid var(--border)", borderRadius: "10px", background: "#fff" }}
          />
        </div>
      )}

      <form onSubmit={handleDetailsContinue} noValidate style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
        {/* Header Card */}
        <div
          className="glass-card"
          style={{
            borderTop: "6px solid var(--primary)",
            padding: "28px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "10px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  padding: "4px 10px",
                  borderRadius: "999px",
                  background: "rgba(79, 70, 229, 0.14)",
                  color: "var(--primary)",
                }}
              >
                {event.category}
              </span>
              <span style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: 600 }}>
                {event.coeRef}
              </span>
            </div>

            <span
              style={{
                padding: "5px 12px",
                borderRadius: "999px",
                fontSize: "12px",
                fontWeight: 800,
                background: isPaidEvent ? "rgba(245, 158, 11, 0.14)" : "rgba(16, 185, 129, 0.14)",
                color: isPaidEvent ? "#d97706" : "#059669",
                border: `1px solid ${isPaidEvent ? "rgba(245, 158, 11, 0.35)" : "rgba(16, 185, 129, 0.35)"}`,
              }}
            >
              {isPaidEvent ? `Registration Fee: ₹${event.fee}` : "Free Registration (₹0)"}
            </span>
          </div>

          <h1 style={{ fontSize: "clamp(22px, 4vw, 30px)", fontWeight: 800, color: "var(--text-primary)", margin: "0 0 10px" }}>
            {event.title}
          </h1>

          <p style={{ fontSize: "14px", color: "var(--text-secondary)", lineHeight: 1.6, marginBottom: "16px" }}>
            {event.detailedDescription || event.description}
          </p>

          <div style={{ display: "flex", gap: "18px", flexWrap: "wrap", fontSize: "13px", color: "var(--text-muted)" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <Calendar size={14} style={{ color: "var(--primary)" }} /> {event.date}
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <MapPin size={14} style={{ color: "var(--primary)" }} /> {event.venue}
            </span>
          </div>
        </div>

        {/* Participant Name + USN */}
        <div className="glass-card" style={{ padding: "24px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "16px" }}>
          <div>
            <label style={questionLabelStyle}>
              Full Name <span style={{ color: "#ef4444" }}>*</span>
            </label>
            <input
              className="input-field"
              placeholder="e.g. Aryan Kumar"
              value={form.name}
              onChange={(e) => {
                setForm({ ...form, name: e.target.value });
                setErrors({ ...errors, name: "" });
              }}
              style={errors.name ? { borderColor: "#ef4444" } : {}}
            />
            {errors.name && <p style={errorTextStyle}>{errors.name}</p>}
          </div>

          <div>
            <label style={questionLabelStyle}>
              {openToExternal
                ? 'USN (All Colleges Welcome · e.g. 1CR... / 1MV...)'
                : 'USN (University Seat Number — CMRIT "CR" Required)'}{" "}
              <span style={{ color: "#ef4444" }}>*</span>
            </label>
            <input
              className="input-field mono"
              placeholder={openToExternal ? "e.g. 1CR23CS045 or 1MV23CS099" : "e.g. 1CR23CS045"}
              value={form.usn}
              onChange={(e) => {
                setForm({ ...form, usn: e.target.value.toUpperCase() });
                setErrors({ ...errors, usn: "" });
              }}
              style={errors.usn ? { borderColor: "#ef4444" } : {}}
            />
            {openToExternal && (
              <p style={{ color: "#0284c7", fontSize: "11.5px", marginTop: "6px", fontWeight: 600, display: "flex", alignItems: "center", gap: "5px" }}>
                <Globe size={12} /> Inter-College Open: External students (SMVIT MV, RVCE, etc.) can register here!
              </p>
            )}
            {!openToExternal && !errors.usn && form.usn.trim().length >= 3 && !isCmritUsn(form.usn) && (
              <p style={{ color: "#d97706", fontSize: "11.5px", marginTop: "6px", fontWeight: 600 }}>
                {isSmvitUsn(form.usn)
                  ? "SMVIT (MV) USN cannot register for internal CMRIT events (Open in SPARDHA'26 & Cultural)."
                  : "CMRIT USN must contain 'CR' (e.g. 1CR23CS045) for internal events."}
              </p>
            )}
            {errors.usn && <p style={errorTextStyle}>{errors.usn}</p>}
          </div>
        </div>

        {/* Email & Phone */}
        <div className="glass-card" style={{ padding: "24px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "16px" }}>
          <div>
            <label style={questionLabelStyle}>
              Email Address (for QR Pass) <span style={{ color: "#ef4444" }}>*</span>
            </label>
            <input
              className="input-field"
              type="email"
              placeholder="you@cmrit.ac.in"
              value={form.email}
              onChange={(e) => {
                setForm({ ...form, email: e.target.value });
                setErrors({ ...errors, email: "" });
              }}
              style={errors.email ? { borderColor: "#ef4444" } : {}}
            />
            {errors.email && <p style={errorTextStyle}>{errors.email}</p>}
          </div>

          <div>
            <label style={questionLabelStyle}>
              Mobile Number <span style={{ color: "#ef4444" }}>*</span>
            </label>
            <input
              className="input-field"
              placeholder="10-digit number (e.g. 9876543210)"
              value={form.phone}
              onChange={(e) => {
                setForm({ ...form, phone: e.target.value });
                setErrors({ ...errors, phone: "" });
              }}
              style={errors.phone ? { borderColor: "#ef4444" } : {}}
            />
            {errors.phone && <p style={errorTextStyle}>{errors.phone}</p>}
          </div>
        </div>

        {/* Department, Semester & College */}
        <div className="glass-card" style={{ padding: "24px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "16px" }}>
          <div>
            <label style={questionLabelStyle}>Department / Branch *</label>
            <select
              className="input-field"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              style={{ cursor: "pointer" }}
            >
              <option value="CSE">CSE</option>
              <option value="ISE">ISE</option>
              <option value="AIML">AIML / CSE-AIML</option>
              <option value="AI&DS">AI &amp; DS</option>
              <option value="ECE">ECE</option>
              <option value="EEE">EEE</option>
              <option value="MECH">Mechanical</option>
              <option value="MBA">MBA</option>
              <option value="MCA">MCA</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div>
            <label style={questionLabelStyle}>Semester *</label>
            <select
              className="input-field"
              value={form.semester}
              onChange={(e) => setForm({ ...form, semester: e.target.value })}
              style={{ cursor: "pointer" }}
            >
              {["1st Sem", "2nd Sem", "3rd Sem", "4th Sem", "5th Sem", "6th Sem", "7th Sem", "8th Sem", "PG (MBA/MCA)"].map(
                (s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                )
              )}
            </select>
          </div>

          <div>
            <label style={questionLabelStyle}>College / Institution *</label>
            <input
              className="input-field"
              value={form.college}
              onChange={(e) => {
                setForm({ ...form, college: e.target.value });
                setErrors({ ...errors, college: "" });
              }}
              style={errors.college ? { borderColor: "#ef4444" } : {}}
            />
            {errors.college && <p style={errorTextStyle}>{errors.college}</p>}
          </div>
        </div>

        {/* Team / Squad Roster (for Team Events) */}
        {isTeamEvent && (
          <div className="glass-card" style={{ padding: "24px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginBottom: "12px" }}>
              <div>
                <label style={{ ...questionLabelStyle, marginBottom: "2px", display: "flex", alignItems: "center", gap: "6px" }}>
                  <Users size={15} style={{ color: "var(--primary)" }} />
                  Team / Squad Details ({event.teamSize})
                </label>
                <p style={{ margin: 0, fontSize: "12px", color: "var(--text-muted)" }}>
                  Add your team name &amp; up to 3 teammates (or leave empty for solo entry).
                </p>
              </div>
              {teamMembers.length < 3 && (
                <button
                  type="button"
                  onClick={() => setTeamMembers((prev) => [...prev, { name: "", usn: "" }])}
                  className="outline-btn"
                  style={{ padding: "6px 12px", fontSize: "12px" }}
                >
                  <Plus size={13} /> Add Teammate
                </button>
              )}
            </div>

            <input
              className="input-field"
              placeholder="Team / Squad Name (e.g. ByteBuilders CMRIT)"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              style={{ marginBottom: teamMembers.length > 0 ? "12px" : 0 }}
            />

            {teamMembers.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {teamMembers.map((tm, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr auto",
                      gap: "8px",
                      alignItems: "center",
                    }}
                  >
                    <input
                      className="input-field"
                      placeholder={`Teammate ${idx + 2} Full Name`}
                      value={tm.name}
                      onChange={(e) =>
                        setTeamMembers((prev) =>
                          prev.map((m, i) => (i === idx ? { ...m, name: e.target.value } : m))
                        )
                      }
                    />
                    <input
                      className="input-field mono"
                      placeholder="Teammate USN"
                      value={tm.usn}
                      onChange={(e) =>
                        setTeamMembers((prev) =>
                          prev.map((m, i) => (i === idx ? { ...m, usn: e.target.value.toUpperCase() } : m))
                        )
                      }
                    />
                    <button
                      type="button"
                      onClick={() => setTeamMembers((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove teammate"
                      style={{
                        padding: "9px",
                        borderRadius: "9px",
                        border: "1px solid rgba(239, 68, 68, 0.35)",
                        background: "rgba(239, 68, 68, 0.1)",
                        color: "#ef4444",
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Event-Specific Question */}
        <div className="glass-card" style={{ padding: "24px" }}>
          <label style={questionLabelStyle}>
            {extraQuestion.label} <span style={{ color: "#ef4444" }}>*</span>
          </label>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "8px" }}>
            {extraQuestion.options.map((opt) => (
              <label
                key={opt}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  fontSize: "14px",
                  color: "var(--text-primary)",
                  cursor: "pointer",
                  padding: "8px 12px",
                  borderRadius: "10px",
                  background: form.eventSpecificAnswer === opt ? "rgba(79, 70, 229, 0.08)" : "var(--surface-alt)",
                  border: form.eventSpecificAnswer === opt ? "1px solid var(--primary)" : "1px solid transparent",
                }}
              >
                <input
                  type="radio"
                  name="eventSpecificAnswer"
                  value={opt}
                  checked={form.eventSpecificAnswer === opt}
                  onChange={(e) => {
                    setForm({ ...form, eventSpecificAnswer: e.target.value });
                    setErrors({ ...errors, eventSpecificAnswer: "" });
                  }}
                  style={{ accentColor: "var(--primary)" }}
                />
                {opt}
              </label>
            ))}
          </div>
          {errors.eventSpecificAnswer && <p style={errorTextStyle}>{errors.eventSpecificAnswer}</p>}
        </div>

        {/* Sync Google Form Toggle */}
        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            fontSize: "13px",
            color: "var(--text-secondary)",
            cursor: "pointer",
            padding: "4px 6px",
          }}
        >
          <input
            type="checkbox"
            checked={openGoogleFormOnSubmit}
            onChange={(e) => setOpenGoogleFormOnSubmit(e.target.checked)}
            style={{ accentColor: "var(--primary)" }}
          />
          <span>
            Also open the official <strong>Google Form</strong> in a new tab when proceeding (Dual Site + Google Form sync)
          </span>
        </label>

        {/* Submit / Proceed Bar */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
          <button
            type="submit"
            className="primary-btn"
            disabled={loading}
            style={{ padding: "14px 28px", fontSize: "15px", fontWeight: 700 }}
          >
            {loading ? (
              "Processing…"
            ) : isPaidEvent ? (
              <>
                Proceed to Pay ₹{event.fee} <ArrowRight size={16} />
              </>
            ) : (
              <>
                Complete Free Registration &amp; Get QR <ArrowRight size={16} />
              </>
            )}
          </button>

          <Link href={`/events/${event.id}`} style={{ fontSize: "14px", color: "var(--text-muted)" }}>
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}

const questionLabelStyle: React.CSSProperties = {
  fontSize: "14px",
  fontWeight: 700,
  color: "var(--text-primary)",
  marginBottom: "8px",
  display: "block",
};

const errorTextStyle: React.CSSProperties = {
  color: "#ef4444",
  fontSize: "12px",
  marginTop: "6px",
};

const pillGreen: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: "6px",
  background: "rgba(34, 197, 94, 0.12)",
  color: "#16a34a",
  padding: "7px 14px",
  borderRadius: "999px",
  fontSize: "12.5px",
  fontWeight: 700,
  border: "1px solid rgba(34, 197, 94, 0.25)",
};

const pillPrimary: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: "6px",
  background: "rgba(79, 70, 229, 0.1)",
  color: "var(--primary)",
  padding: "7px 14px",
  borderRadius: "999px",
  fontSize: "12.5px",
  fontWeight: 700,
  border: "1px solid rgba(79, 70, 229, 0.25)",
};

const pillOutline: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: "6px",
  background: "var(--surface-alt)",
  color: "var(--text-primary)",
  padding: "7px 14px",
  borderRadius: "999px",
  fontSize: "12.5px",
  fontWeight: 600,
  border: "1px solid var(--border)",
};
