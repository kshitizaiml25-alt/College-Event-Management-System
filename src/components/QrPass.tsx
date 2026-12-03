"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Copy, Check, Printer, Download, ShieldCheck, IndianRupee } from "lucide-react";

interface QrPassProps {
  registrationCode: string;
  eventTitle: string;
  eventCategory: string;
  eventDate: string;
  eventVenue: string;
  name: string;
  usn: string;
  email: string;
  department: string;
  semester: string;
  feeAmount: number;
  paymentMethod: string;
  transactionId: string;
}

export default function QrPass({
  registrationCode,
  eventTitle,
  eventCategory,
  eventDate,
  eventVenue,
  name,
  usn,
  email,
  department,
  semester,
  feeAmount,
  paymentMethod,
  transactionId,
}: QrPassProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const payload = JSON.stringify({
      org: "CMRIT-CAMPUSHUB",
      code: registrationCode,
      usn,
      name,
      event: eventTitle,
      feeINR: feeAmount,
      txn: transactionId,
      verified: true,
    });

    QRCode.toDataURL(payload, {
      width: 240,
      margin: 2,
      color: {
        dark: "#0f172a",
        light: "#ffffff",
      },
      errorCorrectionLevel: "M",
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(""));
  }, [registrationCode, usn, name, eventTitle, feeAmount, transactionId]);

  function copyCode() {
    navigator.clipboard.writeText(registrationCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function downloadQr() {
    if (!qrDataUrl) return;
    const link = document.createElement("a");
    link.href = qrDataUrl;
    link.download = `${registrationCode}-QR.png`;
    link.click();
  }

  return (
    <div
      style={{
        background: "var(--surface-alt)",
        border: "1px solid var(--border-subtle)",
        borderRadius: "18px",
        overflow: "hidden",
        textAlign: "left",
        marginBottom: "24px",
      }}
    >
      {/* Top Institutional Banner */}
      <div
        style={{
          background: "linear-gradient(135deg, #4f46e5 0%, #0284c7 100%)",
          padding: "14px 20px",
          color: "#ffffff",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "8px",
        }}
      >
        <div>
          <div style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "0.08em", opacity: 0.9 }}>
            CMR INSTITUTE OF TECHNOLOGY · EVENT ENTRY PASS
          </div>
          <div style={{ fontSize: "16px", fontWeight: 800, marginTop: "2px" }}>{eventTitle}</div>
        </div>
        <span
          style={{
            padding: "4px 10px",
            borderRadius: "999px",
            background: "rgba(255,255,255,0.2)",
            fontSize: "11px",
            fontWeight: 700,
          }}
        >
          {eventCategory}
        </span>
      </div>

      {/* Main Pass Body */}
      <div
        style={{
          padding: "22px",
          display: "grid",
          gridTemplateColumns: "auto 1fr",
          gap: "22px",
          alignItems: "center",
        }}
      >
        {/* Scannable QR Code */}
        <div
          style={{
            background: "#ffffff",
            padding: "12px",
            borderRadius: "14px",
            border: "1px solid #e2e8f0",
            textAlign: "center",
            boxShadow: "0 6px 16px rgba(15, 23, 42, 0.08)",
          }}
        >
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`Entry QR Code for ${registrationCode}`}
              style={{ width: "148px", height: "148px", display: "block" }}
            />
          ) : (
            <div style={{ width: "148px", height: "148px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "12px", color: "#64748b" }}>
              Generating QR…
            </div>
          )}
          <div style={{ fontSize: "10px", fontWeight: 700, color: "#4f46e5", marginTop: "6px" }}>
            SCAN AT VENUE GATE
          </div>
        </div>

        {/* Code & Attendee Info */}
        <div style={{ minWidth: "200px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
            <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--primary)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
              Registration Code
            </span>
            <button
              type="button"
              onClick={copyCode}
              className="no-print"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                fontSize: "12px",
                color: "var(--primary)",
                background: "none",
                border: "none",
                fontWeight: 700,
              }}
            >
              {copied ? <><Check size={13} /> Copied</> : <><Copy size={13} /> Copy Code</>}
            </button>
          </div>

          <div
            className="mono"
            style={{
              fontSize: "20px",
              fontWeight: 800,
              color: "var(--text-primary)",
              letterSpacing: "0.05em",
              marginBottom: "14px",
              wordBreak: "break-all",
            }}
          >
            {registrationCode}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "8px 14px",
              fontSize: "12.5px",
              color: "var(--text-secondary)",
              paddingTop: "12px",
              borderTop: "1px dashed var(--border-subtle)",
            }}
          >
            <div>
              <span style={{ color: "var(--text-muted)", fontSize: "11px", display: "block" }}>Participant</span>
              <strong style={{ color: "var(--text-primary)" }}>{name}</strong>
            </div>
            <div>
              <span style={{ color: "var(--text-muted)", fontSize: "11px", display: "block" }}>USN</span>
              <strong className="mono" style={{ color: "var(--primary)" }}>{usn}</strong>
            </div>
            <div>
              <span style={{ color: "var(--text-muted)", fontSize: "11px", display: "block" }}>Dept / Sem</span>
              <strong>{department} · {semester}</strong>
            </div>
            <div>
              <span style={{ color: "var(--text-muted)", fontSize: "11px", display: "block" }}>Payment Status</span>
              <strong style={{ color: "#16a34a", display: "inline-flex", alignItems: "center", gap: "3px" }}>
                <IndianRupee size={11} />
                {feeAmount > 0 ? `${feeAmount} Paid (${paymentMethod})` : "₹0 · Free Entry"}
              </strong>
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <span style={{ color: "var(--text-muted)", fontSize: "11px", display: "block" }}>Date &amp; Venue</span>
              <strong>{eventDate} · {eventVenue}</strong>
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <span style={{ color: "var(--text-muted)", fontSize: "11px", display: "block" }}>Email &amp; Ref ID</span>
              <span className="mono" style={{ fontSize: "11.5px" }}>{email} · {transactionId}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div
        className="no-print"
        style={{
          padding: "12px 22px",
          background: "var(--surface)",
          borderTop: "1px solid var(--border)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "10px",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "12px", color: "#16a34a", fontWeight: 600 }}>
          <ShieldCheck size={15} /> Verified Official CMRIT QR Pass
        </span>
        <div style={{ display: "flex", gap: "8px" }}>
          <button type="button" onClick={downloadQr} className="outline-btn" style={{ padding: "6px 12px", fontSize: "12px" }}>
            <Download size={13} /> Save QR PNG
          </button>
          <button type="button" onClick={() => window.print()} className="outline-btn" style={{ padding: "6px 12px", fontSize: "12px" }}>
            <Printer size={13} /> Print Pass
          </button>
        </div>
      </div>
    </div>
  );
}
