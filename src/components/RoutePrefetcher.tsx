"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { events } from "@/data/events";

const CORE_ROUTES = ["/", "/events", "/calendar", "/dashboard", "/login", "/signup", "/about", "/contact"];

export default function RoutePrefetcher() {
  const router = useRouter();
  const pathname = usePathname();
  const [navigating, setNavigating] = useState(false);

  // Stop top progress indicator as soon as route changes
  useEffect(() => {
    setNavigating(false);
  }, [pathname]);

  // Show immediate (<10ms) visual progress bar on any internal link click
  useEffect(() => {
    function handleLinkClick(e: MouseEvent) {
      const target = (e.target as HTMLElement | null)?.closest("a");
      if (!target) return;
      const href = target.getAttribute("href");
      if (!href || !href.startsWith("/") || target.getAttribute("target") === "_blank") return;
      if (href !== pathname) {
        setNavigating(true);
      }
    }
    document.addEventListener("click", handleLinkClick, true);
    return () => document.removeEventListener("click", handleLinkClick, true);
  }, [pathname]);

  // Eagerly prefetch core pages & event routes during idle time
  useEffect(() => {
    const prefetchAll = () => {
      CORE_ROUTES.forEach((route) => {
        if (route !== pathname) router.prefetch(route);
      });
      events.forEach((ev) => {
        router.prefetch(`/events/${ev.id}`);
        router.prefetch(`/events/${ev.id}/register`);
      });
    };

    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof w.requestIdleCallback === "function") {
      const id = w.requestIdleCallback(prefetchAll);
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = setTimeout(prefetchAll, 250);
    return () => clearTimeout(timer);
  }, [router, pathname]);

  if (!navigating) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: "3px",
        zIndex: 9999,
        background: "linear-gradient(90deg, #4f46e5, #0ea5e9, #4f46e5)",
        backgroundSize: "200% 100%",
        animation: "progressSlide 0.7s linear infinite",
      }}
    />
  );
}
