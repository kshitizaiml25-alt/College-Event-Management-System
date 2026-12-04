"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Bot, X, Send, Sparkles, ArrowUpRight, Minimize2 } from "lucide-react";
import { getAllEvents } from "@/lib/eventsStore";
import { getUser } from "@/lib/auth";

interface ChatMessage {
  id: string;
  sender: "user" | "bot";
  text: string;
  links?: { label: string; href: string }[];
}

const QUICK_PROMPTS = [
  "Can SMVIT (MV) students join Spardha or Aura?",
  "What are event fees in ₹?",
  "Show October & November CoE events",
  "How do I get QR & WhatsApp link?",
];

function renderFormattedText(text: string) {
  return text.split("\n").map((line, idx) => {
    // Simple bold + inline code rendering
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return (
      <div key={idx} style={{ minHeight: line.trim() ? "auto" : "6px", marginBottom: "2px" }}>
        {parts.map((part, pIdx) => {
          if (part.startsWith("**") && part.endsWith("**")) {
            return <strong key={pIdx}>{part.slice(2, -2)}</strong>;
          }
          if (part.startsWith("`") && part.endsWith("`")) {
            return (
              <code
                key={pIdx}
                className="mono"
                style={{
                  background: "rgba(79, 70, 229, 0.14)",
                  color: "var(--primary)",
                  padding: "1px 5px",
                  borderRadius: "4px",
                  fontSize: "11.5px",
                }}
              >
                {part.slice(1, -1)}
              </code>
            );
          }
          return <span key={pIdx}>{part}</span>;
        })}
      </div>
    );
  });
}

export default function AiChatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "bot",
      text: "Hi! I'm **CampusHub AI** for CMRIT Bengaluru. Ask me about CoE 2026–27 dates, SPARDHA'26 & AURA'26 eligibility, ₹ fees, or QR passes!",
      links: [{ label: "Explore Events", href: "/events" }],
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  async function sendMessage(textToSend?: string) {
    const query = (textToSend ?? input).trim();
    if (!query || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: query,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInput("");
    setLoading(true);

    try {
      const user = getUser();
      const eventsContext = getAllEvents();
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: query,
          eventsContext,
          userRole: user?.role,
          userUsn: user?.usn,
        }),
      });
      const data = await res.json();

      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: "bot",
          text: data.reply || "Sorry, I couldn't process that. Try asking about events, CoE dates, or fees!",
          links: Array.isArray(data.links) ? data.links : undefined,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: "bot",
          text: "Connection hiccup! Please try asking again in a moment.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="no-print" style={{ position: "fixed", bottom: "22px", right: "22px", zIndex: 900 }}>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open CampusHub AI Chatbot"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "9px",
            padding: "12px 18px",
            borderRadius: "999px",
            background: "linear-gradient(135deg, #4f46e5 0%, #0ea5e9 100%)",
            color: "#ffffff",
            border: "1px solid rgba(255,255,255,0.22)",
            boxShadow: "0 12px 32px rgba(79, 70, 229, 0.42)",
            fontSize: "13.5px",
            fontWeight: 700,
          }}
        >
          <Bot size={18} />
          <span>Ask CMRIT AI</span>
          <Sparkles size={14} />
        </button>
      ) : (
        <div
          style={{
            width: "min(385px, calc(100vw - 28px))",
            height: "min(540px, calc(100vh - 90px))",
            background: "var(--modal-bg)",
            border: "1px solid var(--border-subtle)",
            borderRadius: "20px",
            boxShadow: "0 24px 60px rgba(0, 0, 0, 0.35)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            animation: "modalIn 0.2s ease-out",
          }}
        >
          {/* Header */}
          <div
            style={{
              background: "linear-gradient(135deg, #4f46e5 0%, #0284c7 100%)",
              padding: "14px 16px",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <span
                style={{
                  width: "34px",
                  height: "34px",
                  borderRadius: "10px",
                  background: "rgba(255,255,255,0.2)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Bot size={19} />
              </span>
              <div>
                <div style={{ fontSize: "14px", fontWeight: 800 }}>CampusHub AI Assistant</div>
                <div style={{ fontSize: "11px", opacity: 0.88 }}>CMRIT Events · CoE · Fees · USN Guide</div>
              </div>
            </div>
            <div style={{ display: "flex", gap: "6px" }}>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Minimize AI Chatbot"
                style={{
                  background: "rgba(255,255,255,0.16)",
                  border: "none",
                  borderRadius: "8px",
                  color: "#ffffff",
                  padding: "6px",
                  display: "inline-flex",
                }}
              >
                <Minimize2 size={15} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close AI Chatbot"
                style={{
                  background: "rgba(255,255,255,0.16)",
                  border: "none",
                  borderRadius: "8px",
                  color: "#ffffff",
                  padding: "6px",
                  display: "inline-flex",
                }}
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            style={{
              flex: 1,
              padding: "14px",
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              background: "var(--background)",
            }}
          >
            {messages.map((m) => (
              <div
                key={m.id}
                style={{
                  alignSelf: m.sender === "user" ? "flex-end" : "flex-start",
                  maxWidth: "88%",
                }}
              >
                <div
                  style={{
                    padding: "10px 13px",
                    borderRadius: m.sender === "user" ? "14px 14px 4px 14px" : "14px 14px 14px 4px",
                    background: m.sender === "user" ? "var(--primary)" : "var(--surface-solid)",
                    color: m.sender === "user" ? "#ffffff" : "var(--text-primary)",
                    border: m.sender === "user" ? "none" : "1px solid var(--border)",
                    fontSize: "12.8px",
                    lineHeight: 1.5,
                    boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
                  }}
                >
                  {renderFormattedText(m.text)}
                </div>

                {m.links && m.links.length > 0 && (
                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "6px" }}>
                    {m.links.map((lnk) => (
                      <Link
                        key={lnk.href + lnk.label}
                        href={lnk.href}
                        onClick={() => setOpen(false)}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                          padding: "4px 10px",
                          borderRadius: "999px",
                          background: "rgba(79, 70, 229, 0.12)",
                          color: "var(--primary)",
                          fontSize: "11.5px",
                          fontWeight: 700,
                          border: "1px solid rgba(79, 70, 229, 0.25)",
                        }}
                      >
                        {lnk.label} <ArrowUpRight size={11} />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div
                style={{
                  alignSelf: "flex-start",
                  padding: "9px 13px",
                  borderRadius: "12px",
                  background: "var(--surface-solid)",
                  border: "1px solid var(--border)",
                  fontSize: "12px",
                  color: "var(--text-muted)",
                }}
              >
                Thinking…
              </div>
            )}
          </div>

          {/* Quick Suggestion Chips */}
          <div
            style={{
              padding: "8px 12px",
              borderTop: "1px solid var(--border)",
              background: "var(--surface)",
              display: "flex",
              gap: "6px",
              overflowX: "auto",
            }}
          >
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp}
                type="button"
                onClick={() => sendMessage(qp)}
                style={{
                  padding: "4px 9px",
                  borderRadius: "999px",
                  background: "var(--surface-alt)",
                  border: "1px solid var(--border)",
                  color: "var(--text-secondary)",
                  fontSize: "11px",
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                }}
              >
                {qp}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            style={{
              padding: "10px 12px",
              borderTop: "1px solid var(--border)",
              background: "var(--surface-solid)",
              display: "flex",
              gap: "8px",
              alignItems: "center",
            }}
          >
            <input
              className="input-field"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about Spardha, AURA, CoE, fees…"
              style={{ padding: "9px 12px", fontSize: "13px" }}
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="primary-btn"
              aria-label="Send chat message"
              style={{ padding: "9px 12px", borderRadius: "10px" }}
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
