"use client";

import { events as defaultEvents, type Event } from "@/data/events";

const EVENTS_STORE_KEY = "campushub_events_v2";

function initializeEvents(): Event[] {
  if (typeof window === "undefined") return defaultEvents;
  try {
    const raw = localStorage.getItem(EVENTS_STORE_KEY);
    if (!raw) {
      localStorage.setItem(EVENTS_STORE_KEY, JSON.stringify(defaultEvents));
      return defaultEvents;
    }
    const parsed = JSON.parse(raw) as Event[];
    return Array.isArray(parsed) ? parsed : defaultEvents;
  } catch {
    return defaultEvents;
  }
}

export function getAllEvents(): Event[] {
  return initializeEvents();
}

export function getEventById(id: string): Event | undefined {
  return getAllEvents().find((e) => e.id === id);
}

export function addCustomEvent(newEvent: Omit<Event, "id" | "registered">): Event {
  const current = initializeEvents();
  const created: Event = {
    ...newEvent,
    id: `custom-${Date.now().toString(36)}`,
    registered: 0,
  };
  const updated = [created, ...current];
  if (typeof window !== "undefined") {
    localStorage.setItem(EVENTS_STORE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("campushub:events"));
  }
  return created;
}

export function updateEvent(id: string, patch: Partial<Event>): Event | null {
  const current = initializeEvents();
  const idx = current.findIndex((e) => e.id === id);
  if (idx === -1) return null;

  const updatedItem: Event = {
    ...current[idx],
    ...patch,
    id: current[idx].id,
  };
  const updated = [...current];
  updated[idx] = updatedItem;

  if (typeof window !== "undefined") {
    localStorage.setItem(EVENTS_STORE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("campushub:events"));
  }
  return updatedItem;
}

export function removeEvent(id: string): boolean {
  const current = initializeEvents();
  const filtered = current.filter((e) => e.id !== id);
  if (filtered.length === current.length) return false;

  if (typeof window !== "undefined") {
    localStorage.setItem(EVENTS_STORE_KEY, JSON.stringify(filtered));
    window.dispatchEvent(new Event("campushub:events"));
  }
  return true;
}

export function resetDefaultEvents(): Event[] {
  if (typeof window !== "undefined") {
    localStorage.setItem(EVENTS_STORE_KEY, JSON.stringify(defaultEvents));
    window.dispatchEvent(new Event("campushub:events"));
  }
  return defaultEvents;
}
