"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle,
  Mail,
  User,
  Building,
  Lock,
  GraduationCap,
  HandHelping,
  ShieldCheck,
  IdCard,
  Info,
  KeyRound,
} from "lucide-react";
import { registerAccountServer, isCmritUsn, isSmvitUsn, type UserRole } from "@/lib/auth";
import { useToast } from "@/context/ToastContext";

interface FormData {
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  accessCode: string;
  usn: string;
  department: string;
  college: string;
  password: string;
  confirmPassword: string;
  agreed: boolean;
}

interface FormErrors {
  firstName?: string;
  lastName?: string;
  email?: string;
  accessCode?: string;
  usn?: string;
  department?: string;
  college?: string;
  password?: string;
  confirmPassword?: string;
  agreed?: string;
  general?: string;
}

const roles: { id: UserRole; label: string; icon: React.ReactNode }[] = [
  { id: "student", label: "Student", icon: <GraduationCap size={15} /> },
  { id: "volunteer", label: "Volunteer", icon: <HandHelping size={15} /> },
  { id: "admin", label: "Admin", icon: <ShieldCheck size={15} /> },
];

export default function SignupPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [show, setShow] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showAccessCode, setShowAccessCode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [form, setForm] = useState<FormData>({
    firstName: "",
    lastName: "",
    email: "",
    role: "student",
    accessCode: "",
    usn: "",
    department: "CSE",
    college: "CMR Institute of Technology, Bengaluru",
    password: "",
    confirmPassword: "",
    agreed: false,
  });
  const [errors, setErrors] = useState<FormErrors>({});

  const requiresSecretCode = form.role === "volunteer" || form.role === "admin";
  const showExternalNotice =
    form.role === "student" && form.usn.trim().length >= 3 && !isCmritUsn(form.usn);

  useEffect(() => {
    router.prefetch("/dashboard");
  }, [router]);

  function validate(): FormErrors {
    const e: FormErrors = {};
    if (!form.firstName.trim()) e.firstName = "First name is required.";
    if (!form.lastName.trim()) e.lastName = "Last name is required.";
    if (!form.email.trim()) {
      e.email = "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      e.email = "Enter a valid email address.";
    }
    if (requiresSecretCode && !form.accessCode.trim()) {
      e.accessCode = `Special ${form.role === "admin" ? "Admin" : "Volunteer"} Secret Code is required.`;
    }
    if (!form.usn.trim()) {
      e.usn = form.role === "admin" ? "Staff / Admin ID is required." : "USN (e.g. 1CR23CS045) is required.";
    }
    if (!form.department.trim()) e.department = "Select your department.";
    if (!form.college.trim()) e.college = "College name is required.";
    if (!form.password) {
      e.password = "Password is required.";
    } else if (form.password.length < 8) {
      e.password = "Password must be at least 8 characters.";
    }
    if (!form.confirmPassword) {
      e.confirmPassword = "Please confirm your password.";
    } else if (form.password !== form.confirmPassword) {
      e.confirmPassword = "Passwords do not match. Signup blocked until passwords match.";
    }
    if (!form.agreed) e.agreed = "You must accept the terms to continue.";
    return e;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      if (errs.confirmPassword) {
        showToast("Passwords do not match!", "error");
      } else if (errs.accessCode) {
        showToast(errs.accessCode, "error");
      }
      return;
    }
    setErrors({});
    setLoading(true);

    const result = await registerAccountServer({
      firstName: form.firstName,
      lastName: form.lastName,
      email: form.email,
      role: form.role,
      accessCode: form.accessCode,
      usn: form.usn,
      department: form.department,
      college: form.college,
      password: form.password,
      confirmPassword: form.confirmPassword,
    });

    if (!result.success) {
      setLoading(false);
      const msg = result.error || "Registration failed.";
      if (msg.toLowerCase().includes("authorization code")) {
        setErrors({ accessCode: msg });
      } else if (msg.toLowerCase().includes("email")) {
        setErrors({ email: msg });
      } else if (msg.toLowerCase().includes("usn")) {
        setErrors({ usn: msg });
      } else if (msg.toLowerCase().includes("password")) {
        setErrors({ confirmPassword: msg });
      } else {
        setErrors({ general: msg });
      }
      showToast(msg, "error");
      return;
    }

    setLoading(false);
    setSuccess(true);
    if (form.role === "student" && !isCmritUsn(form.usn)) {
      showToast("Account created! Eligible for SPARDHA'26 & Cultural Fests.", "info");
    } else {
      showToast("Account created successfully! Welcome to CampusHub CMRIT.", "success");
    }
    router.push("/dashboard");
  }

  function field(key: keyof FormData, value: string | boolean) {
    setForm((p) => ({ ...p, [key]: value }));
    setErrors((p) => ({ ...p, [key]: undefined, general: undefined }));
  }

  if (success) {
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
        <div className="container" style={{ maxWidth: "460px", textAlign: "center" }}>
          <CheckCircle size={64} style={{ color: "#16a34a", margin: "0 auto 20px" }} />
          <h2 style={{ fontSize: "26px", fontWeight: 800, marginBottom: "10px", color: "var(--text-primary)" }}>
            Account Created!
          </h2>
          <p className="muted" style={{ marginBottom: "20px" }}>
            Welcome to CampusHub × CMRIT! Redirecting to your {form.role} portal…
          </p>
          <div
            style={{
              width: "36px",
              height: "36px",
              border: "3px solid var(--border)",
              borderTopColor: "var(--primary)",
              borderRadius: "50%",
              animation: "spin 0.7s linear infinite",
              margin: "0 auto",
            }}
          />
        </div>
      </section>
    );
  }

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
      <div className="container" style={{ maxWidth: "560px" }}>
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
            Create Portal Account
          </h1>
          <p className="muted" style={{ textAlign: "center", marginBottom: "22px", fontSize: "13px" }}>
            Choose your role category (Volunteer &amp; Admin require authorization code)
          </p>

          {/* Role Selector */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px", marginBottom: "20px" }}>
            {roles.map((r) => {
              const active = form.role === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    field("role", r.id);
                    setErrors({});
                  }}
                  style={{
                    padding: "10px 8px",
                    borderRadius: "11px",
                    border: active ? "2px solid var(--primary)" : "1px solid var(--border)",
                    background: active ? "rgba(79, 70, 229, 0.12)" : "var(--surface-alt)",
                    color: active ? "var(--primary)" : "var(--text-secondary)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                    fontSize: "13px",
                    fontWeight: 700,
                    transition: "all 0.2s",
                  }}
                >
                  {r.icon} {r.label}
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
            {requiresSecretCode && (
              <div
                style={{
                  padding: "12px 14px",
                  borderRadius: "12px",
                  background: "rgba(79, 70, 229, 0.08)",
                  border: "1px solid rgba(79, 70, 229, 0.28)",
                }}
              >
                <label style={{ ...labelStyle, color: "var(--primary)", marginBottom: "6px" }}>
                  Special {form.role === "admin" ? "Admin" : "Volunteer"} Secret Access Code *
                </label>
                <div style={{ position: "relative" }}>
                  <input
                    className="input-field mono"
                    type={showAccessCode ? "text" : "password"}
                    placeholder={`Enter confidential ${form.role} passkey`}
                    value={form.accessCode}
                    onChange={(e) => field("accessCode", e.target.value)}
                    style={{ paddingLeft: "36px", paddingRight: "38px", ...(errors.accessCode ? errorBorder : {}) }}
                  />
                  <KeyRound size={15} style={{ ...iconLeftStyle, color: "var(--primary)" }} />
                  <button
                    type="button"
                    onClick={() => setShowAccessCode((s) => !s)}
                    aria-label={showAccessCode ? "Hide access code" : "Show access code"}
                    style={{
                      position: "absolute",
                      right: "10px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "none",
                      border: "none",
                      color: "var(--text-muted)",
                      padding: 0,
                      cursor: "pointer",
                    }}
                  >
                    {showAccessCode ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                <p style={{ margin: "6px 0 0", fontSize: "11px", color: "var(--text-muted)" }}>
                  Only CMRIT authorized {form.role}s possess this confidential passkey.
                </p>
                {errors.accessCode && <p style={errorText}>{errors.accessCode}</p>}
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label style={labelStyle}>First Name</label>
                <div style={{ position: "relative" }}>
                  <input
                    className="input-field"
                    placeholder="Aryan"
                    value={form.firstName}
                    onChange={(e) => field("firstName", e.target.value)}
                    style={{ paddingLeft: "36px", ...(errors.firstName ? errorBorder : {}) }}
                  />
                  <User size={15} style={iconLeftStyle} />
                </div>
                {errors.firstName && <p style={errorText}>{errors.firstName}</p>}
              </div>

              <div>
                <label style={labelStyle}>Last Name</label>
                <input
                  className="input-field"
                  placeholder="Mehta"
                  value={form.lastName}
                  onChange={(e) => field("lastName", e.target.value)}
                  style={errors.lastName ? errorBorder : {}}
                />
                {errors.lastName && <p style={errorText}>{errors.lastName}</p>}
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label style={labelStyle}>
                  {form.role === "admin" ? "Staff / Admin ID" : "USN (University Seat No.)"}
                </label>
                <div style={{ position: "relative" }}>
                  <input
                    className="input-field mono"
                    placeholder={form.role === "admin" ? "CMRIT-FAC-09" : "1CR23CS045"}
                    value={form.usn}
                    onChange={(e) => field("usn", e.target.value.toUpperCase())}
                    style={{ paddingLeft: "36px", ...(errors.usn ? errorBorder : {}) }}
                  />
                  <IdCard size={15} style={iconLeftStyle} />
                </div>
                {errors.usn && <p style={errorText}>{errors.usn}</p>}
              </div>

              <div>
                <label style={labelStyle}>Department</label>
                <select
                  className="input-field"
                  value={form.department}
                  onChange={(e) => field("department", e.target.value)}
                  style={{ cursor: "pointer" }}
                >
                  <option value="CSE">CSE</option>
                  <option value="ISE">ISE</option>
                  <option value="AIML">AIML / CSE-AIML</option>
                  <option value="AI&DS">AI &amp; DS</option>
                  <option value="ECE">ECE</option>
                  <option value="EEE">EEE</option>
                  <option value="MECH">Mechanical</option>
                  <option value="MBA">MBA</option>
                  <option value="MCA">MCA</option>
                  <option value="Basic Sciences">Basic Sciences</option>
                </select>
              </div>
            </div>

            {showExternalNotice && (
              <div
                style={{
                  padding: "10px 12px",
                  borderRadius: "10px",
                  background: "rgba(14, 165, 233, 0.12)",
                  border: "1px solid rgba(14, 165, 233, 0.35)",
                  color: "#0284c7",
                  fontSize: "12px",
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "8px",
                }}
              >
                <Info size={16} style={{ flexShrink: 0, marginTop: "1px" }} />
                <span>
                  {isSmvitUsn(form.usn) ? (
                    <>
                      <strong>SMVIT (MV) USN detected:</strong> You can register for{" "}
                      <strong>SPARDHA&apos;26 (Sports) &amp; Cultural Fests (AURA&apos;26)</strong>! Internal CMRIT technical events remain restricted to <strong className="mono">CR</strong> USNs.
                    </>
                  ) : (
                    <>
                      <strong>External College USN detected:</strong> You can register for open Inter-College{" "}
                      <strong>SPARDHA&apos;26 &amp; Cultural Events</strong>; internal events require a CMRIT <strong className="mono">CR</strong> USN.
                    </>
                  )}
                </span>
              </div>
            )}

            <div>
              <label style={labelStyle}>Email Address</label>
              <div style={{ position: "relative" }}>
                <input
                  className="input-field"
                  type="email"
                  placeholder="usn@cmrit.ac.in"
                  value={form.email}
                  onChange={(e) => field("email", e.target.value)}
                  style={{ paddingLeft: "36px", ...(errors.email ? errorBorder : {}) }}
                />
                <Mail size={15} style={iconLeftStyle} />
              </div>
              {errors.email && <p style={errorText}>{errors.email}</p>}
            </div>

            <div>
              <label style={labelStyle}>College / Institution</label>
              <div style={{ position: "relative" }}>
                <input
                  className="input-field"
                  value={form.college}
                  onChange={(e) => field("college", e.target.value)}
                  style={{ paddingLeft: "36px", ...(errors.college ? errorBorder : {}) }}
                />
                <Building size={15} style={iconLeftStyle} />
              </div>
              {errors.college && <p style={errorText}>{errors.college}</p>}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label style={labelStyle}>Password</label>
                <div style={{ position: "relative" }}>
                  <input
                    className="input-field"
                    type={show ? "text" : "password"}
                    placeholder="Min 8 chars"
                    value={form.password}
                    onChange={(e) => field("password", e.target.value)}
                    style={{
                      paddingLeft: "36px",
                      paddingRight: "34px",
                      ...(errors.password ? errorBorder : {}),
                    }}
                  />
                  <Lock size={15} style={iconLeftStyle} />
                  <button
                    type="button"
                    onClick={() => setShow(!show)}
                    aria-label={show ? "Hide password" : "Show password"}
                    style={{
                      position: "absolute",
                      right: "10px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "none",
                      border: "none",
                      color: "var(--text-muted)",
                      padding: 0,
                    }}
                  >
                    {show ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {errors.password && <p style={errorText}>{errors.password}</p>}
              </div>

              <div>
                <label style={labelStyle}>Confirm Password</label>
                <div style={{ position: "relative" }}>
                  <input
                    className="input-field"
                    type={showConfirm ? "text" : "password"}
                    placeholder="Must match exactly"
                    value={form.confirmPassword}
                    onChange={(e) => field("confirmPassword", e.target.value)}
                    style={{
                      paddingRight: "34px",
                      ...(errors.confirmPassword ? errorBorder : {}),
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((s) => !s)}
                    aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                    style={{
                      position: "absolute",
                      right: "10px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "none",
                      border: "none",
                      color: "var(--text-muted)",
                      padding: 0,
                      cursor: "pointer",
                    }}
                  >
                    {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {errors.confirmPassword && <p style={errorText}>{errors.confirmPassword}</p>}
              </div>
            </div>

            <div>
              <label
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "10px",
                  fontSize: "13px",
                  color: "var(--text-secondary)",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={form.agreed}
                  onChange={(e) => field("agreed", e.target.checked)}
                  style={{ marginTop: "2px", accentColor: "var(--primary)" }}
                />
                <span>
                  I agree to the{" "}
                  <Link href="/terms" style={{ color: "var(--primary)", textDecoration: "underline" }}>
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link href="/privacy" style={{ color: "var(--primary)", textDecoration: "underline" }}>
                    Privacy Policy
                  </Link>
                </span>
              </label>
              {errors.agreed && <p style={{ ...errorText, marginTop: "6px" }}>{errors.agreed}</p>}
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
                  <span style={spinner} /> Creating Account…
                </>
              ) : (
                <>
                  Create {form.role.charAt(0).toUpperCase() + form.role.slice(1)} Account <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <p style={{ textAlign: "center", marginTop: "20px", fontSize: "14px", color: "var(--text-muted)" }}>
            Already have an account?{" "}
            <Link href="/login" style={{ color: "var(--primary)", fontWeight: 600 }}>
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}

const iconLeftStyle: React.CSSProperties = {
  position: "absolute",
  left: "12px",
  top: "50%",
  transform: "translateY(-50%)",
  color: "var(--text-muted)",
};

const labelStyle: React.CSSProperties = {
  fontSize: "13px",
  color: "var(--text-secondary)",
  marginBottom: "6px",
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
