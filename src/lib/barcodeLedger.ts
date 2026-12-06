import fs from "fs";
import path from "path";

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

const DATA_DIR = path.join(process.cwd(), ".data");
const LEDGER_FILE = path.join(DATA_DIR, "barcode-ledger.json");

function readLedger(): Record<string, BarcodeRecord> {
  try {
    if (!fs.existsSync(LEDGER_FILE)) return {};
    const raw = fs.readFileSync(LEDGER_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeLedger(ledger: Record<string, BarcodeRecord>): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(LEDGER_FILE, JSON.stringify(ledger, null, 2), "utf-8");
  } catch (err) {
    console.error("[BarcodeLedger] Failed writing ledger:", err);
  }
}

/** Pre-register an issued single-use barcode when ticket/email is created */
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
 * Verify and consume a barcode ONCE ONLY.
 * 1st scan marks `scanned = true` permanently.
 * Any subsequent scan returns `alreadyScanned: true` and denies entry.
 */
export function scanBarcodeOnceServer(params: {
  code: string;
  scannerEmail?: string;
  studentName?: string;
  usn?: string;
  eventTitle?: string;
}): {
  valid: boolean;
  alreadyScanned: boolean;
  record: BarcodeRecord;
  message: string;
} {
  const key = params.code.trim().toUpperCase();
  const ledger = readLedger();
  const existing = ledger[key];
  const scanner = params.scannerEmail || "kshitijaman1235@gmail.com";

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
