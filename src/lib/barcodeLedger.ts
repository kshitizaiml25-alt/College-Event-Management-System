import { readJsonStore, writeJsonStore } from "@/lib/serverJsonStore";

export interface BarcodeRecord {
  code: string;
  studentName?: string;
  usn?: string;
  studentEmail?: string;
  eventTitle?: string;
  issuedAt: string;
  scanned: boolean;
  scannedAt?: string;
  scannedBy?: string;
  scanAttempts: number;
}

const LEDGER_FILE = "barcode-ledger.json";

function readLedger(): Record<string, BarcodeRecord> {
  const parsed = readJsonStore<Record<string, BarcodeRecord>>(LEDGER_FILE, {});
  return parsed && typeof parsed === "object" ? parsed : {};
}

function writeLedger(ledger: Record<string, BarcodeRecord>): void {
  writeJsonStore(LEDGER_FILE, ledger);
}

/** Pre-register an issued single-use QR code when registration or ticket email is created */
export function registerIssuedBarcode(data: {
  code: string;
  studentName?: string;
  usn?: string;
  studentEmail?: string;
  eventTitle?: string;
}): BarcodeRecord {
  const key = data.code.trim().toUpperCase();
  const ledger = readLedger();
  if (!ledger[key]) {
    ledger[key] = {
      code: key,
      studentName: data.studentName,
      usn: data.usn,
      studentEmail: data.studentEmail,
      eventTitle: data.eventTitle,
      issuedAt: new Date().toISOString(),
      scanned: false,
      scanAttempts: 0,
    };
    writeLedger(ledger);
  }
  return ledger[key];
}

/**
 * Verify and consume a QR code ONCE ONLY.
 * 1st scan marks `scanned = true` permanently.
 * Any subsequent scan returns `alreadyScanned: true` and denies entry.
 */
export function scanBarcodeOnceServer(params: {
  code: string;
  scannerEmail?: string;
  studentName?: string;
  usn?: string;
  eventTitle?: string;
  isRegistered?: boolean;
}): {
  valid: boolean;
  alreadyScanned: boolean;
  unregistered?: boolean;
  record: BarcodeRecord | null;
  message: string;
} {
  const key = params.code.trim().toUpperCase();
  const ledger = readLedger();
  const existing = ledger[key];
  const scanner = params.scannerEmail || "kshitijaman1235@gmail.com";

  if (!existing && !params.isRegistered) {
    return {
      valid: false,
      alreadyScanned: false,
      unregistered: true,
      record: null,
      message: `UNREGISTERED QR CODE — No student registration found for "${key}". Student cannot be verified.`,
    };
  }

  if (existing && existing.scanned) {
    existing.scanAttempts = (existing.scanAttempts || 1) + 1;
    ledger[key] = existing;
    writeLedger(ledger);
    return {
      valid: false,
      alreadyScanned: true,
      record: existing,
      message: `DUPLICATE SCAN BLOCKED! QR Code ${key} was already scanned once on ${new Date(
        existing.scannedAt || existing.issuedAt
      ).toLocaleString()} by ${existing.scannedBy || "kshitijaman1235@gmail.com"}.`,
    };
  }

  const now = new Date().toISOString();
  const consumed: BarcodeRecord = {
    code: key,
    studentName: existing?.studentName || params.studentName,
    usn: existing?.usn || params.usn,
    studentEmail: existing?.studentEmail,
    eventTitle: existing?.eventTitle || params.eventTitle,
    issuedAt: existing?.issuedAt || now,
    scanned: true,
    scannedAt: now,
    scannedBy: scanner,
    scanAttempts: 1,
  };

  ledger[key] = consumed;
  writeLedger(ledger);

  return {
    valid: true,
    alreadyScanned: false,
    record: consumed,
    message: `VALID 1ST SCAN — Student admitted! QR Code ${key} is now permanently locked.`,
  };
}

export function getBarcodeStatus(code: string): BarcodeRecord | null {
  const ledger = readLedger();
  return ledger[code.trim().toUpperCase()] || null;
}

export function removeIssuedBarcode(code: string): boolean {
  const key = code.trim().toUpperCase();
  const ledger = readLedger();
  if (!ledger[key]) return false;
  delete ledger[key];
  writeLedger(ledger);
  return true;
}

export function getAllLedgerRecords(): Record<string, BarcodeRecord> {
  return readLedger();
}

export function getRecentScans(limit = 20): {
  scans: BarcodeRecord[];
  stats: { totalIssued: number; totalScanned: number };
} {
  const records = Object.values(readLedger());
  const scanned = records
    .filter((r) => r.scanned)
    .sort((a, b) => new Date(b.scannedAt || b.issuedAt).getTime() - new Date(a.scannedAt || a.issuedAt).getTime())
    .slice(0, limit);

  return {
    scans: scanned,
    stats: {
      totalIssued: records.length,
      totalScanned: records.filter((r) => r.scanned).length,
    },
  };
}
