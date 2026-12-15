"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Eye,
  EyeOff,
  Lock,
  Mail,
  AlertCircle,
  Sparkles,
  GraduationCap,
  ShieldCheck,
  HandHelping,
  Info,
  KeyRound,
} from "lucide-react";
import {
  authenticateUserServer,
  canRegisterForEvents,
  confirmPasswordResetClient,
  requestPasswordResetClient,
  type UserRole,
} from "@/lib/auth";
import { useToast } from "@/context/ToastContext";

interface FormErrors {
  identifier?: string;
  password?: string;
  accessCode?: string;
  general?: string;
}

const roles: { id: UserRole; label: string; desc: string; icon: React.ReactNode }[] = [
  { id: "student", label: "Student", desc: "Register & QR Pass", icon: <GraduationCap size={16} /> },
  { id: "volunteer", label: "Volunteer", desc: "Code Protected", icon: <HandHelping size={16} /> },
  { id: "admin", label: "Admin", desc: "Code Protected", icon: <ShieldCheck size={16} /> },
];

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [role, setRole] = useState<UserRole>("student");
  const [show, setShow] = useState(false);
  const [showAccessCode, setShowAccessCode] = useState(false);
  const [showResetPass, setShowResetPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ identifier: "", password: "", accessCode: "" });
  const [errors, setErrors] = useState<FormErrors>({});

  // Forgot password inline modal/panel state
  const [forgotMode, setForgotMode] = useState(false);
  const [resetStep, setResetStep] = useState<"request" | "confirm">("request");
  const [resetForm, setResetForm] = useState({
    identifier: "",
    code: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [resetLoading, setResetLoading] = useState(false);
  const [resetMessage, setResetMessage] = useState("");
  const [resetError, setResetError] = useState("");

  const requiresSecretCode = role === "volunteer" || role === "admin";

  useEffect(() => {
    router.prefetch("/dashboard");
  }, [router]);

  function validate(): FormErrors {
    const e: FormErrors = {};
    if (!form.identifier.trim()) {
      e.identifier = "College Email or USN is required.";
    }
    if (!form.password) {
      e.password = "Password is required.";
    }
    if (requiresSecretCode && !form.accessCode.trim()) {
      e.accessCode = `Special ${role === "admin" ? "Admin" : "Volunteer"} Access Code is required.`;
    }
    return e;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    setLoading(true);

    const result = await authenticateUserServer(form.identifier, form.password, role, form.accessCode);

    if (!result.success) {
      setLoading(false);
      const msg = result.error || "Authentication failed.";

      if (msg.toLowerCase().includes("access code")) {
        setErrors({ accessCode: msg });
      } else if (msg.toLowerCase().includes("no account")) {
        setErrors({ identifier: msg });
      } else if (msg.toLowerCase().includes("password")) {
        setErrors({ password: msg });
      } else {
        setErrors({ general: msg });
      }

      showToast(msg, "error");
      return;
    }

    const signedInUser = result.user!;
    const eligibility = canRegisterForEvents(signedInUser);

    if (!eligibility.allowed) {
      showToast(
        `Signed in (${signedInUser.usn}). Eligible for SPARDHA'26 & Cultural events; internal CMRIT events locked.`,
        "warning"
      );
    } else {
      showToast(`Signed in as ${signedInUser.firstName} (${role.toUpperCase()})`, "success");
    }

    setLoading(false);
    router.push("/dashboard");
  }

  function field(key: keyof typeof form, value: string) {
    setForm((p) => ({ ...p, [key]: value }));
    setErrors((p) => ({ ...p, [key]: undefined, general: undefined }));
  }

  function fillStudentDemo(identifier: string, pass: string) {
    setRole("student");
    setForm({ identifier, password: pass, accessCode: "" });
    setErrors({});
  }

  async function handleResetRequest(e: React.FormEvent) {
    e.preventDefault();
    setResetError("");
    setResetMessage("");
    if (!resetForm.identifier.trim()) {
      setResetError("Enter your registered Email or USN.");
      return;
    }
    setResetLoading(true);
    const res = await requestPasswordResetClient(resetForm.identifier);
    setResetLoading(false);
    if (!res.success) {
      setResetError(res.error || "Could not send reset code.");
      showToast(res.error || "Reset failed", "error");
      return;
    }
    setResetStep("confirm");
    setResetMessage(res.message || "Verification code emailed!");
    showToast(res.message || "Reset code sent to your Gmail!", "success");
  }

  async function handleResetConfirm(e: React.FormEvent) {
    e.preventDefault();
    setResetError("");
    setResetMessage("");
    setResetLoading(true);
    const res = await confirmPasswordResetClient(resetForm);
    setResetLoading(false);
    if (!res.success) {
      setResetError(res.error || "Unable to update password.");
      showToast(res.error || "Reset failed", "error");
      return;
    }
    showToast(res.message || "Password updated! Sign in with your new password.", "success");
    setForm((prev) => ({ ...prev, identifier: resetForm.identifier, password: "" }));
    setForgotMode(false);
    setResetStep("request");
    setResetForm({ identifier: "", code: "", newPassword: "", confirmPassword: "" });
  }

  const typedUpper = form.identifier.trim().toUpperCase();
  const isTypingMv = typedUpper.includes("MV") && !typedUpper.includes("CR");

  return (
    <section
      style={{
        minHeight: "calc(100vh - 76px)",
        display: "flex",
        alignItems: "center",
        background: "transparent",
      }}
      className="section-padding"
    >
      <div className="container" style={{ maxWidth: "500px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "24px", justifyContent: "center" }}>
          <span
            style={{
              background: "linear-gradient(135deg, #4f46e5, #0ea5e9)",
              borderRadius: "10px",
              padding: "8px",
              display: "inline-flex",
            }}
          >
            <CalendarDays size={22} color="white" />
          </span>
          <span style={{ fontSize: "22px", fontWeight: 800, color: "var(--text-primary)" }}>
            Campus<span style={{ color: "var(--primary)" }}>Hub</span> × CMRIT
          </span>
        </div>

        <div className="glass-card" style={{ padding: "34px" }}>
          <h1
            style={{
              fontSize: "25px",
              fontWeight: 800,
              marginBottom: "6px",
              textAlign: "center",
              color: "var(--text-primary)",
            }}
          >
            Portal Sign In
          </h1>
          <p className="muted" style={{ textAlign: "center", marginBottom: "20px", fontSize: "13px" }}>
            Select your category and verify credentials
          </p>

          {/* 3-Category Role Selector */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px", marginBottom: "20px" }}>
            {roles.map((r) => {
              const active = role === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    setRole(r.id);
                    setErrors({});
                  }}
                  style={{
                    padding: "10px 8px",
                    borderRadius: "12px",
                    border: active ? "2px solid var(--primary)" : "1px solid var(--border)",
                    background: active ? "rgba(79, 70, 229, 0.12)" : "var(--surface-alt)",
                    color: active ? "var(--primary)" : "var(--text-secondary)",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "4px",
                    transition: "all 0.2s",
                  }}
                >
                  {r.icon}
                  <span style={{ fontSize: "13px", fontWeight: 700 }}>{r.label}</span>
                  <span style={{ fontSize: "10px", opacity: 0.8 }}>{r.desc}</span>
                </button>
              );
            })}
          </div>

          {errors.general && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "10px 14px",
                background: "rgba(239, 68, 68, 0.1)",
                border: "1px solid rgba(239, 68, 68, 0.3)",
                borderRadius: "10px",
                color: "#ef4444",
                fontSize: "13px",
                marginBottom: "16px",
              }}
            >
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{errors.general}</span>
            </div>
          )}

          {forgotMode ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div
                style={{
                  padding: "12px 14px",
                  borderRadius: "12px",
                  background: "rgba(79, 70, 229, 0.08)",
                  border: "1px solid rgba(79, 70, 229, 0.25)",
                  fontSize: "12.5px",
                  color: "var(--text-secondary)",
                }}
              >
                <strong style={{ color: "var(--primary)", display: "block", marginBottom: "2px" }}>
                  Reset Password via Gmail Verification
                </strong>
                We will email a 6-digit verification code (valid 15 min) to your registered Gmail address.
              </div>

              {resetError && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "10px 14px",
                    background: "rgba(239, 68, 68, 0.1)",
                    border: "1px solid rgba(239, 68, 68, 0.3)",
                    borderRadius: "10px",
                    color: "#ef4444",
                    fontSize: "13px",
                  }}
                >
                  <AlertCircle size={16} style={{ flexShrink: 0 }} />
                  <span>{resetError}</span>
                </div>
              )}

              {resetMessage && (
                <div
                  style={{
                    padding: "10px 14px",
                    background: "rgba(22, 163, 74, 0.1)",
                    border: "1px solid rgba(22, 163, 74, 0.3)",
                    borderRadius: "10px",
                    color: "#16a34a",
                    fontSize: "13px",
                    fontWeight: 600,
                  }}
                >
                  {resetMessage}
                </div>
              )}

              {resetStep === "request" ? (
                <form onSubmit={handleResetRequest} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div>
                    <label style={labelStyle}>Registered Email or USN</label>
                    <input
                      className="input-field"
                      placeholder="student@cmrit.ac.in or 1CR23CS042"
                      value={resetForm.identifier}
                      onChange={(e) => setResetForm((rf) => ({ ...rf, identifier: e.target.value }))}
                    />
                  </div>
                  <button type="submit" className="primary-btn" disabled={resetLoading} style={{ width: "100%" }}>
                    {resetLoading ? "Sending 6-Digit Code…" : "Send Reset Code to Gmail"}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleResetConfirm} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div>
                    <label style={labelStyle}>6-Digit Code (from Gmail)</label>
                    <input
                      className="input-field mono"
                      placeholder="123456"
                      maxLength={6}
                      value={resetForm.code}
                      onChange={(e) => setResetForm((rf) => ({ ...rf, code: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>New Password (min 8 characters)</label>
                    <div style={{ position: "relative" }}>
                      <input
                        className="input-field"
                        type={showResetPass ? "text" : "password"}
                        placeholder="Enter new password"
                        value={resetForm.newPassword}
                        onChange={(e) => setResetForm((rf) => ({ ...rf, newPassword: e.target.value }))}
                        style={{ paddingRight: "42px" }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowResetPass((s) => !s)}
                        aria-label={showResetPass ? "Hide new password" : "Show new password"}
                        style={{
                          position: "absolute",
                          right: "12px",
                          top: "50%",
                          transform: "translateY(-50%)",
                          background: "none",
                          border: "none",
                          color: "var(--text-muted)",
                          padding: 0,
                          cursor: "pointer",
                        }}
                      >
                        {showResetPass ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label style={labelStyle}>Confirm New Password</label>
                    <div style={{ position: "relative" }}>
                      <input
                        className="input-field"
                        type={showResetPass ? "text" : "password"}
                        placeholder="Re-enter new password"
                        value={resetForm.confirmPassword}
                        onChange={(e) => setResetForm((rf) => ({ ...rf, confirmPassword: e.target.value }))}
                        style={{ paddingRight: "42px" }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowResetPass((s) => !s)}
                        aria-label={showResetPass ? "Hide confirm password" : "Show confirm password"}
                        style={{
                          position: "absolute",
                          right: "12px",
                          top: "50%",
                          transform: "translateY(-50%)",
                          background: "none",
                          border: "none",
                          color: "var(--text-muted)",
                          padding: 0,
                          cursor: "pointer",
                        }}
                      >
                        {showResetPass ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                  <button type="submit" className="primary-btn" disabled={resetLoading} style={{ width: "100%" }}>
                    {resetLoading ? "Updating Password…" : "Update Password"}
                  </button>
                </form>
              )}

              <button
                type="button"
                onClick={() => {
                  setForgotMode(false);
                  setResetStep("request");
                  setResetError("");
                  setResetMessage("");
                }}
                className="outline-btn"
                style={{ width: "100%", fontSize: "13px" }}
              >
                Back to Sign In
              </button>
            </div>
          ) : (
          <form onSubmit={handleSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div>
              <label style={labelStyle}>
                {requiresSecretCode ? `${role === "admin" ? "Admin" : "Volunteer"} Email or ID` : "College Email or USN"}
              </label>
              <div style={{ position: "relative" }}>
                <input
                  className="input-field"
                  type="text"
                  placeholder={
                    role === "admin"
                      ? "kshitijaman1235@gmail.com or Staff ID"
                      : role === "volunteer"
                      ? "volunteer@cmrit.ac.in or USN"
                      : "student@cmrit.ac.in or 1CR23CS042 / 1MV23CS099"
                  }
                  value={form.identifier}
                  onChange={(e) => field("identifier", e.target.value)}
                  style={{
                    paddingLeft: "38px",
                    ...(errors.identifier ? errorBorder : {}),
                  }}
                />
                <Mail
                  size={16}
                  style={{
                    position: "absolute",
                    left: "12px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "var(--text-muted)",
                  }}
                />
              </div>
              {errors.identifier && <p style={errorText}>{errors.identifier}</p>}
              {isTypingMv && role === "student" && (
                <div
                  style={{
                    marginTop: "8px",
                    padding: "8px 10px",
                    borderRadius: "8px",
                    background: "rgba(14, 165, 233, 0.12)",
                    border: "1px solid rgba(14, 165, 233, 0.35)",
                    color: "#0284c7",
                    fontSize: "11.5px",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "6px",
                  }}
                >
                  <Info size={14} style={{ flexShrink: 0, marginTop: "1px" }} />
                  <span>
                    SMVIT (<strong>MV</strong>) USN detected: you can sign in and register for{" "}
                    <strong>SPARDHA&apos;26 (Sports) &amp; Cultural Fests (AURA&apos;26)</strong>. Internal CMRIT tech events require a <strong>CR</strong> USN.
                  </span>
                </div>
              )}
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                <label style={{ ...labelStyle, marginBottom: 0 }}>Password</label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode((v) => !v);
                    setResetForm((rf) => ({ ...rf, identifier: form.identifier || rf.identifier }));
                    setResetError("");
                    setResetMessage("");
                  }}
                  style={{
                    background: "none",
                    border: "none",
                    padding: 0,
                    fontSize: "12px",
                    color: "var(--primary)",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {forgotMode ? "Back to Sign In" : "Forgot password?"}
                </button>
              </div>
              <div style={{ position: "relative" }}>
                <input
                  className="input-field"
                  type={show ? "text" : "password"}
                  placeholder="Enter exact password"
                  value={form.password}
                  onChange={(e) => field("password", e.target.value)}
                  style={{
                    paddingLeft: "38px",
                    paddingRight: "44px",
                    ...(errors.password ? errorBorder : {}),
                  }}
                />
                <Lock
                  size={16}
                  style={{
                    position: "absolute",
                    left: "12px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "var(--text-muted)",
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShow(!show)}
                  aria-label={show ? "Hide password" : "Show password"}
                  style={{
                    position: "absolute",
                    right: "12px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    color: "var(--text-muted)",
                    padding: 0,
                  }}
                >
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p style={errorText}>{errors.password}</p>}
            </div>

            {requiresSecretCode && (
              <div
                style={{
                  padding: "12px 14px",
                  borderRadius: "12px",
                  background: "rgba(79, 70, 229, 0.08)",
                  border: "1px solid rgba(79, 70, 229, 0.25)",
                }}
              >
                <label style={{ ...labelStyle, color: "var(--primary)", marginBottom: "6px" }}>
                  Special {role === "admin" ? "Admin" : "Volunteer"} Secret Access Code *
                </label>
                <div style={{ position: "relative" }}>
                  <input
                    className="input-field mono"
                    type={showAccessCode ? "text" : "password"}
                    placeholder={`Enter confidential ${role} passkey`}
                    value={form.accessCode}
                    onChange={(e) => field("accessCode", e.target.value)}
                    style={{
                      paddingLeft: "38px",
                      paddingRight: "44px",
                      ...(errors.accessCode ? errorBorder : {}),
                    }}
                  />
                  <KeyRound
                    size={16}
                    style={{
                      position: "absolute",
                      left: "12px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      color: "var(--primary)",
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowAccessCode((s) => !s)}
                    aria-label={showAccessCode ? "Hide access code" : "Show access code"}
                    style={{
                      position: "absolute",
                      right: "12px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "none",
                      border: "none",
                      color: "var(--text-muted)",
                      padding: 0,
                      cursor: "pointer",
                    }}
                  >
                    {showAccessCode ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <p style={{ margin: "6px 0 0", fontSize: "11px", color: "var(--text-muted)" }}>
                  Issued privately to verified CMRIT {role === "admin" ? "faculty & core admins" : "event volunteers"}.
                </p>
                {errors.accessCode && <p style={errorText}>{errors.accessCode}</p>}
              </div>
            )}

            <button
              type="submit"
              className="primary-btn"
              disabled={loading}
              style={{
                marginTop: "6px",
                width: "100%",
                opacity: loading ? 0.75 : 1,
                cursor: loading ? "not-allowed" : "pointer",
              }}
            >
              {loading ? (
                <>
                  <span style={spinner} /> Verifying Credentials…
                </>
              ) : (
                `Sign In as ${role.charAt(0).toUpperCase() + role.slice(1)}`
              )}
            </button>
          </form>
          )}

          {/* Student Demo Buttons Only (Volunteer/Admin are confidential code-protected) */}
          <div
            style={{
              marginTop: "22px",
              padding: "12px 14px",
              background: "var(--surface-alt)",
              borderRadius: "12px",
              border: "1px dashed var(--border-subtle)",
              fontSize: "12px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: 700, color: "var(--text-primary)", marginBottom: "8px" }}>
              <Sparkles size={13} style={{ color: "var(--primary)" }} />
              Student Demo Accounts
            </div>
            <div style={{ display: "flex", gap: "7px", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => fillStudentDemo("1CR23CS042", "password123")}
                style={demoBtnStyle}
              >
                CMRIT Student (1CR)
              </button>
              <button
                type="button"
                onClick={() => fillStudentDemo("1MV23CS099", "password123")}
                style={{ ...demoBtnStyle, color: "#0284c7" }}
              >
                SMVIT Student (1MV)
              </button>
            </div>
          </div>

          <p style={{ textAlign: "center", marginTop: "22px", fontSize: "14px", color: "var(--text-muted)" }}>
            New to CampusHub?{" "}
            <Link href="/signup" style={{ color: "var(--primary)", fontWeight: 600 }}>
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}

const demoBtnStyle: React.CSSProperties = {
  background: "var(--surface-solid)",
  border: "1px solid var(--border)",
  borderRadius: "7px",
  padding: "5px 10px",
  fontSize: "11px",
  color: "var(--primary)",
  fontWeight: 700,
};

const labelStyle: React.CSSProperties = {
  fontSize: "13px",
  color: "var(--text-secondary)",
  marginBottom: "8px",
  display: "block",
  fontWeight: 600,
};

const errorBorder: React.CSSProperties = {
  borderColor: "#ef4444",
};

const errorText: React.CSSProperties = {
  color: "#ef4444",
  fontSize: "12px",
  marginTop: "5px",
};

const spinner: React.CSSProperties = {
  display: "inline-block",
  width: "14px",
  height: "14px",
  border: "2px solid rgba(255, 255, 255, 0.4)",
  borderTopColor: "#fff",
  borderRadius: "50%",
  animation: "spin 0.7s linear infinite",
};
