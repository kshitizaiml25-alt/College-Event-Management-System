"use client";

import { Printer, X, FileText, CheckCircle2 } from "lucide-react";
import type { Registration } from "@/types/campus";

interface AttendanceReportModalProps {
  registrations: Registration[];
  filters: {
    event: string;
    status: string;
    department: string;
    payment: string;
  };
  onClose: () => void;
}

export default function AttendanceReportModal({
  registrations,
  filters,
  onClose,
}: AttendanceReportModalProps) {
  const verifiedCount = registrations.filter((r) => Boolean(r.checkedIn)).length;
  const totalFees = registrations.reduce((sum, r) => sum + (Number(r.feeAmount) || 0), 0);
  const generatedAt = new Date().toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1050,
        background: "rgba(2, 6, 23, 0.78)",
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
          maxWidth: "960px",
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
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px",
            marginBottom: "16px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 800, fontSize: "17px", color: "var(--text-primary)" }}>
            <FileText size={19} style={{ color: "var(--primary)" }} />
            Official CoE Attendance &amp; Gate Verification Sheet
          </div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <button
              type="button"
              onClick={() => window.print()}
              className="primary-btn"
              style={{ fontSize: "12.5px", padding: "8px 15px" }}
            >
              <Printer size={14} /> Print / Save as PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close CoE report modal"
              style={{
                background: "var(--surface-alt)",
                border: "1px solid var(--border)",
                borderRadius: "8px",
                padding: "6px",
                color: "var(--text-primary)",
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Printable Document Sheet */}
        <div
          style={{
            background: "#ffffff",
            color: "#0f172a",
            borderRadius: "12px",
            padding: "28px",
            border: "1px solid #cbd5e1",
          }}
        >
          <div style={{ borderBottom: "2px solid #1e1b4b", paddingBottom: "14px", marginBottom: "16px", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
            <div>
              <div style={{ fontSize: "11px", fontWeight: 800, color: "#4f46e5", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                CMR INSTITUTE OF TECHNOLOGY · AECS LAYOUT, BENGALURU – 560037
              </div>
              <h2 style={{ margin: "4px 0 4px", fontSize: "20px", fontWeight: 800, color: "#0f172a" }}>
                CoE Event Attendance &amp; Verification Record
              </h2>
              <div style={{ fontSize: "12px", color: "#475569" }}>
                Event: <strong>{filters.event}</strong> · Status: <strong>{filters.status}</strong> · Dept:{" "}
                <strong>{filters.department}</strong> · Payment: <strong>{filters.payment}</strong>
              </div>
            </div>
            <div style={{ textAlign: "right", fontSize: "12px", color: "#475569" }}>
              <div>Generated: <strong>{generatedAt}</strong></div>
              <div>Total Listed: <strong>{registrations.length}</strong></div>
              <div>
                Gate Verified: <strong style={{ color: "#15803d" }}>{verifiedCount}</strong> · Fees: <strong>₹{totalFees}</strong>
              </div>
            </div>
          </div>

          {registrations.length === 0 ? (
            <p style={{ textAlign: "center", color: "#64748b", padding: "30px 0", fontSize: "13px" }}>
              No registrations match the selected filters.
            </p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                <thead>
                  <tr style={{ background: "#f1f5f9", textAlign: "left" }}>
                    <th style={thStyle}>#</th>
                    <th style={thStyle}>USN</th>
                    <th style={thStyle}>Participant &amp; Team</th>
                    <th style={thStyle}>Dept / Sem</th>
                    <th style={thStyle}>Pass Code</th>
                    <th style={thStyle}>Payment Source</th>
                    <th style={thStyle}>Gate Status</th>
                    <th style={thStyle}>Sign</th>
                  </tr>
                </thead>
                <tbody>
                  {registrations.map((r, i) => (
                    <tr key={r.id} style={{ borderBottom: "1px solid #e2e8f0" }}>
                      <td style={tdStyle}>{i + 1}</td>
                      <td style={{ ...tdStyle, fontFamily: "monospace", fontWeight: 700 }}>{r.usn || "N/A"}</td>
                      <td style={tdStyle}>
                        <strong>{r.name}</strong>
                        <div style={{ fontSize: "11px", color: "#64748b" }}>{r.eventTitle}</div>
                        {(r.teamName || (r.teamMembers && r.teamMembers.length > 0)) && (
                          <div style={{ fontSize: "10.5px", color: "#4f46e5", fontWeight: 600 }}>
                            Team: {r.teamName || "Squad"}
                            {r.teamMembers && r.teamMembers.length > 0
                              ? ` (+${r.teamMembers.map((m) => `${m.name}${m.usn ? ` [${m.usn}]` : ""}`).join(", ")})`
                              : ""}
                          </div>
                        )}
                      </td>
                      <td style={tdStyle}>
                        {r.department} {r.semester}
                      </td>
                      <td style={{ ...tdStyle, fontFamily: "monospace", fontSize: "11px" }}>
                        {r.registrationCode || r.confirmationId}
                      </td>
                      <td style={tdStyle}>
                        {r.feeAmount > 0 ? (
                          <>
                            <strong>₹{r.feeAmount}</strong> · {r.paymentSource || r.paymentMethod}
                          </>
                        ) : (
                          "Free Entry"
                        )}
                      </td>
                      <td style={tdStyle}>
                        {r.checkedIn ? (
                          <span style={{ color: "#15803d", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: "4px" }}>
                            <CheckCircle2 size={12} /> Verified
                            {r.checkedInAt ? ` (${new Date(r.checkedInAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })})` : ""}
                          </span>
                        ) : (
                          <span style={{ color: "#64748b" }}>Pending</span>
                        )}
                      </td>
                      <td style={{ ...tdStyle, minWidth: "70px" }} />
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div
            style={{
              marginTop: "34px",
              paddingTop: "14px",
              borderTop: "1px solid #cbd5e1",
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "24px",
              fontSize: "12px",
              color: "#334155",
              textAlign: "center",
            }}
          >
            <div>
              <div style={{ height: "28px" }} />
              <div style={{ borderTop: "1px solid #94a3b8", paddingTop: "6px", fontWeight: 700 }}>
                Student Volunteer Lead
              </div>
            </div>
            <div>
              <div style={{ height: "28px" }} />
              <div style={{ borderTop: "1px solid #94a3b8", paddingTop: "6px", fontWeight: 700 }}>
                Faculty Event Coordinator
              </div>
            </div>
            <div>
              <div style={{ height: "28px" }} />
              <div style={{ borderTop: "1px solid #94a3b8", paddingTop: "6px", fontWeight: 700 }}>
                HoD / Dean · Student Affairs
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const thStyle: React.CSSProperties = {
  padding: "8px 10px",
  borderBottom: "2px solid #cbd5e1",
  fontWeight: 700,
  color: "#1e293b",
  whiteSpace: "nowrap",
};

const tdStyle: React.CSSProperties = {
  padding: "8px 10px",
  verticalAlign: "top",
  color: "#0f172a",
};
