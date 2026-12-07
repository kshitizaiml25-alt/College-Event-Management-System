"use client";

import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { CalendarDays, Menu, X, ArrowRight, LogOut, ChevronDown, LayoutDashboard } from "lucide-react";
import { getUser, logoutUserServer, syncSessionFromServer, getInitials, getRoleLabel, type AuthUser } from "@/lib/auth";
import ThemeToggle from "@/components/ThemeToggle";

const links = [
  { name: "Home", href: "/" },
  { name: "Events", href: "/events" },
  { name: "CoE Calendar", href: "/calendar" },
  { name: "About", href: "/about" },
  { name: "Contact", href: "/contact" },
];

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [dropOpen, setDropOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const dropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setUser(getUser());
    syncSessionFromServer().then((u) => setUser(u));
    // Prefetch core boards and routes for zero-lag clicks
    router.prefetch("/");
    router.prefetch("/events");
    router.prefetch("/calendar");
    router.prefetch("/dashboard");
    router.prefetch("/login");
    router.prefetch("/signup");
  }, [router]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    function onAuth() {
      setUser(getUser());
    }
    window.addEventListener("campushub:auth", onAuth);
    return () => window.removeEventListener("campushub:auth", onAuth);
  }, []);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) {
        setDropOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  async function handleLogout() {
    await logoutUserServer();
    setUser(null);
    setDropOpen(false);
    router.push("/");
  }

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  }

  return (
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 50,
        background: "var(--nav-bg)",
        backdropFilter: "blur(18px)",
        WebkitBackdropFilter: "blur(18px)",
        borderBottom: "1px solid var(--border)",
        transition: "background 0.25s, border-color 0.25s",
      }}
    >
      <nav
        className="container"
        style={{
          display: "flex",
          height: "70px",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "16px",
        }}
      >
        {/* Brand */}
        <Link href="/" style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0 }}>
          <span
            style={{
              background: "linear-gradient(135deg, #4f46e5, #0ea5e9)",
              borderRadius: "10px",
              padding: "8px",
              display: "inline-flex",
              boxShadow: "0 4px 12px rgba(79, 70, 229, 0.28)",
            }}
          >
            <CalendarDays size={19} color="white" />
          </span>
          <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.1 }}>
            <span style={{ fontSize: "18px", fontWeight: 800, color: "var(--text-primary)" }}>
              Campus<span style={{ color: "var(--primary)" }}>Hub</span>
            </span>
            <span style={{ fontSize: "10px", fontWeight: 700, color: "var(--text-muted)", letterSpacing: "0.06em" }}>
              CMRIT BENGALURU
            </span>
          </div>
        </Link>

        {/* Desktop nav links */}
        <div className="nav-desktop-links">
          {[...links, ...(user ? [{ name: "Dashboard", href: "/dashboard" }] : [])].map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.name}
                href={link.href}
                style={{
                  fontSize: "14px",
                  fontWeight: active ? 700 : 500,
                  color: active ? "var(--primary)" : "var(--text-secondary)",
                  borderBottom: active ? "2px solid var(--primary)" : "2px solid transparent",
                  paddingBottom: "2px",
                  transition: "color 0.2s, border-color 0.2s",
                }}
              >
                {link.name}
              </Link>
            );
          })}
        </div>

        {/* Desktop right: SINGLE ThemeToggle + Auth */}
        <div className="nav-desktop-actions">
          <ThemeToggle />

          {user ? (
            <div ref={dropRef} style={{ position: "relative" }}>
              <button
                onClick={() => setDropOpen(!dropOpen)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: "12px",
                  padding: "6px 12px",
                  transition: "0.2s",
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "30px",
                    height: "30px",
                    borderRadius: "50%",
                    background: "linear-gradient(135deg,#4f46e5,#0ea5e9)",
                    fontSize: "12px",
                    fontWeight: 700,
                    color: "white",
                    flexShrink: 0,
                  }}
                >
                  {getInitials(user.firstName, user.lastName)}
                </span>
                <div style={{ textAlign: "left" }}>
                  <div style={{ fontSize: "13px", fontWeight: 700, color: "var(--text-primary)", lineHeight: 1.2 }}>
                    {user.firstName}
                  </div>
                  <div style={{ fontSize: "10px", fontWeight: 700, color: "var(--primary)", textTransform: "uppercase" }}>
                    {user.role}
                  </div>
                </div>
                <ChevronDown
                  size={14}
                  style={{
                    color: "var(--text-muted)",
                    transition: "transform 0.2s",
                    transform: dropOpen ? "rotate(180deg)" : "none",
                  }}
                />
              </button>

              {dropOpen && (
                <div
                  style={{
                    position: "absolute",
                    top: "calc(100% + 10px)",
                    right: 0,
                    minWidth: "245px",
                    background: "var(--dropdown-bg)",
                    border: "1px solid var(--border)",
                    borderRadius: "14px",
                    padding: "8px",
                    boxShadow: "0 16px 48px rgba(0,0,0,0.22)",
                    zIndex: 100,
                  }}
                >
                  <div
                    style={{
                      padding: "10px 12px 12px",
                      borderBottom: "1px solid var(--border)",
                      marginBottom: "6px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2px" }}>
                      <p style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>
                        {user.firstName} {user.lastName}
                      </p>
                      <span
                        style={{
                          fontSize: "10px",
                          fontWeight: 800,
                          padding: "2px 7px",
                          borderRadius: "999px",
                          background: "rgba(79, 70, 229, 0.14)",
                          color: "var(--primary)",
                          textTransform: "uppercase",
                        }}
                      >
                        {getRoleLabel(user.role)}
                      </span>
                    </div>
                    <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: "2px 0" }}>{user.email}</p>
                    {user.usn && (
                      <p className="mono" style={{ fontSize: "11px", color: "var(--primary)", margin: "4px 0 0", fontWeight: 700 }}>
                        ID: {user.usn}
                      </p>
                    )}
                  </div>
                  <Link
                    href="/dashboard"
                    onClick={() => setDropOpen(false)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      padding: "10px 12px",
                      borderRadius: "8px",
                      color: "var(--text-primary)",
                      fontSize: "14px",
                      fontWeight: 600,
                    }}
                  >
                    <LayoutDashboard size={15} style={{ color: "var(--primary)" }} />
                    {user.role === "admin"
                      ? "Admin Console"
                      : user.role === "volunteer"
                      ? "Volunteer Desk"
                      : "Student Dashboard"}
                  </Link>
                  <button
                    onClick={handleLogout}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: "8px",
                      background: "none",
                      border: "none",
                      color: "#ef4444",
                      fontSize: "14px",
                      textAlign: "left",
                      fontWeight: 600,
                    }}
                  >
                    <LogOut size={15} /> Log Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link
                href="/login"
                style={{
                  fontSize: "14px",
                  color: "var(--text-secondary)",
                  fontWeight: 600,
                  padding: "8px 12px",
                }}
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="primary-btn"
                style={{ padding: "9px 16px", fontSize: "13px" }}
              >
                Get Started <ArrowRight size={14} />
              </Link>
            </>
          )}
        </div>

        {/* Mobile controls */}
        <div className="nav-mobile-actions">
          <ThemeToggle />
          <button
            onClick={() => setOpen(!open)}
            aria-label="Toggle navigation menu"
            style={{
              color: "var(--text-primary)",
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: "10px",
              padding: "7px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>

      {/* Mobile menu dropdown */}
      {open && (
        <div
          className="container"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "14px",
            borderTop: "1px solid var(--border)",
            padding: "18px 0 22px",
            background: "var(--nav-bg)",
          }}
        >
          {links.map((link) => (
            <Link
              key={link.name}
              href={link.href}
              style={{
                color: isActive(link.href) ? "var(--primary)" : "var(--text-primary)",
                fontWeight: isActive(link.href) ? 700 : 500,
                fontSize: "15px",
              }}
            >
              {link.name}
            </Link>
          ))}

          {user ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", paddingTop: "8px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  padding: "10px 12px",
                  background: "var(--surface-alt)",
                  borderRadius: "12px",
                  border: "1px solid var(--border)",
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "34px",
                    height: "34px",
                    borderRadius: "50%",
                    background: "linear-gradient(135deg,#4f46e5,#0ea5e9)",
                    fontSize: "13px",
                    fontWeight: 700,
                    color: "white",
                  }}
                >
                  {getInitials(user.firstName, user.lastName)}
                </span>
                <div>
                  <p style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>
                    {user.firstName} {user.lastName} ({user.role})
                  </p>
                  <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: 0 }}>{user.email}</p>
                </div>
              </div>
              <Link href="/dashboard" style={{ color: "var(--primary)", fontWeight: 700, fontSize: "14px" }}>
                Open Dashboard
              </Link>
              <button
                onClick={handleLogout}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  color: "#ef4444",
                  background: "none",
                  border: "none",
                  fontSize: "14px",
                  padding: 0,
                }}
              >
                <LogOut size={15} /> Log Out
              </button>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", paddingTop: "8px" }}>
              <Link href="/login" className="outline-btn" style={{ textAlign: "center" }}>
                Login
              </Link>
              <Link href="/signup" className="primary-btn" style={{ textAlign: "center" }}>
                Get Started
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
