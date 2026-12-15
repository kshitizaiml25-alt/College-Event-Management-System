"use client";

import { Award, CheckCircle2, Download, Printer, ShieldCheck, X } from "lucide-react";
import type { Registration } from "@/types/campus";

interface CertificateModalProps {
  registration: Registration;
  onClose: () => void;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export default function CertificateModal({ registration, onClose }: CertificateModalProps) {
  const verifiedDate = registration.checkedInAt
    ? new Date(registration.checkedInAt).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : registration.eventDate;

  const certCode = registration.registrationCode || registration.confirmationId;

  function handleDownloadPng() {
    const canvas = document.createElement("canvas");
    canvas.width = 1400;
    canvas.height = 980;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Cream parchment background
    const bgGrad = ctx.createLinearGradient(0, 0, 1400, 980);
    bgGrad.addColorStop(0, "#ffffff");
    bgGrad.addColorStop(1, "#f8fafc");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1400, 980);

    // Outer Indigo frame + inner Gold trim
    ctx.strokeStyle = "#4f46e5";
    ctx.lineWidth = 14;
    drawRoundedRect(ctx, 36, 36, 1328, 908, 24);
    ctx.stroke();

    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, 58, 58, 1284, 864, 16);
    ctx.stroke();

    // Top Header Banner
    ctx.fillStyle = "#4f46e5";
    ctx.font = "bold 22px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("CMR INSTITUTE OF TECHNOLOGY · BENGALURU", 700, 140);

    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 56px Georgia, serif";
    ctx.fillText("CERTIFICATE OF PARTICIPATION", 700, 220);

    ctx.fillStyle = "#64748b";
    ctx.font = "600 22px Arial, sans-serif";
    ctx.fillText("THIS PROUDLY CERTIFIES THAT", 700, 290);

    // Student Name
    ctx.fillStyle = "#1e1b4b";
    ctx.font = "bold 52px Georgia, serif";
    ctx.fillText(registration.name, 700, 370);

    // USN & Department pill
    ctx.fillStyle = "#0284c7";
    ctx.font = "bold 24px monospace";
    ctx.fillText(
      `USN: ${registration.usn || "CMRIT"} · ${registration.department || "Engineering"}`,
      700,
      422
    );

    // Divider line
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(320, 460);
    ctx.lineTo(1080, 460);
    ctx.stroke();

    ctx.fillStyle = "#334155";
    ctx.font = "24px Arial, sans-serif";
    ctx.fillText("attended and actively participated in the campus event", 700, 520);

    ctx.fillStyle = "#4f46e5";
    ctx.font = "bold 36px Arial, sans-serif";
    ctx.fillText(registration.eventTitle, 700, 582);

    ctx.fillStyle = "#475569";
    ctx.font = "22px Arial, sans-serif";
    ctx.fillText(
      `Held on ${registration.eventDate} · ${registration.eventVenue}`,
      700,
      635
    );

    ctx.fillStyle = "#16a34a";
    ctx.font = "bold 20px Arial, sans-serif";
    ctx.fillText(
      `✓ Gate QR Verified on ${verifiedDate} · Pass ID: ${certCode}`,
      700,
      700
    );

    // Signature Blocks
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(220, 810);
    ctx.lineTo(520, 810);
    ctx.moveTo(880, 810);
    ctx.lineTo(1180, 810);
    ctx.stroke();

    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 20px Arial, sans-serif";
    ctx.fillText("Faculty Coordinator", 370, 845);
    ctx.fillText("Dean · Student Affairs", 1030, 845);

    ctx.fillStyle = "#64748b";
    ctx.font = "16px Arial, sans-serif";
    ctx.fillText("CampusHub × CMRIT", 370, 872);
    ctx.fillText("CMR Institute of Technology", 1030, 872);

    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `Certificate-${registration.usn || "CMRIT"}-${certCode}.png`;
    link.click();
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1050,
        background: "rgba(2, 6, 23, 0.76)",
        backdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: "740px",
          background: "var(--modal-bg)",
          borderRadius: "20px",
          padding: "22px",
          border: "1px solid var(--border)",
          boxShadow: "0 24px 64px rgba(0,0,0,0.45)",
          maxHeight: "94vh",
          overflowY: "auto",
        }}
      >
        <div
          className="no-print"
          style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 800, fontSize: "17px", color: "var(--text-primary)" }}>
            <Award size={20} style={{ color: "#d97706" }} /> Verified Participation E-Certificate
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close certificate modal"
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

        {/* Certificate Preview Card */}
        <div
          style={{
            background: "linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)",
            color: "#0f172a",
            borderRadius: "16px",
            padding: "34px 28px",
            border: "4px solid #4f46e5",
            outline: "2px solid #d97706",
            outlineOffset: "-12px",
            textAlign: "center",
            marginBottom: "18px",
          }}
        >
          <div style={{ fontSize: "11px", fontWeight: 800, letterSpacing: "0.1em", color: "#4f46e5", marginBottom: "6px" }}>
            CMR INSTITUTE OF TECHNOLOGY · BENGALURU
          </div>
          <h2 style={{ margin: "0 0 10px", fontSize: "26px", fontWeight: 800, fontFamily: "Georgia, serif", color: "#0f172a" }}>
            CERTIFICATE OF PARTICIPATION
          </h2>
          <p style={{ margin: "0 0 12px", fontSize: "12px", fontWeight: 700, color: "#64748b", letterSpacing: "0.06em" }}>
            THIS CERTIFIES THAT
          </p>
          <div style={{ fontSize: "28px", fontWeight: 800, fontFamily: "Georgia, serif", color: "#1e1b4b", marginBottom: "4px" }}>
            {registration.name}
          </div>
          <div className="mono" style={{ fontSize: "13px", fontWeight: 700, color: "#0284c7", marginBottom: "16px" }}>
            USN: {registration.usn || "CMRIT"} · {registration.department || "Engineering"}
          </div>

          <p style={{ margin: "0 0 8px", fontSize: "13.5px", color: "#334155" }}>
            successfully attended and participated in
          </p>
          <div style={{ fontSize: "20px", fontWeight: 800, color: "#4f46e5", marginBottom: "6px" }}>
            {registration.eventTitle}
          </div>
          <div style={{ fontSize: "12.5px", color: "#475569", marginBottom: "18px" }}>
            {registration.eventDate} · {registration.eventVenue}
          </div>

          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "6px 14px",
              borderRadius: "999px",
              background: "rgba(22, 163, 74, 0.12)",
              color: "#15803d",
              fontSize: "12px",
              fontWeight: 700,
              marginBottom: "22px",
            }}
          >
            <CheckCircle2 size={14} /> Gate QR Verified ({verifiedDate}) · Ref: {certCode}
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-around",
              gap: "20px",
              borderTop: "1px solid #e2e8f0",
              paddingTop: "14px",
              fontSize: "12px",
              color: "#475569",
            }}
          >
            <div>
              <strong style={{ color: "#0f172a", display: "block" }}>Faculty Coordinator</strong>
              CampusHub × CMRIT
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "4px", color: "#4f46e5", fontWeight: 700 }}>
              <ShieldCheck size={15} /> Verified Digital Credential
            </div>
            <div>
              <strong style={{ color: "#0f172a", display: "block" }}>Student Affairs Cell</strong>
              CMRIT Bengaluru
            </div>
          </div>
        </div>

        <div className="no-print" style={{ display: "flex", gap: "10px", justifyContent: "center", flexWrap: "wrap" }}>
          <button type="button" onClick={handleDownloadPng} className="primary-btn" style={{ fontSize: "13px" }}>
            <Download size={15} /> Download Certificate (.PNG)
          </button>
          <button type="button" onClick={() => window.print()} className="outline-btn" style={{ fontSize: "13px" }}>
            <Printer size={15} /> Print / Save PDF
          </button>
        </div>
      </div>
    </div>
  );
}
