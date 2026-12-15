export interface CalendarEventInput {
  title: string;
  dateText: string;
  venue: string;
  passCode?: string;
  usn?: string;
  teamName?: string;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function formatUtcIcs(date: Date): string {
  return (
    date.getUTCFullYear() +
    pad2(date.getUTCMonth() + 1) +
    pad2(date.getUTCDate()) +
    "T" +
    pad2(date.getUTCHours()) +
    pad2(date.getUTCMinutes()) +
    pad2(date.getUTCSeconds()) +
    "Z"
  );
}

function escapeIcsText(val: string): string {
  return val
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function parseEventDateRange(dateText: string): { start: Date; end: Date } {
  const cleaned = dateText
    .replace(/[–—]/g, "-")
    .replace(/(\d+)\s*-\s*\d+/, "$1")
    .split("·")[0]
    .trim();

  const parsed = new Date(cleaned);
  const base = Number.isNaN(parsed.getTime()) ? new Date(Date.now() + 86400000) : parsed;

  // Set default campus event window: 09:30 AM – 04:30 PM IST (04:00 – 11:00 UTC)
  const start = new Date(Date.UTC(base.getFullYear(), base.getMonth(), base.getDate(), 4, 0, 0));
  const end = new Date(Date.UTC(base.getFullYear(), base.getMonth(), base.getDate(), 11, 0, 0));
  return { start, end };
}

export function buildIcsContent(input: CalendarEventInput): string {
  const { start, end } = parseEventDateRange(input.dateText);
  const uid = `${(input.passCode || "CMRIT26").replace(/[^A-Za-z0-9-]/g, "")}@campushub.cmrit.ac.in`;

  const descriptionParts = [
    `Official CMRIT CampusHub Event Pass`,
    input.passCode ? `QR Pass Code: ${input.passCode}` : "",
    input.usn ? `USN: ${input.usn}` : "",
    input.teamName ? `Team: ${input.teamName}` : "",
    `Scheduled: ${input.dateText}`,
  ].filter(Boolean);

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CampusHub CMRIT//Event Pass//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${formatUtcIcs(new Date())}`,
    `DTSTART:${formatUtcIcs(start)}`,
    `DTEND:${formatUtcIcs(end)}`,
    `SUMMARY:${escapeIcsText(input.title)}`,
    `LOCATION:${escapeIcsText(input.venue || "CMRIT Bengaluru")}`,
    `DESCRIPTION:${escapeIcsText(descriptionParts.join("\n"))}`,
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return lines.join("\r\n");
}

export function downloadEventIcs(input: CalendarEventInput): void {
  if (typeof window === "undefined") return;
  const content = buildIcsContent(input);
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const slug =
    input.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "cmrit-event";

  const link = document.createElement("a");
  link.href = url;
  link.download = `${slug}.ics`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
