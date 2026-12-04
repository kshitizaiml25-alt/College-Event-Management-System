import { NextResponse } from "next/server";
import { events as defaultEvents, isOpenToExternalColleges, type Event } from "@/data/events";
import { coeCalendarEntries } from "@/data/coeCalendar";

interface ChatLink {
  label: string;
  href: string;
}

function generateSmartReply(
  queryRaw: string,
  liveEvents: Event[],
  userRole?: string,
  userUsn?: string
): { reply: string; links: ChatLink[] } {
  const q = queryRaw.trim().toLowerCase();
  const activeEvents = liveEvents.length > 0 ? liveEvents : defaultEvents;

  // 1. SMVIT / External College / USN Eligibility
  if (
    q.includes("smvit") ||
    q.includes("mv") ||
    q.includes("other college") ||
    q.includes("external") ||
    q.includes("usn") ||
    q.includes("cr") ||
    q.includes("spardha") ||
    q.includes("aura") ||
    q.includes("culture") ||
    q.includes("cultural")
  ) {
    if (q.includes("spardha")) {
      const spardha = activeEvents.find((e) => e.title.toLowerCase().includes("spardha"));
      return {
        reply: spardha
          ? `**${spardha.title}** is scheduled on **${spardha.date}** at **${spardha.venue}** (Entry Fee: **₹${spardha.fee}**). It is **Open to All Colleges** — students from CMRIT (\`CR\`), SMVIT (\`MV\`), and other colleges can register, get a QR Pass, and join the SPARDHA WhatsApp group!`
          : `SPARDHA'26 (Oct 07–09, 2026) is CMRIT's State Level Inter-Collegiate Sports Fest. External college students (including SMVIT \`MV\` USNs) are welcome to register!`,
        links: spardha ? [{ label: "Register for SPARDHA'26", href: `/events/${spardha.id}/register` }] : [{ label: "View Sports Events", href: "/events" }],
      };
    }

    if (q.includes("aura") || q.includes("cultur")) {
      const cultural = activeEvents.filter((e) => e.category === "Cultural");
      const list = cultural.map((e) => `• **${e.title}** (${e.date} · ₹${e.fee})`).join("\n");
      return {
        reply: `**Cultural Events at CMRIT** (including **STUDENT's AURA'26**) are **Open to All Colleges**!\n\n${list}\n\nExternal college students (like SMVIT \`MV\` USNs) can register directly, complete ₹ payment, and receive a QR pass + WhatsApp invite.`,
        links: [{ label: "Browse Cultural Events", href: "/events" }],
      };
    }

    const openNames = activeEvents
      .filter((e) => isOpenToExternalColleges(e))
      .map((e) => `• **${e.title}** (${e.category} · ${e.fee > 0 ? `₹${e.fee}` : "Free"})`)
      .join("\n");

    return {
      reply: `**College USN Eligibility Policy at CMRIT CampusHub:**\n• **CMRIT Students (USN with \`CR\`, e.g. \`1CR23CS045\`):** Eligible for ALL campus events.\n• **External / SMVIT Students (e.g. USN with \`MV\`):** Can sign in and register for **Inter-Collegiate Sports (SPARDHA'26) & Cultural Fests**:\n${openNames}\n\nInternal technical hackathons & workshops remain exclusive to CMRIT \`CR\` USNs.${userUsn ? `\n\n_Your active ID:_ \`${userUsn}\`` : ""}`,
      links: [{ label: "Explore Eligible Events", href: "/events" }],
    };
  }

  // 2. WhatsApp link / QR code / Registration code
  if (q.includes("whatsapp") || q.includes("qr") || q.includes("pass") || q.includes("ticket") || q.includes("code")) {
    return {
      reply: `Right after completing registration (and ₹ payment if the event is paid), you immediately receive:\n1. **Scannable QR Entry Pass** + Unique **Registration Code** (\`CMRIT26-E...\`).\n2. **Official Event WhatsApp Group Link** directly on the confirmation screen, confirmation email, and inside your **Dashboard**.\n3. **Dual Google Form Sync** so both CampusHub and the club's Google Sheet stay updated.`,
      links: [
        { label: "Open My Dashboard", href: "/dashboard" },
        { label: "Browse Events", href: "/events" },
      ],
    };
  }

  // 3. Payment / Rupees / Fee / UPI
  if (q.includes("fee") || q.includes("pay") || q.includes("rupee") || q.includes("₹") || q.includes("upi") || q.includes("price") || q.includes("free")) {
    const feeLines = activeEvents
      .map((e) => `• **${e.title}:** ${e.fee > 0 ? `₹${e.fee}` : "Free Entry (₹0)"}`)
      .join("\n");
    return {
      reply: `Here are the current entry fees in Indian Rupees (**₹**):\n\n${feeLines}\n\nPaid events verify payment via **UPI QR (\`cmrit.events@okicici\`) / UTR ID** or **Card/NetBanking** before issuing your QR Pass.`,
      links: [{ label: "View Events & Fees", href: "/events" }],
    };
  }

  // 4. CoE Calendar / Holidays / IAT / Months
  if (
    q.includes("coe") ||
    q.includes("calendar") ||
    q.includes("holiday") ||
    q.includes("iat") ||
    q.includes("exam") ||
    q.includes("july") ||
    q.includes("august") ||
    q.includes("september") ||
    q.includes("october") ||
    q.includes("november") ||
    q.includes("december") ||
    q.includes("january") ||
    q.includes("february")
  ) {
    if (q.includes("holiday")) {
      const holidays = coeCalendarEntries.filter((c) => c.category === "Holiday").slice(0, 6);
      const list = holidays.map((h) => `• **${h.date}** (${h.day}) — ${h.title.replace("HOLIDAY — ", "")}`).join("\n");
      return {
        reply: `**Upcoming CMRIT Holidays (Odd Sem 2026–27 CoE):**\n${list}`,
        links: [{ label: "Open Full CoE Calendar", href: "/calendar" }],
      };
    }
    if (q.includes("iat") || q.includes("exam")) {
      const iats = coeCalendarEntries.filter((c) => c.category === "Academic & Exam");
      const list = iats.slice(0, 5).map((i) => `• **${i.date}** — ${i.title}`).join("\n");
      return {
        reply: `**Academic & IAT Dates (Odd Sem 2026–27 CoE):**\n${list}`,
        links: [{ label: "View CoE Calendar", href: "/calendar" }],
      };
    }

    const months = ["July", "August", "September", "October", "November", "December", "January", "February"];
    const matchedMonth = months.find((m) => q.includes(m.toLowerCase()));
    if (matchedMonth) {
      const monthEvents = coeCalendarEntries.filter((c) => c.month.toLowerCase().includes(matchedMonth.toLowerCase()));
      const list = monthEvents.slice(0, 6).map((m) => `• **${m.date}** — ${m.title} _(${m.organizer})_`).join("\n");
      return {
        reply: `**CMRIT CoE Schedule for ${matchedMonth}:**\n${list}`,
        links: [{ label: `Filter ${matchedMonth} in CoE`, href: "/calendar" }],
      };
    }

    return {
      reply: `The **CMRIT Calendar of Events (Odd Sem 2026–27)** covers **July 2026 – February 2027** with 40+ fests, hackathons, IAT exams, and holidays. You can open it directly from the top-left corner of the homepage or the CoE Calendar page.`,
      links: [{ label: "Open CoE Calendar", href: "/calendar" }],
    };
  }

  // 5. Volunteer / Admin Portal Info
  if (q.includes("admin") || q.includes("volunteer") || q.includes("login") || q.includes("role")) {
    return {
      reply: `CampusHub supports **3 Role Portals**:\n• **Student:** Register with USN, pay in ₹, download QR Passes & join event WhatsApp groups.\n• **Volunteer:** Authorized via special Volunteer Access Code to scan/verify QR Codes & mark venue check-ins.\n• **Admin:** Authorized via special Admin Access Code to Add, Edit, or Remove events, inspect ₹ collections, and export CSV reports.${userRole ? `\n\n_Current session role:_ **${userRole.toUpperCase()}**` : ""}`,
      links: [{ label: "Go to Login / Sign Up", href: "/login" }],
    };
  }

  // 6. Event-specific query match
  const matchedEvent = activeEvents.find((e) =>
    q.split(/\s+/).some((word) => word.length > 3 && e.title.toLowerCase().includes(word))
  );
  if (matchedEvent) {
    return {
      reply: `**${matchedEvent.title}** (${matchedEvent.category})\n• **Date:** ${matchedEvent.date}\n• **Venue:** ${matchedEvent.venue}\n• **Fee:** ${matchedEvent.fee > 0 ? `₹${matchedEvent.fee}` : "Free Entry (₹0)"}\n• **Eligibility:** ${isOpenToExternalColleges(matchedEvent) ? "Open to All Colleges (CMRIT + External)" : "CMRIT Students Only (CR USN)"}\n• **Organizer:** ${matchedEvent.organizer}`,
      links: [
        { label: "View Details", href: `/events/${matchedEvent.id}` },
        { label: "Register Now", href: `/events/${matchedEvent.id}/register` },
      ],
    };
  }

  // Default helpful response
  return {
    reply: `Hi! I'm **CampusHub AI**, your CMRIT Event Assistant. I can help you with:\n• **Event Eligibility** (which fests allow **SMVIT \`MV\`** / external colleges vs **CMRIT \`CR\` Only**)\n• **Entry Fees in ₹** & UPI payment steps\n• **CoE Calendar 2026–27** dates, IAT exams & holidays\n• **QR Entry Passes & WhatsApp Group Links**`,
    links: [
      { label: "Browse All Events", href: "/events" },
      { label: "Open CoE Calendar", href: "/calendar" },
    ],
  };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const message = String(body.message || "").trim();
    const liveEvents: Event[] = Array.isArray(body.eventsContext) ? body.eventsContext : defaultEvents;
    const userRole: string | undefined = body.userRole;
    const userUsn: string | undefined = body.userUsn;

    if (!message) {
      return NextResponse.json({ error: "Message cannot be empty" }, { status: 400 });
    }

    // Optional live Gemini API upgrade when GEMINI_API_KEY is present in .env.local
    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey && !geminiKey.includes("xxxx")) {
      try {
        const eventSummary = liveEvents
          .map(
            (e) =>
              `- ${e.title} | Cat: ${e.category} | Date: ${e.date} | Venue: ${e.venue} | Fee: ₹${e.fee} | External Colleges: ${isOpenToExternalColleges(e) ? "Allowed (e.g. SMVIT MV)" : "CMRIT CR USN Only"}`
          )
          .join("\n");

        const systemInstruction = `You are CampusHub AI, the official assistant for CMR Institute of Technology (CMRIT), Bengaluru. Be concise, accurate, and friendly.
Events:\n${eventSummary}\n
Rules:
- SPARDHA'26 (Sports) and Cultural fests (AURA'26, TEDx) allow external colleges (such as SMVIT 'MV' USNs). Internal technical events require a CMRIT 'CR' USN.
- Volunteer and Admin logins require private access codes (never invent or guess any secret code).
- After registration, students get a scannable QR code, Registration Code, confirmation email, and Event WhatsApp Group invite link.`;

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text: `${systemInstruction}\n\nStudent Question: ${message}` }] }],
            }),
          }
        );

        if (res.ok) {
          const data = await res.json();
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            return NextResponse.json({ reply: text, links: [{ label: "Explore Events", href: "/events" }], mode: "gemini" });
          }
        }
      } catch {
        // Fallback seamlessly to built-in context engine below
      }
    }

    const smart = generateSmartReply(message, liveEvents, userRole, userUsn);
    return NextResponse.json({ ...smart, mode: "local-context" });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Chat request failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
