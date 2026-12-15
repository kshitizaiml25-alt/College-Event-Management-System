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
  Pencil,
  Trash2,
  RotateCcw,
  MessageCircle,
  Mail,
  Lock,
  Unlock,
  AlertTriangle,
  Image as ImageIcon,
  Upload,
  RefreshCw,
  Volume2,
  VolumeX,
  Users,
  Flag,
  Award,
  Send,
  Printer,
  Star,
} from "lucide-react";
import type { EventFeedback, VolunteerEngagement } from "@/types/campus";
import {
  getUser,
  logoutUserServer,
  syncSessionFromServer,
  getRoleLabel,
  canRegisterForEvents,
  type AuthUser,
} from "@/lib/auth";
import {
  getRegistrations,
  findRegistrationsByQuery,
  findRegistrationByExactBarcode,
  scanTicketOnce,
  syncRegistrationsFromServer,
  removeRegistrationOnServer,
  type Registration,
} from "@/lib/registrations";
import {
  getAllEvents,
  syncEventsFromServer,
  createEventOnServer,
  updateEventOnServer,
  removeEventOnServer,
  resetEventsOnServer,
  getDefaultEventImage,
} from "@/lib/eventsStore";
import { isOpenToExternalColleges, OFFICIAL_WHATSAPP_GROUP_URL, type Event } from "@/data/events";
import { useToast } from "@/context/ToastContext";
import QrPass from "@/components/QrPass";
import MiniDatePicker from "@/components/MiniDatePicker";
import QrScannerPanel from "@/components/QrScannerPanel";
import CertificateModal from "@/components/CertificateModal";
import AttendanceReportModal from "@/components/AttendanceReportModal";
import { downloadEventIcs } from "@/lib/icsCalendar";

const EMPTY_EVENT_FORM = {
  title: "",
  category: "Technical",
  date: "",
  deadline: "",
  venue: "",
  organizer: "CMRIT Organizing Committee",
  department: "CSE",
  coeRef: "CoE Odd Sem · Custom",
  seats: "150",
  fee: "0",
  image: "",
  description: "",
  formUrl: "https://forms.gle/PYgY2chrFMb9uGPZ8",
  whatsappUrl: OFFICIAL_WHATSAPP_GROUP_URL,
  allowExternalColleges: false,
};

export default function DashboardPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [allEvents, setAllEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  const [activePass, setActivePass] = useState<Registration | null>(null);
  const [activeCert, setActiveCert] = useState<Registration | null>(null);
  const [showCoeSheet, setShowCoeSheet] = useState(false);
  const [waitlistCounts, setWaitlistCounts] = useState<Record<string, number>>({});
  const [feedbackStats, setFeedbackStats] = useState<Record<string, { avgRating: number; count: number }>>({});
  const [submittedFeedbackCodes, setSubmittedFeedbackCodes] = useState<string[]>([]);
  const [allFeedback, setAllFeedback] = useState<EventFeedback[]>([]);
  const [feedbackTargetReg, setFeedbackTargetReg] = useState<Registration | null>(null);
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState("");
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [verifyQuery, setVerifyQuery] = useState("");
  const [eventFilter, setEventFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState<"All" | "Verified" | "Pending">("All");
  const [deptFilter, setDeptFilter] = useState("All");
  const [paymentFilter, setPaymentFilter] = useState("All");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [syncing, setSyncing] = useState(false);

  // Admin Create / Edit Event form
  const [showEventForm, setShowEventForm] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [eventForm, setEventForm] = useState(EMPTY_EVENT_FORM);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [mailerStatus, setMailerStatus] = useState<{ senderEmail: string; liveEmailEnabled: boolean } | null>(null);
  const [recentScans, setRecentScans] = useState<
    { code: string; studentName?: string; usn?: string; eventTitle?: string; scannedAt?: string }[]
  >([]);
  const [ledgerStats, setLedgerStats] = useState<{ totalIssued: number; totalScanned: number } | null>(null);
  const [scanResult, setScanResult] = useState<{
    valid: boolean;
    alreadyScanned: boolean;
    message: string;
    studentName?: string;
    usn?: string;
    eventTitle?: string;
  } | null>(null);
  const [sendingPassId, setSendingPassId] = useState<string | null>(null);
  const [removingRegId, setRemovingRegId] = useState<string | null>(null);
  const [volunteers, setVolunteers] = useState<VolunteerEngagement[]>([]);
  const [myVolunteerDuty, setMyVolunteerDuty] = useState<VolunteerEngagement | null>(null);
  const [adminAssignTarget, setAdminAssignTarget] = useState<Record<string, string>>({});
  const [volunteerSelectedEventId, setVolunteerSelectedEventId] = useState("");
  const [assigningVolunteerEmail, setAssigningVolunteerEmail] = useState<string | null>(null);
  const [lockingVolunteerEmail, setLockingVolunteerEmail] = useState<string | null>(null);
  const [togglingEventStatusId, setTogglingEventStatusId] = useState<string | null>(null);
  const [announcementForm, setAnnouncementForm] = useState({
    eventTitle: "All",
    audience: "all" as "all" | "checked_in" | "pending",
    subject: "",
    message: "",
  });
  const [sendingAnnouncement, setSendingAnnouncement] = useState(false);

  function playScanTone(success: boolean) {
    if (!soundEnabled || typeof window === "undefined") return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = success ? [880, 1320] : [250, 185];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = success ? "sine" : "triangle";
        osc.frequency.value = freq;
        const start = ctx.currentTime + idx * 0.11;
        gain.gain.setValueAtTime(0.14, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.11);
      });
    } catch {
      // Ignore Web Audio blocks when autoplay policy forbids it
    }
  }

  function fetchRecentScans() {
    fetch("/api/verify-ticket", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.scans)) {
          setRecentScans(d.scans);
          if (d.stats) setLedgerStats(d.stats);
        }
      })
      .catch(() => {});
  }

  function fetchVolunteersData(role: string) {
    if (role !== "admin" && role !== "volunteer") return;
    fetch("/api/volunteers", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (!d) return;
        if (role === "admin" && Array.isArray(d.volunteers)) {
          setVolunteers(d.volunteers);
        }
        if (role === "volunteer" && "volunteer" in d) {
          const duty = (d.volunteer as VolunteerEngagement | null) || null;
          setMyVolunteerDuty(duty);
          if (duty?.assignedEventTitle) {
            setEventFilter(duty.assignedEventTitle);
          }
        }
      })
      .catch(() => {});
  }

  function fetchFeedbackData() {
    fetch("/api/feedback", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (!d) return;
        if (d.stats) setFeedbackStats(d.stats);
        if (Array.isArray(d.submittedCodes)) setSubmittedFeedbackCodes(d.submittedCodes);
        if (Array.isArray(d.feedback)) setAllFeedback(d.feedback);
      })
      .catch(() => {});
  }

  function refreshData() {
    setRegistrations(getRegistrations());
    setAllEvents(getAllEvents());
  }

  async function handleManualSync() {
    setSyncing(true);
    await Promise.all([syncEventsFromServer(), syncRegistrationsFromServer()]);
    fetchRecentScans();
    if (user) fetchVolunteersData(user.role);
    refreshData();
    setSyncing(false);
    showToast("Synced latest events, volunteers, registrations & gate scans.", "info");
  }

  useEffect(() => {
    let active = true;
    let pollTimer: number | null = null;
    const cached = getUser();
    if (cached) {
      setUser(cached);
      refreshData();
      setLoading(false);
    }

    syncSessionFromServer().then((serverUser) => {
      if (!active) return;
      if (!serverUser) {
        router.push("/login");
        return;
      }
      setUser(serverUser);
      setLoading(false);
      syncEventsFromServer().catch(() => {});
      syncRegistrationsFromServer().catch(() => {});
      if (serverUser.role === "admin") {
        fetch("/api/send-ticket")
          .then((res) => res.json())
          .then((d) =>
            setMailerStatus({ senderEmail: d.senderEmail, liveEmailEnabled: Boolean(d.liveEmailEnabled) })
          )
          .catch(() => {});
        fetch("/api/waitlist", { cache: "no-store" })
          .then((res) => (res.ok ? res.json() : null))
          .then((d) => {
            if (d && d.counts) setWaitlistCounts(d.counts);
          })
          .catch(() => {});
      }
      if (serverUser.role === "admin" || serverUser.role === "volunteer") {
        fetchRecentScans();
        fetchVolunteersData(serverUser.role);
      }
      fetchFeedbackData();

      // Live auto-sync across all portals (auto-unlocks student E-Certificates right after QR gate scan)
      pollTimer = window.setInterval(() => {
        syncRegistrationsFromServer().catch(() => {});
        syncEventsFromServer().catch(() => {});
        fetchFeedbackData();
        if (serverUser.role === "admin" || serverUser.role === "volunteer") {
          fetchVolunteersData(serverUser.role);
          fetchRecentScans();
        }
        if (serverUser.role === "admin") {
          fetch("/api/waitlist", { cache: "no-store" })
            .then((res) => (res.ok ? res.json() : null))
            .then((d) => {
              if (d && d.counts) setWaitlistCounts(d.counts);
            })
            .catch(() => {});
        }
      }, 12000);
    });

    const onSync = () => refreshData();
    window.addEventListener("campushub:registrations", onSync);
    window.addEventListener("campushub:events", onSync);
    return () => {
      active = false;
      if (pollTimer !== null) window.clearInterval(pollTimer);
      window.removeEventListener("campushub:registrations", onSync);
      window.removeEventListener("campushub:events", onSync);
    };
  }, [router]);

  async function handleLogout() {
    await logoutUserServer();
    router.push("/");
  }

  const myRegistrations = useMemo(() => {
    if (!user) return [];
    const matched = registrations.filter(
      (r) =>
        r.email.toLowerCase() === user.email.toLowerCase() ||
        (user.usn && r.usn && r.usn.toUpperCase() === user.usn.toUpperCase())
    );
    return matched.length > 0 ? matched : registrations;
  }, [registrations, user]);

  const departmentOptions = useMemo(() => {
    const depts = new Set<string>();
    registrations.forEach((r) => {
      if (r.department && r.department.trim()) depts.add(r.department.trim());
    });
    return Array.from(depts).sort();
  }, [registrations]);

  function getPaymentSourceCategory(r: Registration): "UPI" | "NetBanking" | "Debit / Credit Card" | "Free Entry" {
    if ((Number(r.feeAmount) || 0) <= 0 || r.paymentMethod === "Free Entry") {
      return "Free Entry";
    }
    const combined = `${r.paymentMethod || ""} ${r.paymentSource || ""}`.toLowerCase();
    if (combined.includes("upi")) return "UPI";
    if (combined.includes("netbanking")) return "NetBanking";
    return "Debit / Credit Card";
  }

  const directoryList = useMemo(() => {
    let base = verifyQuery.trim() ? findRegistrationsByQuery(verifyQuery) : registrations;
    if (eventFilter !== "All") {
      base = base.filter((r) => r.eventTitle === eventFilter);
    }
    if (statusFilter === "Verified") {
      base = base.filter((r) => Boolean(r.checkedIn));
    } else if (statusFilter === "Pending") {
      base = base.filter((r) => !r.checkedIn);
    }
    if (deptFilter !== "All") {
      base = base.filter((r) => (r.department || "").trim() === deptFilter);
    }
    if (paymentFilter !== "All") {
      base = base.filter((r) => getPaymentSourceCategory(r) === paymentFilter);
    }
    return base;
  }, [verifyQuery, eventFilter, statusFilter, deptFilter, paymentFilter, registrations]);

  const paymentBreakdown = useMemo(() => {
    const summary = {
      upi: { count: 0, amount: 0 },
      netBanking: { count: 0, amount: 0 },
      card: { count: 0, amount: 0 },
      free: { count: 0 },
    };
    registrations.forEach((r) => {
      const amt = Number(r.feeAmount) || 0;
      const bucket = getPaymentSourceCategory(r);
      if (bucket === "UPI") {
        summary.upi.count += 1;
        summary.upi.amount += amt;
      } else if (bucket === "NetBanking") {
        summary.netBanking.count += 1;
        summary.netBanking.amount += amt;
      } else if (bucket === "Debit / Credit Card") {
        summary.card.count += 1;
        summary.card.amount += amt;
      } else {
        summary.free.count += 1;
      }
    });
    return summary;
  }, [registrations]);

  const totalRevenueINR = useMemo(
    () => registrations.reduce((sum, r) => sum + (Number(r.feeAmount) || 0), 0),
    [registrations]
  );

  const checkedInCount = useMemo(
    () => registrations.filter((r) => r.checkedIn).length,
    [registrations]
  );

  const ongoingEvents = useMemo(
    () => allEvents.filter((ev) => ev.status !== "ended"),
    [allEvents]
  );

  const announcementRecipientsCount = useMemo(() => {
    const matched = registrations.filter((r) => {
      const matchEvent =
        announcementForm.eventTitle === "All" || r.eventTitle === announcementForm.eventTitle;
      if (!matchEvent) return false;
      if (announcementForm.audience === "checked_in") return Boolean(r.checkedIn);
      if (announcementForm.audience === "pending") return !r.checkedIn;
      return true;
    });
    return new Set(matched.map((r) => r.email.trim().toLowerCase()).filter(Boolean)).size;
  }, [registrations, announcementForm.eventTitle, announcementForm.audience]);

  async function handleSendAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    if (!announcementForm.subject.trim() || !announcementForm.message.trim()) {
      showToast("Enter both Subject and Announcement Message.", "error");
      return;
    }
    setSendingAnnouncement(true);
    try {
      const res = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(announcementForm),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.error || "Failed to dispatch announcement.", "error");
        return;
      }
      showToast(data.message || "Announcement emailed successfully!", "success");
      setAnnouncementForm((prev) => ({ ...prev, subject: "", message: "" }));
    } catch {
      showToast("Network error while sending announcement.", "error");
    } finally {
      setSendingAnnouncement(false);
    }
  }

  async function handleSubmitFeedback(e: React.FormEvent) {
    e.preventDefault();
    if (!feedbackTargetReg) return;
    const code = (feedbackTargetReg.registrationCode || feedbackTargetReg.confirmationId).toUpperCase();
    setSubmittingFeedback(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          registrationCode: code,
          rating: feedbackRating,
          comment: feedbackComment,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.error || "Could not submit feedback.", "error");
        return;
      }
      if (data.stats) setFeedbackStats(data.stats);
      if (Array.isArray(data.submittedCodes)) {
        setSubmittedFeedbackCodes(data.submittedCodes);
      } else {
        setSubmittedFeedbackCodes((prev) => Array.from(new Set([...prev, code])));
      }
      if (user?.role === "admin") fetchFeedbackData();
      showToast("Thank you! Your event feedback has been recorded.", "success");
      setFeedbackTargetReg(null);
      setFeedbackComment("");
      setFeedbackRating(5);
    } catch {
      showToast("Network error while submitting feedback.", "error");
    } finally {
      setSubmittingFeedback(false);
    }
  }

  async function handleOneTimeQrScan(rawInput: string, matchedReg?: Registration) {
    if (!user) return;
    if (user.role === "volunteer" && !myVolunteerDuty?.assignedEventId) {
      showToast("Choose or wait for Admin assignment to an ongoing event before scanning QR codes.", "warning");
      return;
    }
    let extractedCode = (matchedReg?.registrationCode || matchedReg?.confirmationId || rawInput).trim();

    if (!matchedReg && extractedCode.startsWith("{")) {
      try {
        const parsed = JSON.parse(extractedCode);
        if (parsed.code) extractedCode = String(parsed.code).trim();
      } catch {
        // leave as raw string if not valid JSON
      }
    }

    const rawCode = extractedCode.toUpperCase();
    if (!rawCode) {
      showToast("Scan a valid student QR code first.", "warning");
      return;
    }

    const foundReg = matchedReg || findRegistrationByExactBarcode(rawCode) || undefined;

    // Verify against server-side ledger + registered student records
    try {
      const res = await fetch("/api/verify-ticket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: rawCode,
          scannerEmail: user.email,
          studentName: foundReg?.name,
          usn: foundReg?.usn,
          eventTitle: foundReg?.eventTitle,
          isRegistered: Boolean(foundReg),
        }),
      });
      const data = await res.json();

      if (data.wrongEvent) {
        playScanTone(false);
        setScanResult({
          valid: false,
          alreadyScanned: false,
          message: data.message || "Wrong Event Gate — QR pass belongs to a different event.",
          studentName: foundReg?.name || data.record?.studentName,
          usn: foundReg?.usn || data.record?.usn,
          eventTitle: foundReg?.eventTitle || data.record?.eventTitle,
        });
        showToast("WRONG EVENT GATE: QR Pass was NOT consumed.", "error");
        return;
      }

      if (res.status === 404 || data.unregistered) {
        playScanTone(false);
        setScanResult({
          valid: false,
          alreadyScanned: false,
          message: data.message || `UNREGISTERED QR CODE — Student not registered for "${rawCode}".`,
        });
        showToast("UNREGISTERED QR: Student is not registered!", "error");
        return;
      }

      if (!res.ok || data.alreadyScanned || !data.valid) {
        playScanTone(false);
        if (foundReg && !foundReg.checkedIn) {
          scanTicketOnce(foundReg.id, user.email);
          refreshData();
        }
        syncRegistrationsFromServer().catch(() => {});
        fetchRecentScans();
        setScanResult({
          valid: false,
          alreadyScanned: true,
          message: data.message || "QR Code already scanned once — duplicate entry blocked!",
          studentName: foundReg?.name || data.record?.studentName,
          usn: foundReg?.usn || data.record?.usn,
          eventTitle: foundReg?.eventTitle || data.record?.eventTitle,
        });
        showToast("BLOCKED: This QR Code was already scanned once!", "error");
        return;
      }

      // First valid scan of registered student's QR: mark verified permanently
      playScanTone(true);
      if (foundReg) {
        scanTicketOnce(foundReg.id, user.email);
        refreshData();
      }
      syncRegistrationsFromServer().catch(() => {});
      fetchRecentScans();
      setScanResult({
        valid: true,
        alreadyScanned: false,
        message: data.message,
        studentName: foundReg?.name || data.record?.studentName,
        usn: foundReg?.usn || data.record?.usn,
        eventTitle: foundReg?.eventTitle || data.record?.eventTitle,
      });
      showToast(`QR Verified! Admitted ${foundReg?.name || data.record?.studentName || rawCode}`, "success");
    } catch {
      const localRes = scanTicketOnce(rawCode, user.email);
      playScanTone(localRes.valid);
      refreshData();
      setScanResult({
        valid: localRes.valid,
        alreadyScanned: localRes.alreadyScanned,
        message: localRes.message,
        studentName: localRes.registration?.name,
        usn: localRes.registration?.usn,
        eventTitle: localRes.registration?.eventTitle,
      });
      showToast(localRes.message, localRes.valid ? "success" : "error");
    }
  }

  async function handleSendBarcodeEmail(r: Registration) {
    setSendingPassId(r.id);
    try {
      const matchedEvent = allEvents.find((e) => e.id === r.eventId);
      const res = await fetch("/api/send-ticket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName: r.name,
          studentUsn: r.usn,
          studentEmail: r.email,
          department: `${r.department || "CMRIT"} (${r.semester || ""})`,
          eventTitle: r.eventTitle,
          eventDate: r.eventDate,
          eventVenue: r.eventVenue,
          eventCategory: r.eventCategory,
          confirmationId: r.registrationCode || r.confirmationId,
          college: r.college,
          year: r.eventSpecificAnswer || r.year,
          feeAmount: r.feeAmount ?? 0,
          paymentMethod: r.paymentMethod || "Free Entry",
          transactionId: r.transactionId || r.confirmationId,
          whatsappUrl: r.whatsappUrl || matchedEvent?.whatsappUrl || OFFICIAL_WHATSAPP_GROUP_URL,
        }),
      });
      const data = await res.json();
      if (data.emailSent) {
        showToast(`Single-use QR Code emailed from ${data.sender || "kshitijaman1235@gmail.com"} to ${r.email}`, "success");
      } else {
        showToast(`QR pass ready for ${r.email} (add Gmail App Password in .env.local to send live)`, "info");
      }
    } catch {
      showToast("Failed to dispatch QR code email.", "error");
    } finally {
      setSendingPassId(null);
    }
  }

  function startCreateEvent() {
    setEditingEventId(null);
    setEventForm(EMPTY_EVENT_FORM);
    setShowEventForm(true);
  }

  function startEditEvent(ev: Event) {
    setEditingEventId(ev.id);
    setEventForm({
      title: ev.title,
      category: ev.category,
      date: ev.date,
      deadline: ev.deadline,
      venue: ev.venue,
      organizer: ev.organizer,
      department: ev.department,
      coeRef: ev.coeRef,
      seats: String(ev.seats),
      fee: String(ev.fee),
      image: ev.image || "",
      description: ev.description,
      formUrl: ev.formUrl,
      whatsappUrl: ev.whatsappUrl || OFFICIAL_WHATSAPP_GROUP_URL,
      allowExternalColleges: isOpenToExternalColleges(ev),
    });
    setShowEventForm(true);
  }

  function handleAdminImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        const maxW = 900;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          setUploadingImage(false);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL("image/jpeg", 0.8);
        try {
          const res = await fetch("/api/upload", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ dataUrl: compressed }),
          });
          const data = await res.json();
          if (res.ok && data.success && data.url) {
            setEventForm((prev) => ({ ...prev, image: String(data.url) }));
            showToast("Event picture uploaded & synced across devices!", "success");
          } else {
            setEventForm((prev) => ({ ...prev, image: compressed }));
            showToast("Event picture loaded locally.", "info");
          }
        } catch {
          setEventForm((prev) => ({ ...prev, image: compressed }));
          showToast("Event picture loaded locally.", "info");
        } finally {
          setUploadingImage(false);
        }
      };
      img.onerror = () => {
        setUploadingImage(false);
        showToast("Could not read selected image.", "error");
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  async function handleSaveEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!eventForm.title.trim() || !eventForm.date.trim() || !eventForm.venue.trim()) {
      showToast("Please fill Event Title, Date, and Venue.", "error");
      return;
    }

    const resolvedImage = eventForm.image.trim() || getDefaultEventImage(eventForm.category);

    const payload = {
      title: eventForm.title.trim(),
      category: eventForm.category,
      date: eventForm.date.trim(),
      deadline: eventForm.deadline.trim() || eventForm.date.trim(),
      venue: eventForm.venue.trim(),
      organizer: eventForm.organizer.trim() || "CMRIT Organizing Committee",
      department: eventForm.department.trim() || "CSE",
      coeRef: eventForm.coeRef.trim() || "CoE Odd Sem · Custom",
      seats: Number(eventForm.seats) || 120,
      fee: Number(eventForm.fee) || 0,
      image: resolvedImage,
      description: eventForm.description.trim() || "Official CMRIT campus event.",
      detailedDescription:
        eventForm.description.trim() || "Official CMRIT department/club event managed via Admin Console.",
      formUrl: eventForm.formUrl.trim() || "https://forms.gle/PYgY2chrFMb9uGPZ8",
      whatsappUrl: eventForm.whatsappUrl.trim() || OFFICIAL_WHATSAPP_GROUP_URL,
      allowExternalColleges: eventForm.allowExternalColleges,
      tags: [
        eventForm.category,
        eventForm.department,
        eventForm.allowExternalColleges ? "All Colleges Open" : "CMRIT Only",
      ],
    };

    if (editingEventId) {
      const res = await updateEventOnServer(editingEventId, payload);
      if (!res.success) {
        showToast(res.error || "Failed to update event.", "error");
        return;
      }
      showToast(`Updated "${payload.title}" across all devices!`, "success");
    } else {
      const res = await createEventOnServer(payload);
      if (!res.success) {
        showToast(res.error || "Failed to publish event.", "error");
        return;
      }
      showToast(`Published "${payload.title}" to Events Directory!`, "success");
    }

    setShowEventForm(false);
    setEditingEventId(null);
    setEventForm(EMPTY_EVENT_FORM);
    refreshData();
  }

  async function handleRemoveEvent(ev: Event) {
    const res = await removeEventOnServer(ev.id);
    if (!res.success) {
      showToast(res.error || "Failed to remove event.", "error");
      return;
    }
    showToast(`Removed event "${ev.title}".`, "warning");
    refreshData();
  }

  async function handleResetEvents() {
    const res = await resetEventsOnServer();
    if (!res.success) {
      showToast(res.error || "Failed to restore default events.", "error");
      return;
    }
    showToast("Restored all default CMRIT CoE events.", "info");
    refreshData();
  }

  async function handleRemoveRegistration(r: Registration) {
    setRemovingRegId(r.id);
    const res = await removeRegistrationOnServer(r.id);
    setRemovingRegId(null);
    if (!res.success) {
      showToast(res.error || "Could not remove registration.", "error");
      return;
    }
    fetchRecentScans();
    refreshData();
    showToast(`Removed registration for ${r.name} and released seat.`, "warning");
  }

  async function handleToggleEventStatus(ev: Event) {
    const nextStatus = ev.status === "ended" ? "ongoing" : "ended";
    setTogglingEventStatusId(ev.id);
    const res = await updateEventOnServer(ev.id, { status: nextStatus });
    setTogglingEventStatusId(null);
    if (!res.success) {
      showToast(res.error || "Failed to update event status.", "error");
      return;
    }
    refreshData();
    if (user) fetchVolunteersData(user.role);
    showToast(
      nextStatus === "ended"
        ? `Marked "${ev.title}" as ended and unlocked its assigned volunteers.`
        : `Reopened "${ev.title}" as ongoing.`,
      nextStatus === "ended" ? "info" : "success"
    );
  }

  async function handleAssignVolunteer(volunteerEmail: string, eventId: string) {
    if (!eventId) {
      showToast("Select an ongoing event first.", "warning");
      return;
    }
    setAssigningVolunteerEmail(volunteerEmail);
    try {
      const res = await fetch("/api/volunteers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ volunteerEmail, eventId }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.error || "Could not assign volunteer.", "error");
        if (user) fetchVolunteersData(user.role);
        return;
      }
      if (user?.role === "volunteer") {
        setMyVolunteerDuty(data.volunteer || null);
        if (data.volunteer?.assignedEventTitle) {
          setEventFilter(data.volunteer.assignedEventTitle);
        }
        showToast(`Locked into "${data.volunteer?.assignedEventTitle}" until event ends.`, "success");
      } else {
        fetchVolunteersData("admin");
        showToast(`Engaged volunteer in "${data.volunteer?.assignedEventTitle}".`, "success");
      }
    } catch {
      showToast("Network error while assigning volunteer.", "error");
    } finally {
      setAssigningVolunteerEmail(null);
    }
  }

  async function handleToggleVolunteerLock(v: VolunteerEngagement) {
    const currentlyLocked = v.locked ?? Boolean(v.assignedEventId);
    const nextLocked = !currentlyLocked;
    setLockingVolunteerEmail(v.email);
    try {
      const res = await fetch("/api/volunteers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ volunteerEmail: v.email, locked: nextLocked }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.error || "Could not update volunteer lock.", "error");
        return;
      }
      fetchVolunteersData("admin");
      showToast(
        nextLocked
          ? `Locked ${v.firstName} ${v.lastName}${v.assignedEventTitle ? ` to "${v.assignedEventTitle}"` : ""}.`
          : `Unlocked ${v.firstName} ${v.lastName} — event can now be changed.`,
        nextLocked ? "info" : "success"
      );
    } catch {
      showToast("Network error while updating volunteer lock.", "error");
    } finally {
      setLockingVolunteerEmail(null);
    }
  }

  function exportCsv() {
    if (directoryList.length === 0) {
      showToast("No registrations match the current filters to export.", "warning");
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
      "Team",
      "Fee (INR)",
      "Payment Method",
      "Payment Source",
      "Transaction ID",
      "Checked In",
    ];
    const rows = directoryList.map((r) => [
      r.registrationCode || r.confirmationId,
      r.usn || "N/A",
      r.name,
      r.email,
      r.phone,
      r.department || "",
      r.semester || "",
      r.eventTitle,
      r.teamName
        ? `${r.teamName}${r.teamMembers?.length ? ` (${r.teamMembers.map((m) => `${m.name}:${m.usn}`).join("; ")})` : ""}`
        : "",
      r.feeAmount ?? 0,
      r.paymentMethod || "Free Entry",
      r.paymentSource || r.paymentMethod || "Free Entry",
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
    showToast(`Exported ${directoryList.length} registration(s) to CSV!`, "success");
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
  const generalEligibility = canRegisterForEvents(user);

  return (
    <section className="section-padding" style={{ minHeight: "calc(100vh - 72px)" }}>
      <div className="container">
        {/* Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: "28px",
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

        {/* Non-CMRIT External Student Eligibility Notice */}
        {!generalEligibility.allowed && (
          <div
            className="glass-card"
            style={{
              padding: "16px 20px",
              marginBottom: "28px",
              borderLeft: "4px solid #0284c7",
              background: "rgba(14, 165, 233, 0.08)",
            }}
          >
            <div style={{ fontWeight: 800, color: "#0284c7", fontSize: "14px", marginBottom: "4px" }}>
              External College Student · SPARDHA&apos;26 &amp; Cultural Fests Unlocked
            </div>
            <p style={{ margin: 0, fontSize: "13px", color: "var(--text-secondary)" }}>
              {generalEligibility.reason}
            </p>
          </div>
        )}

        {/* Stats Row */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))",
            gap: "16px",
            marginBottom: "32px",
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
              <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>Live Campus Events</div>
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

        {/* ── ADMIN PAYMENT SOURCES SUMMARY (UPI · NETBANKING · CARD · FREE) ── */}
        {isAdmin && (
          <div
            className="glass-card"
            style={{
              padding: "16px 20px",
              marginBottom: "28px",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
              gap: "12px",
              alignItems: "center",
            }}
          >
            <div>
              <div style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: "var(--text-muted)", letterSpacing: "0.04em" }}>
                UPI Collections
              </div>
              <div style={{ fontSize: "18px", fontWeight: 800, color: "#16a34a" }}>
                ₹{paymentBreakdown.upi.amount}{" "}
                <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-muted)" }}>
                  ({paymentBreakdown.upi.count} student{paymentBreakdown.upi.count === 1 ? "" : "s"})
                </span>
              </div>
            </div>
            <div>
              <div style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: "var(--text-muted)", letterSpacing: "0.04em" }}>
                NetBanking
              </div>
              <div style={{ fontSize: "18px", fontWeight: 800, color: "#0284c7" }}>
                ₹{paymentBreakdown.netBanking.amount}{" "}
                <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-muted)" }}>
                  ({paymentBreakdown.netBanking.count} student{paymentBreakdown.netBanking.count === 1 ? "" : "s"})
                </span>
              </div>
            </div>
            <div>
              <div style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: "var(--text-muted)", letterSpacing: "0.04em" }}>
                Debit / Credit Card
              </div>
              <div style={{ fontSize: "18px", fontWeight: 800, color: "var(--primary)" }}>
                ₹{paymentBreakdown.card.amount}{" "}
                <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-muted)" }}>
                  ({paymentBreakdown.card.count} student{paymentBreakdown.card.count === 1 ? "" : "s"})
                </span>
              </div>
            </div>
            <div>
              <div style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: "var(--text-muted)", letterSpacing: "0.04em" }}>
                Free Entry Passes
              </div>
              <div style={{ fontSize: "18px", fontWeight: 800, color: "var(--text-primary)" }}>
                ₹0{" "}
                <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-muted)" }}>
                  ({paymentBreakdown.free.count} student{paymentBreakdown.free.count === 1 ? "" : "s"})
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ── ADMIN EVENT STUDIO (ADD · EDIT · REMOVE) ── */}
        {isAdmin && (
          <div className="glass-card" style={{ padding: "24px", marginBottom: "34px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "18px" }}>
              <div>
                <h2 style={{ margin: "0 0 4px", fontSize: "18px", fontWeight: 800, color: "var(--text-primary)" }}>
                  Admin Event Management (Add, Edit &amp; Remove Events)
                </h2>
                <p className="muted" style={{ margin: 0, fontSize: "13px" }}>
                  Full control over CMRIT events, dates (via calendar picker), WhatsApp invites, fees, and external college access.
                </p>
              </div>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => setShowCoeSheet(true)}
                  className="outline-btn"
                  style={{ fontSize: "12.5px", padding: "8px 13px" }}
                >
                  <Printer size={14} /> Print CoE Sheet
                </button>
                <button type="button" onClick={exportCsv} className="outline-btn" style={{ fontSize: "12.5px", padding: "8px 13px" }}>
                  <Download size={14} /> Export CSV
                </button>
                <button type="button" onClick={handleResetEvents} className="outline-btn" style={{ fontSize: "12.5px", padding: "8px 13px" }}>
                  <RotateCcw size={14} /> Restore Defaults
                </button>
                <button
                  type="button"
                  onClick={() => (showEventForm ? setShowEventForm(false) : startCreateEvent())}
                  className="primary-btn"
                  style={{ fontSize: "13px", padding: "9px 15px" }}
                >
                  <PlusCircle size={15} /> {showEventForm ? "Close Form" : "Add New Event"}
                </button>
              </div>
            </div>

            {mailerStatus && (
              <div
                style={{
                  padding: "12px 16px",
                  marginBottom: "18px",
                  borderRadius: "12px",
                  background: mailerStatus.liveEmailEnabled ? "rgba(22, 163, 74, 0.1)" : "rgba(245, 158, 11, 0.1)",
                  border: `1px solid ${mailerStatus.liveEmailEnabled ? "rgba(22, 163, 74, 0.3)" : "rgba(245, 158, 11, 0.35)"}`,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "10px",
                  fontSize: "12.5px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--text-primary)" }}>
                  <Mail size={15} style={{ color: mailerStatus.liveEmailEnabled ? "#16a34a" : "#d97706" }} />
                  <span>
                    Official Student Confirmation Sender:{" "}
                    <strong className="mono">{mailerStatus.senderEmail}</strong>
                  </span>
                </div>
                <span style={{ fontWeight: 700, color: mailerStatus.liveEmailEnabled ? "#16a34a" : "#d97706" }}>
                  {mailerStatus.liveEmailEnabled
                    ? "✓ Live Gmail SMTP Active"
                    : "Pending Gmail App Password (paste SMTP_PASS in .env.local & restart)"}
                </span>
              </div>
            )}

            {/* Add / Edit Event Form */}
            {showEventForm && (
              <form
                onSubmit={handleSaveEvent}
                style={{
                  padding: "20px",
                  marginBottom: "22px",
                  borderRadius: "14px",
                  background: "var(--surface-alt)",
                  border: "1px solid var(--border-subtle)",
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                  gap: "14px",
                }}
              >
                <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 800, color: "var(--primary)" }}>
                    {editingEventId ? "Edit Existing Event" : "Create New Event"}
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setShowEventForm(false);
                      setEditingEventId(null);
                    }}
                    style={{ background: "none", border: "none", color: "var(--text-muted)" }}
                  >
                    <X size={16} />
                  </button>
                </div>

                <div>
                  <label style={miniLabelStyle}>Event Title *</label>
                  <input
                    className="input-field"
                    placeholder="e.g. SPARDHA'26 Cricket Finals"
                    value={eventForm.title}
                    onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                  />
                </div>

                <div>
                  <label style={miniLabelStyle}>Category</label>
                  <select
                    className="input-field"
                    value={eventForm.category}
                    onChange={(e) => setEventForm({ ...eventForm, category: e.target.value })}
                  >
                    <option value="Technical">Technical</option>
                    <option value="Cultural">Cultural</option>
                    <option value="Workshop">Workshop</option>
                    <option value="Sports">Sports</option>
                  </select>
                </div>

                <MiniDatePicker
                  label="Event Date * (Click calendar icon)"
                  value={eventForm.date}
                  onChange={(val) => setEventForm({ ...eventForm, date: val })}
                  placeholder="Pick Event Date"
                />

                <MiniDatePicker
                  label="Registration Deadline (Calendar)"
                  value={eventForm.deadline}
                  onChange={(val) => setEventForm({ ...eventForm, deadline: val })}
                  placeholder="Pick Deadline Date"
                />

                <div>
                  <label style={miniLabelStyle}>Venue *</label>
                  <input
                    className="input-field"
                    placeholder="e.g. CMRIT Main Auditorium"
                    value={eventForm.venue}
                    onChange={(e) => setEventForm({ ...eventForm, venue: e.target.value })}
                  />
                </div>

                <div>
                  <label style={miniLabelStyle}>Entry Fee in Rupees (₹)</label>
                  <input
                    className="input-field"
                    type="number"
                    min={0}
                    value={eventForm.fee}
                    onChange={(e) => setEventForm({ ...eventForm, fee: e.target.value })}
                  />
                </div>

                <div>
                  <label style={miniLabelStyle}>Total Seats</label>
                  <input
                    className="input-field"
                    type="number"
                    min={10}
                    value={eventForm.seats}
                    onChange={(e) => setEventForm({ ...eventForm, seats: e.target.value })}
                  />
                </div>

                <div>
                  <label style={miniLabelStyle}>Department / Club</label>
                  <input
                    className="input-field"
                    value={eventForm.department}
                    onChange={(e) => setEventForm({ ...eventForm, department: e.target.value })}
                  />
                </div>

                <div>
                  <label style={miniLabelStyle}>Google Form URL</label>
                  <input
                    className="input-field"
                    value={eventForm.formUrl}
                    onChange={(e) => setEventForm({ ...eventForm, formUrl: e.target.value })}
                  />
                </div>

                <div>
                  <label style={miniLabelStyle}>WhatsApp Group Invite Link</label>
                  <input
                    className="input-field"
                    placeholder="https://chat.whatsapp.com/..."
                    value={eventForm.whatsappUrl}
                    onChange={(e) => setEventForm({ ...eventForm, whatsappUrl: e.target.value })}
                  />
                </div>

                {/* Event Picture Upload / URL / Automatic Category Fallback */}
                <div
                  style={{
                    gridColumn: "1 / -1",
                    padding: "14px",
                    borderRadius: "12px",
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                  }}
                >
                  <label style={miniLabelStyle}>
                    <ImageIcon size={13} style={{ display: "inline", marginRight: "5px", verticalAlign: "-2px" }} />
                    Event Picture (Optional — leaves empty to auto-pick a {eventForm.category} picture)
                  </label>
                  <div style={{ display: "flex", gap: "14px", alignItems: "center", flexWrap: "wrap", marginTop: "8px" }}>
                    <img
                      src={eventForm.image.trim() || getDefaultEventImage(eventForm.category)}
                      alt="Event thumbnail preview"
                      style={{
                        width: "108px",
                        height: "68px",
                        objectFit: "cover",
                        borderRadius: "10px",
                        border: "1px solid var(--border)",
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ flex: 1, minWidth: "220px", display: "flex", flexDirection: "column", gap: "8px" }}>
                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        <label
                          className="outline-btn"
                          style={{ padding: "7px 12px", fontSize: "12px", cursor: "pointer" }}
                        >
                          <Upload size={13} /> {uploadingImage ? "Uploading…" : "Upload Picture"}
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleAdminImageUpload}
                            disabled={uploadingImage}
                            style={{ display: "none" }}
                          />
                        </label>
                        {eventForm.image && (
                          <button
                            type="button"
                            onClick={() => setEventForm({ ...eventForm, image: "" })}
                            className="outline-btn"
                            style={{ padding: "7px 12px", fontSize: "12px" }}
                          >
                            <RotateCcw size={12} /> Reset to Auto Picture
                          </button>
                        )}
                      </div>
                      <input
                        className="input-field"
                        placeholder="Or paste custom image URL (leave blank for automatic picture)"
                        value={eventForm.image}
                        onChange={(e) => setEventForm({ ...eventForm, image: e.target.value })}
                        style={{ fontSize: "12.5px", padding: "8px 12px" }}
                      />
                    </div>
                  </div>
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={miniLabelStyle}>Description</label>
                  <input
                    className="input-field"
                    placeholder="Brief description shown on event cards"
                    value={eventForm.description}
                    onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                  />
                </div>

                <label
                  style={{
                    gridColumn: "1 / -1",
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    fontSize: "13px",
                    fontWeight: 600,
                    color: "var(--text-primary)",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={eventForm.allowExternalColleges}
                    onChange={(e) => setEventForm({ ...eventForm, allowExternalColleges: e.target.checked })}
                    style={{ accentColor: "var(--primary)" }}
                  />
                  Allow students from external colleges (SMVIT MV, RVCE, etc.) to register (Recommended for Sports &amp; Cultural events)
                </label>

                <div style={{ gridColumn: "1 / -1", display: "flex", gap: "10px" }}>
                  <button type="submit" className="primary-btn" style={{ padding: "10px 22px", fontSize: "13.5px" }}>
                    {editingEventId ? "Save Changes" : "Publish Event"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowEventForm(false);
                      setEditingEventId(null);
                    }}
                    className="outline-btn"
                    style={{ padding: "10px 18px", fontSize: "13.5px" }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {/* Admin Event Directory with Turnout Bars, End Event, Edit & Remove */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {allEvents.map((ev) => {
                const evRegs = registrations.filter(
                  (r) => r.eventId === ev.id || r.eventTitle === ev.title
                );
                const regCount = Math.max(Number(ev.registered) || 0, evRegs.length);
                const checkedCount = evRegs.filter((r) => Boolean(r.checkedIn)).length;
                const seatPct = ev.seats > 0 ? Math.min(100, Math.round((regCount / ev.seats) * 100)) : 0;
                const turnoutDenom = Math.max(regCount, evRegs.length);
                const turnoutPct = turnoutDenom > 0 ? Math.min(100, Math.round((checkedCount / turnoutDenom) * 100)) : 0;

                return (
                <div
                  key={ev.id}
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
                  <div style={{ flex: 1, minWidth: "250px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "3px" }}>
                      <strong style={{ fontSize: "14px", color: "var(--text-primary)" }}>{ev.title}</strong>
                      <span style={{ fontSize: "11px", fontWeight: 700, padding: "2px 8px", borderRadius: "999px", background: "rgba(79, 70, 229, 0.14)", color: "var(--primary)" }}>
                        {ev.category}
                      </span>
                      <span style={{ fontSize: "11px", fontWeight: 700, color: ev.fee > 0 ? "#d97706" : "#16a34a" }}>
                        {ev.fee > 0 ? `₹${ev.fee}` : "Free"}
                      </span>
                      {isOpenToExternalColleges(ev) && (
                        <span style={{ fontSize: "10.5px", fontWeight: 700, color: "#0284c7" }}>
                          • Inter-College Open
                        </span>
                      )}
                      <span
                        style={{
                          fontSize: "10.5px",
                          fontWeight: 800,
                          padding: "2px 8px",
                          borderRadius: "999px",
                          background: ev.status === "ended" ? "rgba(100, 116, 139, 0.16)" : "rgba(22, 163, 74, 0.14)",
                          color: ev.status === "ended" ? "#64748b" : "#16a34a",
                        }}
                      >
                        {ev.status === "ended" ? "Ended" : "Ongoing"}
                      </span>
                      {(waitlistCounts[ev.id] || 0) > 0 && (
                        <span
                          style={{
                            fontSize: "10.5px",
                            fontWeight: 800,
                            padding: "2px 8px",
                            borderRadius: "999px",
                            background: "rgba(245, 158, 11, 0.16)",
                            color: "#d97706",
                          }}
                        >
                          {waitlistCounts[ev.id]} on Waitlist
                        </span>
                      )}
                      {feedbackStats[ev.id] && (
                        <span
                          style={{
                            fontSize: "10.5px",
                            fontWeight: 800,
                            padding: "2px 8px",
                            borderRadius: "999px",
                            background: "rgba(234, 179, 8, 0.16)",
                            color: "#b45309",
                          }}
                        >
                          ★ {feedbackStats[ev.id].avgRating} ({feedbackStats[ev.id].count})
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "8px" }}>
                      {ev.date} · {ev.venue}
                    </div>

                    {/* Seat Utilization & Gate Turnout Bars */}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "10px", maxWidth: "460px" }}>
                      <div>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "3px" }}>
                          <span>Seats Filled</span>
                          <span>{regCount}/{ev.seats} ({seatPct}%)</span>
                        </div>
                        <div style={{ height: "6px", borderRadius: "999px", background: "var(--border)", overflow: "hidden" }}>
                          <div
                            style={{
                              width: `${seatPct}%`,
                              height: "100%",
                              background: seatPct >= 90 ? "#ef4444" : seatPct >= 70 ? "#f59e0b" : "var(--primary)",
                              borderRadius: "999px",
                            }}
                          />
                        </div>
                      </div>
                      <div>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "3px" }}>
                          <span>Gate Check-in Turnout</span>
                          <span style={{ color: "#16a34a" }}>{checkedCount} verified ({turnoutPct}%)</span>
                        </div>
                        <div style={{ height: "6px", borderRadius: "999px", background: "var(--border)", overflow: "hidden" }}>
                          <div
                            style={{
                              width: `${turnoutPct}%`,
                              height: "100%",
                              background: "#16a34a",
                              borderRadius: "999px",
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      onClick={() => handleToggleEventStatus(ev)}
                      disabled={togglingEventStatusId === ev.id}
                      className="outline-btn"
                      style={{
                        padding: "6px 12px",
                        fontSize: "12px",
                        color: ev.status === "ended" ? "#16a34a" : "#d97706",
                        borderColor: ev.status === "ended" ? "rgba(22, 163, 74, 0.35)" : "rgba(245, 158, 11, 0.4)",
                      }}
                      title={
                        ev.status === "ended"
                          ? "Reopen event as ongoing"
                          : "Mark event ended and unlock assigned volunteers"
                      }
                    >
                      <Flag size={13} />{" "}
                      {togglingEventStatusId === ev.id
                        ? "Updating…"
                        : ev.status === "ended"
                        ? "Reopen"
                        : "End Event"}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEditEvent(ev)}
                      className="outline-btn"
                      style={{ padding: "6px 12px", fontSize: "12px" }}
                    >
                      <Pencil size={13} /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveEvent(ev)}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        padding: "6px 12px",
                        borderRadius: "9px",
                        border: "1px solid rgba(239, 68, 68, 0.35)",
                        background: "rgba(239, 68, 68, 0.1)",
                        color: "#ef4444",
                        fontSize: "12px",
                        fontWeight: 700,
                      }}
                    >
                      <Trash2 size={13} /> Remove
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── ADMIN VOLUNTEER ENGAGEMENT & LIVE PRESENCE MONITOR ── */}
        {isAdmin && (
          <div className="glass-card" style={{ padding: "24px", marginBottom: "34px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "16px" }}>
              <div>
                <h2 style={{ margin: "0 0 4px", fontSize: "18px", fontWeight: 800, color: "var(--text-primary)", display: "flex", alignItems: "center", gap: "8px" }}>
                  <Users size={19} style={{ color: "var(--primary)" }} />
                  Engaged Volunteers &amp; Live Console Activity
                </h2>
                <p className="muted" style={{ margin: 0, fontSize: "13px" }}>
                  See which volunteers are logged into their console, which event they are engaged in (locked until event ends), or assign unassigned volunteers to an ongoing event.
                </p>
              </div>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                <span
                  style={{
                    fontSize: "11.5px",
                    fontWeight: 700,
                    padding: "5px 10px",
                    borderRadius: "999px",
                    background: "rgba(22, 163, 74, 0.12)",
                    color: "#16a34a",
                  }}
                >
                  {volunteers.filter((v) => v.loggedIn).length} Logged In Now
                </span>
                <span
                  style={{
                    fontSize: "11.5px",
                    fontWeight: 700,
                    padding: "5px 10px",
                    borderRadius: "999px",
                    background: "rgba(79, 70, 229, 0.12)",
                    color: "var(--primary)",
                  }}
                >
                  {volunteers.filter((v) => Boolean(v.assignedEventId)).length} Engaged in Events
                </span>
              </div>
            </div>

            {volunteers.length === 0 ? (
              <div style={{ padding: "24px", textAlign: "center", borderRadius: "12px", background: "var(--surface-alt)", border: "1px dashed var(--border)" }}>
                <p className="muted" style={{ margin: 0, fontSize: "13px" }}>
                  No volunteer accounts found yet. Volunteers appear here automatically as soon as they sign up or log in.
                </p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {volunteers.map((v) => {
                  const defaultChoice =
                    adminAssignTarget[v.email] ?? v.assignedEventId ?? (ongoingEvents[0]?.id || "");
                  const isBusy = assigningVolunteerEmail === v.email;
                  const isLockBusy = lockingVolunteerEmail === v.email;
                  const isLocked = v.locked ?? Boolean(v.assignedEventId);
                  return (
                    <div
                      key={v.email}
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
                          <strong style={{ fontSize: "14.5px", color: "var(--text-primary)" }}>
                            {v.firstName} {v.lastName}
                          </strong>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 800,
                              padding: "2px 9px",
                              borderRadius: "999px",
                              background: v.loggedIn ? "rgba(22, 163, 74, 0.14)" : "rgba(100, 116, 139, 0.14)",
                              color: v.loggedIn ? "#16a34a" : "#64748b",
                            }}
                          >
                            {v.loggedIn ? "● Logged In (Active Console)" : "○ Logged Out"}
                          </span>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 800,
                              padding: "2px 9px",
                              borderRadius: "999px",
                              background: isLocked ? "rgba(245, 158, 11, 0.14)" : "rgba(14, 165, 233, 0.14)",
                              color: isLocked ? "#d97706" : "#0284c7",
                            }}
                          >
                            {isLocked ? "🔒 Locked" : "🔓 Unlocked"}
                          </span>
                          {v.usn && (
                            <span className="mono" style={{ fontSize: "11px", color: "var(--primary)", fontWeight: 700 }}>
                              {v.usn}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                          {v.email} {v.department ? `· ${v.department}` : ""}
                          {v.lastSeenAt ? ` · Last active: ${new Date(v.lastSeenAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : ""}
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                        {v.assignedEventId && (
                          <div
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "8px",
                              padding: "8px 14px",
                              borderRadius: "10px",
                              background: isLocked ? "rgba(79, 70, 229, 0.12)" : "rgba(14, 165, 233, 0.1)",
                              border: `1px solid ${isLocked ? "rgba(79, 70, 229, 0.3)" : "rgba(14, 165, 233, 0.32)"}`,
                              color: isLocked ? "var(--primary)" : "#0284c7",
                              fontSize: "12.5px",
                              fontWeight: 700,
                            }}
                          >
                            {isLocked ? <Lock size={13} /> : <Unlock size={13} />}
                            <span>
                              Engaged in: <strong>{v.assignedEventTitle}</strong>
                            </span>
                            <span style={{ fontSize: "11px", opacity: 0.8, fontWeight: 500 }}>
                              ({v.assignedBy === "self" ? "Self-selected" : v.assignedBy || "Admin"})
                            </span>
                          </div>
                        )}

                        {(!v.assignedEventId || !isLocked) && (
                          <>
                            <select
                              className="input-field"
                              value={defaultChoice}
                              onChange={(e) =>
                                setAdminAssignTarget((prev) => ({ ...prev, [v.email]: e.target.value }))
                              }
                              style={{ width: "auto", minWidth: "200px", fontSize: "12.5px", padding: "7px 10px" }}
                              aria-label={`Assign event to ${v.firstName}`}
                            >
                              {ongoingEvents.length === 0 ? (
                                <option value="">No ongoing events</option>
                              ) : (
                                ongoingEvents.map((ev) => (
                                  <option key={ev.id} value={ev.id}>
                                    {ev.title}
                                  </option>
                                ))
                              )}
                            </select>
                            <button
                              type="button"
                              onClick={() => handleAssignVolunteer(v.email, defaultChoice)}
                              disabled={isBusy || !defaultChoice}
                              className="primary-btn"
                              style={{ padding: "8px 14px", fontSize: "12px" }}
                            >
                              {isBusy ? "Saving…" : v.assignedEventId ? "Switch & Lock" : "Engage in Event"}
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() => handleToggleVolunteerLock(v)}
                          disabled={isLockBusy}
                          className="outline-btn"
                          style={{
                            padding: "8px 12px",
                            fontSize: "12px",
                            color: isLocked ? "#16a34a" : "#d97706",
                            borderColor: isLocked ? "rgba(22, 163, 74, 0.35)" : "rgba(245, 158, 11, 0.4)",
                          }}
                          title={isLocked ? "Unlock volunteer so event can be changed" : "Lock volunteer"}
                        >
                          {isLocked ? <Unlock size={13} /> : <Lock size={13} />}
                          {isLockBusy ? "Updating…" : isLocked ? "Unlock Volunteer" : "Lock Volunteer"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── ADMIN BULK EVENT ANNOUNCEMENT EMAILER ── */}
        {isAdmin && (
          <div className="glass-card" style={{ padding: "24px", marginBottom: "34px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginBottom: "14px" }}>
              <div>
                <h2 style={{ margin: "0 0 4px", fontSize: "18px", fontWeight: 800, color: "var(--text-primary)", display: "flex", alignItems: "center", gap: "8px" }}>
                  <Mail size={19} style={{ color: "var(--primary)" }} />
                  Bulk Event Announcement Emailer
                </h2>
                <p className="muted" style={{ margin: 0, fontSize: "13px" }}>
                  Email reporting time reminders, room updates, or results privately via BCC to registered attendees.
                </p>
              </div>
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: 800,
                  padding: "6px 12px",
                  borderRadius: "999px",
                  background: announcementRecipientsCount > 0 ? "rgba(79, 70, 229, 0.12)" : "var(--surface-alt)",
                  color: announcementRecipientsCount > 0 ? "var(--primary)" : "var(--text-muted)",
                }}
              >
                {announcementRecipientsCount} matching recipient{announcementRecipientsCount === 1 ? "" : "s"}
              </span>
            </div>

            <form onSubmit={handleSendAnnouncement} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
              <div>
                <label style={miniLabelStyle}>Target Event</label>
                <select
                  className="input-field"
                  value={announcementForm.eventTitle}
                  onChange={(e) => setAnnouncementForm((p) => ({ ...p, eventTitle: e.target.value }))}
                >
                  <option value="All">All CMRIT Events</option>
                  {allEvents.map((ev) => (
                    <option key={ev.id} value={ev.title}>
                      {ev.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={miniLabelStyle}>Audience Filter</label>
                <select
                  className="input-field"
                  value={announcementForm.audience}
                  onChange={(e) =>
                    setAnnouncementForm((p) => ({
                      ...p,
                      audience: e.target.value as "all" | "checked_in" | "pending",
                    }))
                  }
                >
                  <option value="all">All Registered Students</option>
                  <option value="checked_in">Attended / Gate Verified Only</option>
                  <option value="pending">Pending Check-In Only</option>
                </select>
              </div>

              <div style={{ gridColumn: "1 / -1" }}>
                <label style={miniLabelStyle}>Email Subject *</label>
                <input
                  className="input-field"
                  placeholder="e.g. Reporting Time & Auditorium Gate Update"
                  value={announcementForm.subject}
                  onChange={(e) => setAnnouncementForm((p) => ({ ...p, subject: e.target.value }))}
                />
              </div>

              <div style={{ gridColumn: "1 / -1" }}>
                <label style={miniLabelStyle}>Announcement Message *</label>
                <textarea
                  className="input-field"
                  rows={3}
                  placeholder="Write your announcement for students (venue changes, carry college ID & QR pass, certificate updates, etc.)…"
                  value={announcementForm.message}
                  onChange={(e) => setAnnouncementForm((p) => ({ ...p, message: e.target.value }))}
                  style={{ resize: "vertical" }}
                />
              </div>

              <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                <button
                  type="submit"
                  className="primary-btn"
                  disabled={sendingAnnouncement || announcementRecipientsCount === 0}
                  style={{ fontSize: "13px", padding: "9px 18px" }}
                >
                  <Send size={14} /> {sendingAnnouncement ? "Sending Emails…" : "Send Announcement via Gmail"}
                </button>
                <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                  Dispatched from {mailerStatus?.senderEmail || "kshitijaman1235@gmail.com"}
                </span>
              </div>
            </form>
          </div>
        )}

        {/* ── ADMIN ATTENDEE FEEDBACK & STAR RATINGS ── */}
        {isAdmin && (
          <div className="glass-card" style={{ padding: "24px", marginBottom: "34px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginBottom: "14px" }}>
              <div>
                <h2 style={{ margin: "0 0 4px", fontSize: "18px", fontWeight: 800, color: "var(--text-primary)", display: "flex", alignItems: "center", gap: "8px" }}>
                  <Star size={19} style={{ color: "#eab308" }} />
                  Verified Attendee Feedback &amp; Ratings
                </h2>
                <p className="muted" style={{ margin: 0, fontSize: "13px" }}>
                  Post-event ratings submitted exclusively by students whose QR pass was scanned at the gate.
                </p>
              </div>
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: 800,
                  padding: "6px 12px",
                  borderRadius: "999px",
                  background: "rgba(234, 179, 8, 0.14)",
                  color: "#b45309",
                }}
              >
                {allFeedback.length} total review{allFeedback.length === 1 ? "" : "s"}
              </span>
            </div>

            {allFeedback.length === 0 ? (
              <div style={{ padding: "22px", borderRadius: "12px", background: "var(--surface-alt)", border: "1px dashed var(--border)", textAlign: "center" }}>
                <p className="muted" style={{ margin: 0, fontSize: "13px" }}>
                  No attendee reviews submitted yet. Verified students can rate events from their dashboard right after check-in.
                </p>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "12px" }}>
                {allFeedback.slice(0, 8).map((fb) => (
                  <div
                    key={fb.id}
                    style={{
                      padding: "14px 16px",
                      borderRadius: "12px",
                      background: "var(--surface-alt)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px", gap: "8px" }}>
                      <strong style={{ fontSize: "13.5px", color: "var(--text-primary)" }}>{fb.eventTitle}</strong>
                      <span style={{ fontSize: "12px", fontWeight: 800, color: "#d97706", whiteSpace: "nowrap" }}>
                        {"★".repeat(fb.rating)}{"☆".repeat(Math.max(0, 5 - fb.rating))}
                      </span>
                    </div>
                    {fb.comment && (
                      <p style={{ margin: "0 0 8px", fontSize: "12.5px", color: "var(--text-secondary)", lineHeight: 1.5 }}>
                        &ldquo;{fb.comment}&rdquo;
                      </p>
                    )}
                    <div style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>
                      {fb.studentName} (<span className="mono">{fb.usn}</span>) ·{" "}
                      {new Date(fb.submittedAt).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── VOLUNTEER DUTY ASSIGNMENT & EVENT LOCK DESK ── */}
        {isVolunteer && !isAdmin && (() => {
          const isDutyLocked = myVolunteerDuty?.locked ?? Boolean(myVolunteerDuty?.assignedEventId);
          return (
          <div className="glass-card" style={{ padding: "24px", marginBottom: "30px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px", marginBottom: "14px" }}>
              <div>
                <h2 style={{ margin: "0 0 4px", fontSize: "18px", fontWeight: 800, color: "var(--text-primary)", display: "flex", alignItems: "center", gap: "8px" }}>
                  <HandHelping size={20} style={{ color: "var(--primary)" }} />
                  Volunteer Event Engagement ({ongoingEvents.length} Ongoing Events)
                </h2>
                <p className="muted" style={{ margin: 0, fontSize: "13px" }}>
                  {myVolunteerDuty?.assignedEventId
                    ? isDutyLocked
                      ? "You are engaged in an active event. Your assignment is locked until this event ends or Admin unlocks you."
                      : "Admin unlocked your assignment — you can keep this event or switch to another ongoing event below."
                    : isDutyLocked
                    ? "Your account is currently locked by Admin. Ask Admin to unlock you or assign an event."
                    : "Choose one ongoing event to volunteer for (or wait for an Admin assignment). Once assigned, it is locked until the event ends."}
                </p>
              </div>
              <span
                style={{
                  fontSize: "11.5px",
                  fontWeight: 800,
                  padding: "6px 12px",
                  borderRadius: "999px",
                  background: myVolunteerDuty?.assignedEventId
                    ? isDutyLocked
                      ? "rgba(22, 163, 74, 0.14)"
                      : "rgba(14, 165, 233, 0.14)"
                    : isDutyLocked
                    ? "rgba(239, 68, 68, 0.12)"
                    : "rgba(245, 158, 11, 0.14)",
                  color: myVolunteerDuty?.assignedEventId
                    ? isDutyLocked
                      ? "#16a34a"
                      : "#0284c7"
                    : isDutyLocked
                    ? "#ef4444"
                    : "#d97706",
                }}
              >
                {myVolunteerDuty?.assignedEventId
                  ? isDutyLocked
                    ? "🔒 Engaged & Locked"
                    : "🔓 Unlocked by Admin"
                  : isDutyLocked
                  ? "🔒 Locked by Admin"
                  : "Unassigned — Pick 1 Event"}
              </span>
            </div>

            {myVolunteerDuty?.assignedEventId && (
              <div
                style={{
                  padding: "18px 20px",
                  marginBottom: isDutyLocked ? 0 : "16px",
                  borderRadius: "14px",
                  background: isDutyLocked ? "rgba(79, 70, 229, 0.08)" : "rgba(14, 165, 233, 0.08)",
                  border: `1px solid ${isDutyLocked ? "rgba(79, 70, 229, 0.32)" : "rgba(14, 165, 233, 0.32)"}`,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "14px",
                }}
              >
                <div>
                  <div style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: isDutyLocked ? "var(--primary)" : "#0284c7", letterSpacing: "0.05em", marginBottom: "4px" }}>
                    Active Event Duty · Visible to Admin Console
                  </div>
                  <div style={{ fontSize: "17px", fontWeight: 800, color: "var(--text-primary)", marginBottom: "4px" }}>
                    {myVolunteerDuty.assignedEventTitle}
                  </div>
                  <div style={{ fontSize: "12.5px", color: "var(--text-muted)" }}>
                    {myVolunteerDuty.assignedEventDate} · {myVolunteerDuty.assignedEventVenue} · Assigned by:{" "}
                    <strong>{myVolunteerDuty.assignedBy === "self" ? "Self" : myVolunteerDuty.assignedBy}</strong>
                  </div>
                </div>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "9px 14px",
                    borderRadius: "10px",
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    fontSize: "12px",
                    fontWeight: 700,
                    color: "var(--text-secondary)",
                  }}
                >
                  {isDutyLocked ? (
                    <>
                      <Lock size={14} style={{ color: "var(--primary)" }} /> Locked Until Event Ends
                    </>
                  ) : (
                    <>
                      <Unlock size={14} style={{ color: "#0284c7" }} /> Unlocked — Can Switch Below
                    </>
                  )}
                </span>
              </div>
            )}

            {!isDutyLocked && (
              ongoingEvents.length === 0 ? (
              <div style={{ padding: "20px", borderRadius: "12px", background: "var(--surface-alt)", border: "1px dashed var(--border)", textAlign: "center" }}>
                <p className="muted" style={{ margin: 0, fontSize: "13px" }}>
                  No ongoing events available right now. Ask an Admin to publish or reopen an event.
                </p>
              </div>
            ) : (
              <div>
                {myVolunteerDuty?.lastCompletedEventTitle && !myVolunteerDuty.assignedEventId && (
                  <div
                    style={{
                      padding: "10px 14px",
                      marginBottom: "14px",
                      borderRadius: "10px",
                      background: "rgba(22, 163, 74, 0.1)",
                      border: "1px solid rgba(22, 163, 74, 0.3)",
                      color: "#16a34a",
                      fontSize: "12.5px",
                      fontWeight: 600,
                    }}
                  >
                    ✓ Previous duty ended ({myVolunteerDuty.lastCompletedEventTitle}). You can now choose a new event below.
                  </div>
                )}

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                    gap: "12px",
                  }}
                >
                  {ongoingEvents.map((ev) => {
                    const isCurrent = myVolunteerDuty?.assignedEventId === ev.id;
                    const selected = (volunteerSelectedEventId || ongoingEvents[0]?.id) === ev.id;
                    const busy = assigningVolunteerEmail === user.email;
                    return (
                      <div
                        key={ev.id}
                        style={{
                          padding: "14px",
                          borderRadius: "12px",
                          background: isCurrent || selected ? "rgba(79, 70, 229, 0.08)" : "var(--surface-alt)",
                          border: isCurrent || selected ? "2px solid var(--primary)" : "1px solid var(--border)",
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "space-between",
                          gap: "10px",
                        }}
                      >
                        <div>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
                            <span style={{ fontSize: "10.5px", fontWeight: 800, color: "var(--primary)", textTransform: "uppercase" }}>
                              {ev.category}
                            </span>
                            <span style={{ fontSize: "10.5px", fontWeight: 700, color: isCurrent ? "#0284c7" : "#16a34a" }}>
                              {isCurrent ? "Current Event" : "Ongoing"}
                            </span>
                          </div>
                          <div style={{ fontSize: "14px", fontWeight: 800, color: "var(--text-primary)", marginBottom: "4px" }}>
                            {ev.title}
                          </div>
                          <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                            {ev.date} · {ev.venue}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setVolunteerSelectedEventId(ev.id);
                            handleAssignVolunteer(user.email, ev.id);
                          }}
                          disabled={busy}
                          className={isCurrent || selected ? "primary-btn" : "outline-btn"}
                          style={{ width: "100%", padding: "8px 12px", fontSize: "12px", justifyContent: "center" }}
                        >
                          {busy && selected
                            ? "Engaging…"
                            : isCurrent
                            ? "Keep & Re-Lock Event"
                            : myVolunteerDuty?.assignedEventId
                            ? "Switch & Lock Into Event"
                            : "Engage & Lock Into Event"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )
            )}
          </div>
          );
        })()}

        {/* ── VOLUNTEER / ADMIN GATE CHECK-IN DESK ── */}
        {(isVolunteer || isAdmin) && (
          <div className="glass-card" style={{ padding: "24px", marginBottom: "38px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px", marginBottom: "16px" }}>
              <div>
                <h2 style={{ margin: "0 0 4px", fontSize: "18px", fontWeight: 800, color: "var(--text-primary)", display: "flex", alignItems: "center", gap: "8px" }}>
                  <QrCode size={20} style={{ color: "var(--primary)" }} />
                  {isVolunteer && !isAdmin
                    ? "Volunteer QR Scanner · Scan Registered Student QR to Verify"
                    : "Single-Use QR Code Scanner & Gate Verification Desk"}
                </h2>
                <p className="muted" style={{ margin: 0, fontSize: "13px" }}>
                  {isVolunteer && !isAdmin
                    ? "Scan the registered student's QR code using your camera or QR image. Students are marked Verified only after a valid single-use QR scan."
                    : "Each registered student's QR code scans only once. Scanning a used or unregistered QR code is automatically blocked."}
                </p>
              </div>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                {ledgerStats && (
                  <span
                    className="mono"
                    style={{
                      fontSize: "11.5px",
                      fontWeight: 700,
                      padding: "6px 10px",
                      borderRadius: "8px",
                      background: "var(--surface-alt)",
                      border: "1px solid var(--border)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    Ledger: {ledgerStats.totalScanned}/{ledgerStats.totalIssued} scanned
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setSoundEnabled((s) => !s)}
                  className="outline-btn"
                  style={{ fontSize: "12px", padding: "7px 11px" }}
                  title="Toggle QR scan beep sound"
                >
                  {soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
                  {soundEnabled ? "Sound On" : "Muted"}
                </button>
                <button
                  type="button"
                  onClick={handleManualSync}
                  disabled={syncing}
                  className="outline-btn"
                  style={{ fontSize: "12px", padding: "7px 11px" }}
                >
                  <RefreshCw size={13} /> {syncing ? "Syncing…" : "Sync Devices"}
                </button>
              </div>
            </div>

            <QrScannerPanel onScan={(raw) => handleOneTimeQrScan(raw)} />

            {scanResult && (
              <div
                style={{
                  padding: "14px 16px",
                  borderRadius: "12px",
                  marginBottom: "16px",
                  background: scanResult.valid ? "rgba(22, 163, 74, 0.12)" : "rgba(239, 68, 68, 0.12)",
                  border: `1px solid ${scanResult.valid ? "rgba(22, 163, 74, 0.38)" : "rgba(239, 68, 68, 0.4)"}`,
                  color: scanResult.valid ? "#16a34a" : "#ef4444",
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "10px",
                  fontSize: "13px",
                }}
              >
                {scanResult.valid ? <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: "2px" }} /> : <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: "2px" }} />}
                <div>
                  <div style={{ fontWeight: 800, marginBottom: "2px" }}>{scanResult.message}</div>
                  {scanResult.studentName && (
                    <div style={{ color: "var(--text-primary)", fontSize: "12.5px" }}>
                      Student: <strong>{scanResult.studentName}</strong> {scanResult.usn ? `(${scanResult.usn})` : ""} · Event: <strong>{scanResult.eventTitle}</strong>
                    </div>
                  )}
                </div>
              </div>
            )}

            {recentScans.length > 0 && (
              <div
                style={{
                  marginBottom: "16px",
                  padding: "12px 14px",
                  borderRadius: "12px",
                  background: "var(--surface-alt)",
                  border: "1px solid var(--border)",
                }}
              >
                <div style={{ fontSize: "11.5px", fontWeight: 800, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: "8px", letterSpacing: "0.04em" }}>
                  Recent Verified Gate Check-ins (Cross-Device Ledger)
                </div>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  {recentScans.slice(0, 6).map((sc) => (
                    <span
                      key={sc.code}
                      style={{
                        fontSize: "11.5px",
                        padding: "5px 10px",
                        borderRadius: "8px",
                        background: "rgba(22, 163, 74, 0.1)",
                        border: "1px solid rgba(22, 163, 74, 0.28)",
                        color: "var(--text-primary)",
                      }}
                    >
                      <strong style={{ color: "#16a34a" }}>✓</strong> {sc.studentName || sc.code}{" "}
                      {sc.usn ? <span className="mono">({sc.usn})</span> : ""}
                      {sc.scannedAt ? ` · ${new Date(sc.scannedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : ""}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "16px" }}>
              <div style={{ position: "relative", flex: 1, minWidth: "220px" }}>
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
                disabled={
                  isVolunteer &&
                  !isAdmin &&
                  Boolean(myVolunteerDuty?.assignedEventTitle) &&
                  myVolunteerDuty?.locked !== false
                }
                style={{
                  width: "auto",
                  minWidth: "180px",
                  opacity:
                    isVolunteer &&
                    !isAdmin &&
                    myVolunteerDuty?.assignedEventTitle &&
                    myVolunteerDuty?.locked !== false
                      ? 0.78
                      : 1,
                }}
                aria-label="Filter by event"
                title={
                  isVolunteer && !isAdmin && myVolunteerDuty?.assignedEventTitle
                    ? `Locked to ${myVolunteerDuty.assignedEventTitle} until the event ends`
                    : "Filter by event"
                }
              >
                <option value="All">All Events</option>
                {allEvents.map((ev) => (
                  <option key={ev.id} value={ev.title}>
                    {ev.title}
                  </option>
                ))}
              </select>

              <select
                className="input-field"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as "All" | "Verified" | "Pending")}
                style={{ width: "auto", minWidth: "155px" }}
                aria-label="Filter by check-in status"
              >
                <option value="All">All Statuses</option>
                <option value="Verified">Verified (QR Scanned)</option>
                <option value="Pending">Pending QR Scan</option>
              </select>

              <select
                className="input-field"
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                style={{ width: "auto", minWidth: "150px" }}
                aria-label="Filter by department"
              >
                <option value="All">All Departments</option>
                {departmentOptions.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>

              <select
                className="input-field"
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
                style={{ width: "auto", minWidth: "170px" }}
                aria-label="Filter by payment source"
              >
                <option value="All">All Payment Sources</option>
                <option value="UPI">UPI</option>
                <option value="NetBanking">NetBanking</option>
                <option value="Debit / Credit Card">Debit / Credit Card</option>
                <option value="Free Entry">Free Entry</option>
              </select>
            </div>

            {directoryList.length === 0 ? (
              <div style={{ padding: "28px", textAlign: "center", background: "var(--surface-alt)", borderRadius: "14px", border: "1px dashed var(--border)" }}>
                <p className="muted" style={{ margin: 0, fontSize: "13.5px" }}>
                  No registrations found matching this query yet.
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
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 700,
                            padding: "2px 8px",
                            borderRadius: "6px",
                            background: r.feeAmount > 0 ? "rgba(22, 163, 74, 0.12)" : "rgba(100, 116, 139, 0.12)",
                            color: r.feeAmount > 0 ? "#16a34a" : "var(--text-secondary)",
                          }}
                        >
                          {r.feeAmount > 0
                            ? `₹${r.feeAmount} PAID · Source: ${r.paymentSource || r.paymentMethod}`
                            : "FREE · Source: Free Entry"}
                          {r.feeAmount > 0 && r.transactionId ? ` · Ref: ${r.transactionId}` : ""}
                        </span>
                      </div>
                      <div style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-primary)" }}>
                        {r.name} · <span style={{ fontWeight: 500, color: "var(--text-secondary)" }}>{r.eventTitle}</span>
                      </div>
                      <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                        {r.department} {r.semester} · {r.email}
                      </div>
                      {(r.teamName || (r.teamMembers && r.teamMembers.length > 0)) && (
                        <div style={{ fontSize: "11.5px", color: "var(--primary)", fontWeight: 600, marginTop: "3px" }}>
                          Team: {r.teamName || "Squad"}
                          {r.teamMembers && r.teamMembers.length > 0
                            ? ` · Members: ${r.teamMembers.map((m) => `${m.name}${m.usn ? ` (${m.usn})` : ""}`).join(", ")}`
                            : ""}
                        </div>
                      )}
                    </div>

                    <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSendBarcodeEmail(r)}
                            disabled={sendingPassId === r.id}
                            className="outline-btn"
                            style={{ padding: "7px 11px", fontSize: "12px" }}
                            title="Send Single-Use QR Code email from kshitijaman1235@gmail.com"
                          >
                            <Mail size={13} /> {sendingPassId === r.id ? "Sending…" : "Email QR Pass"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveRegistration(r)}
                            disabled={removingRegId === r.id}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              padding: "7px 10px",
                              borderRadius: "9px",
                              border: "1px solid rgba(239, 68, 68, 0.35)",
                              background: "rgba(239, 68, 68, 0.1)",
                              color: "#ef4444",
                              fontSize: "12px",
                              fontWeight: 700,
                            }}
                            title="Cancel registration & release seat"
                          >
                            <Trash2 size={13} /> {removingRegId === r.id ? "Removing…" : "Remove"}
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => setActivePass(r)}
                        className="outline-btn"
                        style={{ padding: "7px 12px", fontSize: "12px" }}
                      >
                        <QrCode size={14} /> View QR
                      </button>

                      {/* Volunteers MUST scan the student's QR code above to verify; cannot bypass with manual click */}
                      {isAdmin ? (
                        <button
                          type="button"
                          onClick={() => handleOneTimeQrScan(r.registrationCode || r.confirmationId, r)}
                          style={{
                            padding: "8px 14px",
                            borderRadius: "9px",
                            border: "none",
                            fontSize: "12px",
                            fontWeight: 700,
                            background: r.checkedIn ? "#16a34a" : "var(--primary)",
                            color: "#ffffff",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                          }}
                        >
                          {r.checkedIn ? (
                            <>
                              <CheckCircle2 size={13} /> Verified (1/1 Scan)
                            </>
                          ) : (
                            "Scan Once & Verify"
                          )}
                        </button>
                      ) : (
                        <span
                          style={{
                            padding: "8px 14px",
                            borderRadius: "9px",
                            fontSize: "12px",
                            fontWeight: 700,
                            background: r.checkedIn ? "rgba(22, 163, 74, 0.14)" : "rgba(245, 158, 11, 0.14)",
                            color: r.checkedIn ? "#16a34a" : "#d97706",
                            border: `1px solid ${r.checkedIn ? "rgba(22, 163, 74, 0.35)" : "rgba(245, 158, 11, 0.35)"}`,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                          }}
                        >
                          {r.checkedIn ? (
                            <>
                              <CheckCircle2 size={13} /> Verified (QR Scanned)
                            </>
                          ) : (
                            <>
                              <Lock size={12} /> Scan Student QR Above
                            </>
                          )}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── MY REGISTERED TICKETS, WHATSAPP GROUP & QR PASSES ── */}
        <div style={{ marginBottom: "48px" }}>
          <h2 style={{ fontSize: "20px", fontWeight: 800, marginBottom: "16px", color: "var(--text-primary)" }}>
            My Event Passes, QR Tickets &amp; WhatsApp Groups
          </h2>

          {myRegistrations.length === 0 ? (
            <div className="glass-card" style={{ padding: "48px 24px", textAlign: "center", borderStyle: "dashed" }}>
              <Ticket size={36} style={{ color: "var(--text-muted)", margin: "0 auto 12px" }} />
              <p style={{ fontWeight: 700, color: "var(--text-primary)", marginBottom: "6px" }}>No event passes yet</p>
              <p className="muted" style={{ fontSize: "14px", marginBottom: "20px" }}>
                Register for an upcoming CMRIT event to unlock your verified QR pass and event WhatsApp group link.
              </p>
              <Link href="/events" className="primary-btn">
                Browse CMRIT Events <ArrowRight size={16} />
              </Link>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              {myRegistrations.map((reg) => {
                const matchedEvent = allEvents.find((e) => e.id === reg.eventId);
                const rawWa = reg.whatsappUrl || matchedEvent?.whatsappUrl;
                const waUrl =
                  rawWa && !rawWa.includes("chat.whatsapp.com/CMRIT")
                    ? rawWa
                    : OFFICIAL_WHATSAPP_GROUP_URL;
                return (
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
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 700,
                            padding: "2px 8px",
                            borderRadius: "999px",
                            background: reg.checkedIn ? "rgba(22, 163, 74, 0.14)" : "rgba(245, 158, 11, 0.12)",
                            color: reg.checkedIn ? "#16a34a" : "#d97706",
                          }}
                        >
                          {reg.checkedIn ? "✓ Attended & Verified" : "Pending Gate QR Scan"}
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
                        <button
                          type="button"
                          onClick={() => {
                            downloadEventIcs({
                              title: reg.eventTitle,
                              dateText: reg.eventDate,
                              venue: reg.eventVenue,
                              passCode: reg.registrationCode || reg.confirmationId,
                              usn: reg.usn,
                              teamName: reg.teamName,
                            });
                            showToast("Downloaded .ics calendar invite!", "success");
                          }}
                          className="outline-btn"
                          style={{ padding: "7px 12px", fontSize: "12px" }}
                        >
                          <CalendarDays size={13} /> Calendar (.ics)
                        </button>
                        {reg.checkedIn ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setActiveCert(reg)}
                              className="outline-btn"
                              style={{
                                padding: "7px 13px",
                                fontSize: "12px",
                                color: "#d97706",
                                borderColor: "rgba(217, 119, 6, 0.45)",
                              }}
                            >
                              <Award size={14} /> E-Certificate
                            </button>
                            {submittedFeedbackCodes.includes(
                              (reg.registrationCode || reg.confirmationId).toUpperCase()
                            ) ? (
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                  padding: "7px 11px",
                                  borderRadius: "10px",
                                  background: "rgba(234, 179, 8, 0.14)",
                                  color: "#b45309",
                                  fontSize: "11.5px",
                                  fontWeight: 700,
                                }}
                              >
                                ★ Feedback Sent
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setFeedbackTargetReg(reg);
                                  setFeedbackRating(5);
                                  setFeedbackComment("");
                                }}
                                className="outline-btn"
                                style={{ padding: "7px 12px", fontSize: "12px" }}
                              >
                                <Star size={13} style={{ color: "#eab308" }} /> Rate Event
                              </button>
                            )}
                          </>
                        ) : (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              padding: "7px 11px",
                              borderRadius: "10px",
                              background: "var(--surface-alt)",
                              border: "1px dashed var(--border)",
                              color: "var(--text-muted)",
                              fontSize: "11.5px",
                              fontWeight: 600,
                            }}
                            title="Certificate unlocks automatically once your QR code is scanned at the venue gate"
                          >
                            <Lock size={12} /> Certificate Locked
                          </span>
                        )}
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "5px",
                              padding: "7px 12px",
                              borderRadius: "10px",
                              background: "#16a34a",
                              color: "#ffffff",
                              fontSize: "12px",
                              fontWeight: 700,
                            }}
                          >
                            <MessageCircle size={13} /> WhatsApp Group
                          </a>
                        )}
                        {matchedEvent?.formUrl && (
                          <a
                            href={matchedEvent.formUrl}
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
                );
              })}
            </div>
          )}
        </div>

        {/* Recommended Events */}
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
              {upcoming.map((ev) => {
                const eligibleForThis = canRegisterForEvents(user, ev).allowed;
                return (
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
                    {eligibleForThis ? (
                      <Link href={`/events/${ev.id}/register`} className="outline-btn" style={{ fontSize: "12.5px", padding: "8px 14px" }}>
                        Register Now
                      </Link>
                    ) : (
                      <Link href={`/events/${ev.id}`} className="outline-btn" style={{ fontSize: "12.5px", padding: "8px 14px" }}>
                        View Details (CR Only)
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Printable CoE Attendance Sheet Modal */}
      {showCoeSheet && (
        <AttendanceReportModal
          registrations={directoryList}
          filters={{
            event: eventFilter,
            status: statusFilter,
            department: deptFilter,
            payment: paymentFilter,
          }}
          onClose={() => setShowCoeSheet(false)}
        />
      )}

      {/* Verified Participation E-Certificate Modal */}
      {activeCert && (
        <CertificateModal registration={activeCert} onClose={() => setActiveCert(null)} />
      )}

      {/* Post-Event Attendee Feedback Modal */}
      {feedbackTargetReg && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1050,
            background: "rgba(2, 6, 23, 0.74)",
            backdropFilter: "blur(8px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
          onClick={() => setFeedbackTargetReg(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "460px",
              background: "var(--modal-bg)",
              borderRadius: "20px",
              padding: "24px",
              border: "1px solid var(--border)",
              boxShadow: "0 24px 64px rgba(0,0,0,0.45)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
              <h3 style={{ margin: 0, fontSize: "17px", fontWeight: 800, color: "var(--text-primary)", display: "flex", alignItems: "center", gap: "8px" }}>
                <Star size={18} style={{ color: "#eab308" }} /> Rate Event Experience
              </h3>
              <button
                type="button"
                onClick={() => setFeedbackTargetReg(null)}
                aria-label="Close rating modal"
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
            <p className="muted" style={{ margin: "0 0 16px", fontSize: "13px" }}>
              How was <strong>{feedbackTargetReg.eventTitle}</strong>? Your review helps CMRIT organizers improve future events.
            </p>

            <form onSubmit={handleSubmitFeedback} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <label style={miniLabelStyle}>Star Rating</label>
                <div style={{ display: "flex", gap: "8px" }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setFeedbackRating(star)}
                      aria-label={`Rate ${star} stars`}
                      style={{
                        fontSize: "24px",
                        lineHeight: 1,
                        padding: "6px 10px",
                        borderRadius: "10px",
                        border: star <= feedbackRating ? "1px solid rgba(234, 179, 8, 0.55)" : "1px solid var(--border)",
                        background: star <= feedbackRating ? "rgba(234, 179, 8, 0.14)" : "var(--surface-alt)",
                        color: star <= feedbackRating ? "#eab308" : "var(--text-muted)",
                      }}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={miniLabelStyle}>Feedback Comment (Optional)</label>
                <textarea
                  className="input-field"
                  rows={3}
                  placeholder="Share highlights, speaker quality, or suggestions…"
                  value={feedbackComment}
                  onChange={(e) => setFeedbackComment(e.target.value)}
                  style={{ resize: "vertical" }}
                />
              </div>

              <button type="submit" className="primary-btn" disabled={submittingFeedback} style={{ width: "100%" }}>
                {submittingFeedback ? "Submitting…" : "Submit Feedback"}
              </button>
            </form>
          </div>
        </div>
      )}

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
              checkedIn={activePass.checkedIn}
              checkedInAt={activePass.checkedInAt}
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

const miniLabelStyle: React.CSSProperties = {
  fontSize: "12px",
  fontWeight: 700,
  color: "var(--text-secondary)",
  marginBottom: "5px",
  display: "block",
};
