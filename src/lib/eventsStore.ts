"use client";

import { events as defaultEvents, type Event } from "@/data/events";
import { getDefaultEventImage, normalizeWhatsappUrl } from "@/lib/eventDefaults";

export { getDefaultEventImage };

const EVENTS_STORE_KEY = "campushub_events_v2";

function saveEventsCache(events: Event[], notify = true): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(EVENTS_STORE_KEY, JSON.stringify(events));
  } catch {
    // Ignore localStorage quota failures; server store holds authoritative data
  }
  if (notify) {
    window.dispatchEvent(new Event("campushub:events"));
  }
}

function initializeEvents(): Event[] {
  if (typeof window === "undefined") return defaultEvents;
  try {
    const raw = localStorage.getItem(EVENTS_STORE_KEY);
    if (!raw) {
      localStorage.setItem(EVENTS_STORE_KEY, JSON.stringify(defaultEvents));
      return defaultEvents;
    }
    const parsed = JSON.parse(raw) as Event[];
    if (!Array.isArray(parsed)) return defaultEvents;

    let changed = false;
    const migrated = parsed.map((ev) => {
      const normalized = normalizeWhatsappUrl(ev.whatsappUrl);
      const image = ev.image?.trim() || getDefaultEventImage(ev.category);
      if (normalized !== ev.whatsappUrl || image !== ev.image) {
        changed = true;
        return { ...ev, whatsappUrl: normalized, image };
      }
      return ev;
    });
    if (changed) {
      saveEventsCache(migrated, false);
    }
    return migrated;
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

/** Sync live events & seat counts across all devices from /api/events */
export async function syncEventsFromServer(): Promise<Event[]> {
  if (typeof window === "undefined") return defaultEvents;
  try {
    const res = await fetch("/api/events", { cache: "no-store" });
    if (!res.ok) return initializeEvents();
    const data = await res.json();
    if (Array.isArray(data.events)) {
      saveEventsCache(data.events, true);
      return data.events as Event[];
    }
  } catch {
    // Fallback cleanly to local cache when offline
  }
  return initializeEvents();
}

export async function createEventOnServer(
  newEvent: Omit<Event, "id" | "registered">
): Promise<{ success: boolean; event?: Event; error?: string }> {
  const res = await fetch("/api/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(newEvent),
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    return { success: false, error: data.error || "Failed to publish event." };
  }
  await syncEventsFromServer();
  return { success: true, event: data.event as Event };
}

export async function updateEventOnServer(
  id: string,
  patch: Partial<Event>
): Promise<{ success: boolean; event?: Event; error?: string }> {
  const res = await fetch("/api/events", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, ...patch }),
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    return { success: false, error: data.error || "Failed to update event." };
  }
  await syncEventsFromServer();
  return { success: true, event: data.event as Event };
}

export async function removeEventOnServer(id: string): Promise<{ success: boolean; error?: string }> {
  const res = await fetch(`/api/events?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    return { success: false, error: data.error || "Failed to remove event." };
  }
  await syncEventsFromServer();
  return { success: true };
}

export async function resetEventsOnServer(): Promise<{ success: boolean; events?: Event[]; error?: string }> {
  const res = await fetch("/api/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "reset" }),
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    return { success: false, error: data.error || "Failed to restore events." };
  }
  if (Array.isArray(data.events)) {
    saveEventsCache(data.events, true);
  }
  return { success: true, events: data.events as Event[] };
}

export function addCustomEvent(newEvent: Omit<Event, "id" | "registered">): Event {
  const current = initializeEvents();
  const created: Event = {
    ...newEvent,
    id: `custom-${Date.now().toString(36)}`,
    registered: 0,
  };
  saveEventsCache([created, ...current], true);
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
  saveEventsCache(updated, true);
  return updatedItem;
}

export function removeEvent(id: string): boolean {
  const current = initializeEvents();
  const filtered = current.filter((e) => e.id !== id);
  if (filtered.length === current.length) return false;
  saveEventsCache(filtered, true);
  return true;
}

export function resetDefaultEvents(): Event[] {
  saveEventsCache(defaultEvents, true);
  return defaultEvents;
}
