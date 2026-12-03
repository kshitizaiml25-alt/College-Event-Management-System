"use client";

import { useState } from "react";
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
} from "lucide-react";
import { authenticateUser, canRegisterForEvents, type UserRole } from "@/lib/auth";
import { useToast } from "@/context/ToastContext";

interface FormErrors {
  identifier?: string;
  password?: string;
  general?: string;
}

const roles: { id: UserRole; label: string; desc: string; icon: React.ReactNode }[] = [
  { id: "student", label: "Student", desc: "Register & QR Pass", icon: <GraduationCap size={16} /> },
  { id: "volunteer", label: "Volunteer", desc: "QR Check-in Desk", icon: <HandHelping size={16} /> },
  { id: "admin", label: "Admin", desc: "Manage Events & ₹", icon: <ShieldCheck size={16} /> },
];

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [role, setRole] = useState<UserRole>("student");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ identifier: "", password: "" });
  const [errors, setErrors] = useState<FormErrors>({});

  function validate(): FormErrors {
    const e: FormErrors = {};
    if (!form.identifier.trim()) {
      e.identifier = "College Email or USN is required.";
    }
    if (!form.password) {
      e.password = "Password is required.";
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

    await new Promise((res) => setTimeout(res, 450));

    const result = authenticateUser(form.identifier, form.password, role);

    if (!result.success) {
      setLoading(false);
      const msg = result.error || "Authentication failed.";

      if (msg.toLowerCase().includes("no account")) {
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
        `Signed in (${signedInUser.usn}). Event registration is locked to CMRIT (CR) USNs only.`,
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

  function fillDemo(demoRole: UserRole, identifier: string, pass: string) {
    setRole(demoRole);
    setForm({ identifier, password: pass });
    setErrors({});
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
            Sign in with Email or USN and matching password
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

          <form onSubmit={handleSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div>
              <label style={labelStyle}>College Email or USN</label>
              <div style={{ position: "relative" }}>
                <input
                  className="input-field"
                  type="text"
                  placeholder="student@cmrit.ac.in or 1CR23CS042 / 1MV23CS099"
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
              {isTypingMv && (
                <div
                  style={{
                    marginTop: "8px",
                    padding: "8px 10px",
                    borderRadius: "8px",
                    background: "rgba(245, 158, 11, 0.12)",
                    border: "1px solid rgba(245, 158, 11, 0.35)",
                    color: "#d97706",
                    fontSize: "11.5px",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "6px",
                  }}
                >
                  <Info size={14} style={{ flexShrink: 0, marginTop: "1px" }} />
                  <span>
                    SMVIT (<strong>MV</strong>) USN detected: you can sign in to view the site, but you{" "}
                    <strong>cannot register</strong> for CMRIT events (CMRIT <strong>CR</strong> USN required).
                  </span>
                </div>
              )}
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                <label style={{ ...labelStyle, marginBottom: 0 }}>Password</label>
                <Link href="/faq" style={{ fontSize: "12px", color: "var(--primary)", fontWeight: 500 }}>
                  Need help?
                </Link>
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

          {/* Quick Demo Credentials */}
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
              Demo Accounts (CMRIT &amp; SMVIT Test)
            </div>
            <div style={{ display: "flex", gap: "7px", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => fillDemo("student", "1CR23CS042", "password123")}
                style={demoBtnStyle}
              >
                CMRIT Student (1CR)
              </button>
              <button
                type="button"
                onClick={() => fillDemo("student", "1MV23CS099", "password123")}
                style={{ ...demoBtnStyle, color: "#d97706" }}
              >
                SMVIT Student (1MV)
              </button>
              <button
                type="button"
                onClick={() => fillDemo("volunteer", "volunteer@cmrit.ac.in", "volunteer123")}
                style={demoBtnStyle}
              >
                Volunteer Demo
              </button>
              <button
                type="button"
                onClick={() => fillDemo("admin", "admin@cmrit.ac.in", "admin123")}
                style={demoBtnStyle}
              >
                Admin Demo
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
  padding: "5px 9px",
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
