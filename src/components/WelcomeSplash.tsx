"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Award, CalendarDays, QrCode, Sparkles } from "lucide-react";

const SESSION_WELCOME_KEY = "campushub_welcomed";

const HIGHLIGHTS = [
  { icon: CalendarDays, label: "40+ CoE Events", sub: "Fests & Hackathons" },
  { icon: QrCode, label: "Single-Use QR", sub: "Verified Gate Pass" },
  { icon: Award, label: "E-Certificates", sub: "Instant Download" },
];

export default function WelcomeSplash() {
  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);

  function dismiss() {
    setFading(true);
    window.setTimeout(() => setVisible(false), 450);
  }

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(SESSION_WELCOME_KEY) === "1") {
        return;
      }
      window.sessionStorage.setItem(SESSION_WELCOME_KEY, "1");
    } catch {
      // Proceed cleanly even if sessionStorage is restricted
    }

    setVisible(true);
    const fadeTimer = window.setTimeout(() => setFading(true), 2800);
    const hideTimer = window.setTimeout(() => setVisible(false), 3250);

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        dismiss();
      }
    }
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Welcome to CMRIT"
      onClick={dismiss}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 2000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
        overflow: "hidden",
        background:
          "radial-gradient(ellipse 70% 55% at 20% 15%, rgba(79, 70, 229, 0.34), transparent 60%), radial-gradient(ellipse 60% 50% at 85% 82%, rgba(14, 165, 233, 0.28), transparent 60%), radial-gradient(circle at 50% 50%, rgba(234, 179, 8, 0.12), transparent 55%), #050816",
        color: "#f8fafc",
        opacity: fading ? 0 : 1,
        transform: fading ? "scale(1.03)" : "scale(1)",
        transition: "opacity 0.45s cubic-bezier(0.22, 1, 0.36, 1), transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      {/* Subtle animated grid backdrop */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(to right, rgba(148, 163, 184, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.06) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
          maskImage: "radial-gradient(circle at center, black 35%, transparent 82%)",
          WebkitMaskImage: "radial-gradient(circle at center, black 35%, transparent 82%)",
          pointerEvents: "none",
        }}
      />

      {/* Ambient floating color orbs */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          width: "360px",
          height: "360px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(99, 102, 241, 0.36), transparent 70%)",
          top: "-90px",
          left: "-70px",
          filter: "blur(32px)",
          animation: "welcomeOrbFloat 6s ease-in-out infinite alternate",
          pointerEvents: "none",
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          width: "320px",
          height: "320px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(14, 165, 233, 0.32), transparent 70%)",
          bottom: "-80px",
          right: "-60px",
          filter: "blur(32px)",
          animation: "welcomeOrbFloat 7s ease-in-out infinite alternate-reverse",
          pointerEvents: "none",
        }}
      />

      {/* Center Stage Glass Card */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: "relative",
          maxWidth: "640px",
          width: "100%",
          padding: "42px 32px 34px",
          borderRadius: "28px",
          textAlign: "center",
          background: "linear-gradient(180deg, rgba(15, 23, 42, 0.88) 0%, rgba(9, 14, 30, 0.94) 100%)",
          border: "1px solid rgba(148, 163, 184, 0.22)",
          boxShadow:
            "0 32px 96px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(99, 102, 241, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.12)",
        }}
      >
        {/* Top Glowing Accent Bar */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            top: 0,
            left: "12%",
            right: "12%",
            height: "3px",
            borderRadius: "999px",
            background: "linear-gradient(90deg, transparent, #6366f1, #eab308, #38bdf8, transparent)",
          }}
        />

        {/* Crest + Expanding Pulse Halo */}
        <div
          style={{
            position: "relative",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: "20px",
            animation: "welcomePop 0.65s cubic-bezier(0.16, 1, 0.3, 1) both",
          }}
        >
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: "-10px",
              borderRadius: "22px",
              background: "linear-gradient(135deg, rgba(99, 102, 241, 0.55), rgba(234, 179, 8, 0.5), rgba(56, 189, 248, 0.55))",
              filter: "blur(14px)",
              opacity: 0.75,
              animation: "welcomeGlowPulse 2.4s ease-in-out infinite",
            }}
          />
          <div
            style={{
              position: "relative",
              background: "#ffffff",
              padding: "11px 22px",
              borderRadius: "16px",
              border: "2px solid rgba(234, 179, 8, 0.6)",
              boxShadow: "0 12px 30px rgba(0, 0, 0, 0.35)",
            }}
          >
            <img
              src="/cmrit-logo.jpg"
              alt="CMR Institute of Technology Bengaluru"
              style={{ height: "74px", width: "auto", objectFit: "contain", display: "block" }}
            />
          </div>
        </div>

        {/* Golden NAAC Pill */}
        <div
          style={{
            marginBottom: "14px",
            animation: "welcomeFadeUp 0.55s cubic-bezier(0.16, 1, 0.3, 1) 0.14s both",
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "7px",
              padding: "6px 16px",
              borderRadius: "999px",
              background: "linear-gradient(90deg, rgba(234, 179, 8, 0.16), rgba(99, 102, 241, 0.2))",
              border: "1px solid rgba(234, 179, 8, 0.42)",
              color: "#fde047",
              fontSize: "11.5px",
              fontWeight: 800,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            <Sparkles size={13} /> NAAC A++ · 25+ Years of Excellence
          </span>
        </div>

        {/* Hero Headline */}
        <h1
          style={{
            margin: "0 0 10px",
            fontSize: "clamp(34px, 6.5vw, 56px)",
            fontWeight: 900,
            lineHeight: 1.06,
            letterSpacing: "-0.03em",
            color: "#ffffff",
            animation: "welcomeFadeUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) 0.24s both",
          }}
        >
          Welcome to{" "}
          <span
            style={{
              background: "linear-gradient(110deg, #818cf8 0%, #fde047 45%, #38bdf8 90%)",
              backgroundSize: "200% auto",
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              color: "transparent",
              animation: "welcomeTextShimmer 3s linear infinite",
            }}
          >
            CMRIT
          </span>
        </h1>

        <p
          style={{
            margin: "0 auto 24px",
            fontSize: "clamp(13.5px, 2vw, 15.5px)",
            lineHeight: 1.6,
            maxWidth: "470px",
            color: "#cbd5e1",
            animation: "welcomeFadeUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) 0.36s both",
          }}
        >
          CMR Institute of Technology, Bengaluru ·{" "}
          <strong style={{ color: "#ffffff" }}>CampusHub Official Portal</strong> for Fests,
          Hackathons, CoE Calendar &amp; Gate QR Passes.
        </p>

        {/* 3 Staggered Showcase Tiles */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: "10px",
            marginBottom: "24px",
            animation: "welcomeFadeUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) 0.48s both",
          }}
        >
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                style={{
                  padding: "11px 12px",
                  borderRadius: "14px",
                  background: "rgba(30, 41, 59, 0.65)",
                  border: "1px solid rgba(148, 163, 184, 0.16)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <Icon size={17} style={{ color: "#38bdf8", marginBottom: "2px" }} />
                <span style={{ fontSize: "12.5px", fontWeight: 800, color: "#f8fafc" }}>
                  {item.label}
                </span>
                <span style={{ fontSize: "11px", color: "#94a3b8" }}>{item.sub}</span>
              </div>
            );
          })}
        </div>

        {/* Glowing Entrance Progress Bar */}
        <div
          style={{
            height: "4px",
            borderRadius: "999px",
            background: "rgba(148, 163, 184, 0.16)",
            overflow: "hidden",
            marginBottom: "18px",
            animation: "welcomeFadeUp 0.5s ease 0.56s both",
          }}
        >
          <div
            style={{
              height: "100%",
              width: "100%",
              background: "linear-gradient(90deg, #6366f1, #eab308, #38bdf8)",
              transformOrigin: "left center",
              animation: "welcomeFill 2.8s cubic-bezier(0.22, 1, 0.36, 1) forwards",
            }}
          />
        </div>

        {/* Primary CTA */}
        <div style={{ animation: "welcomeFadeUp 0.55s cubic-bezier(0.16, 1, 0.3, 1) 0.62s both" }}>
          <button
            type="button"
            onClick={dismiss}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              padding: "12px 26px",
              borderRadius: "12px",
              border: "none",
              background: "linear-gradient(135deg, #4f46e5 0%, #0284c7 100%)",
              color: "#ffffff",
              fontSize: "14px",
              fontWeight: 800,
              boxShadow: "0 10px 28px rgba(79, 70, 229, 0.45)",
            }}
          >
            Enter CampusHub Portal <ArrowRight size={16} />
          </button>
          <div style={{ marginTop: "8px", fontSize: "11px", color: "#94a3b8" }}>
            Opening events &amp; CoE schedule… click anywhere to skip
          </div>
        </div>

        <style>{`
          @keyframes welcomePop {
            from { opacity: 0; transform: scale(0.84) translateY(10px); }
            to { opacity: 1; transform: scale(1) translateY(0); }
          }
          @keyframes welcomeFadeUp {
            from { opacity: 0; transform: translateY(14px); }
            to { opacity: 1; transform: translateY(0); }
          }
          @keyframes welcomeFill {
            from { transform: scaleX(0); }
            to { transform: scaleX(1); }
          }
          @keyframes welcomeGlowPulse {
            0%, 100% { opacity: 0.55; transform: scale(0.98); }
            50% { opacity: 0.92; transform: scale(1.03); }
          }
          @keyframes welcomeOrbFloat {
            from { transform: translate(0, 0) scale(1); }
            to { transform: translate(28px, 18px) scale(1.1); }
          }
          @keyframes welcomeTextShimmer {
            from { background-position: 0% center; }
            to { background-position: 200% center; }
          }
        `}</style>
      </div>
    </div>
  );
}
