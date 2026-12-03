"use client";

import { events as defaultEvents, type Event } from "@/data/events";

const CUSTOM_EVENTS_KEY = "campushub_custom_events";

export function getAllEvents(): Event[] {
  if (typeof window === "undefined") return defaultEvents;
  try {
    const raw = localStorage.getItem(CUSTOM_EVENTS_KEY);
    if (!raw) return defaultEvents;
    const custom = JSON.parse(raw) as Event[];
    if (!Array.isArray(custom)) return defaultEvents;
    return [...custom, ...defaultEvents];
  } catch {
    return defaultEvents;
  }
}

export function addCustomEvent(newEvent: Omit<Event, "id" | "registered">): Event {
  const customOnly = getCustomOnlyEvents();
  const created: Event = {
    ...newEvent,
    id: `custom-${Date.now().toString(36)}`,
    registered: 0,
  };
  const updated = [created, ...customOnly];
  if (typeof window !== "undefined") {
    localStorage.setItem(CUSTOM_EVENTS_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("campushub:events"));
  }
  return created;
}

export function getCustomOnlyEvents(): Event[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CUSTOM_EVENTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
