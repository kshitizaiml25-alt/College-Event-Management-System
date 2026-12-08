import { events as defaultEvents, type Event } from "@/data/events";
import { getDefaultEventImage, normalizeWhatsappUrl } from "@/lib/eventDefaults";
import { readJsonStore, writeJsonStore } from "@/lib/serverJsonStore";
import { releaseVolunteersForEndedEvent } from "@/lib/serverVolunteersStore";

const EVENTS_FILE = "events.json";

function normalizeEvents(list: Event[]): { events: Event[]; changed: boolean } {
  let changed = false;
  const normalized = list.map((ev) => {
    const whatsappUrl = normalizeWhatsappUrl(ev.whatsappUrl);
    const image = ev.image?.trim() || getDefaultEventImage(ev.category);
    if (whatsappUrl !== ev.whatsappUrl || image !== ev.image) {
      changed = true;
      return { ...ev, whatsappUrl, image };
    }
    return ev;
  });
  return { events: normalized, changed };
}

export function getServerEvents(): Event[] {
  const stored = readJsonStore<Event[] | null>(EVENTS_FILE, null);
  if (!stored || !Array.isArray(stored) || stored.length === 0) {
    writeJsonStore(EVENTS_FILE, defaultEvents);
    return defaultEvents;
  }
  const { events, changed } = normalizeEvents(stored);
  if (changed) {
    writeJsonStore(EVENTS_FILE, events);
  }
  return events;
}

export function getServerEventById(id: string): Event | undefined {
  return getServerEvents().find((e) => e.id === id);
}

export function addServerEvent(newEvent: Omit<Event, "id" | "registered">): Event {
  const current = getServerEvents();
  const created: Event = {
    ...newEvent,
    id: `custom-${Date.now().toString(36)}`,
    image: newEvent.image?.trim() || getDefaultEventImage(newEvent.category),
    whatsappUrl: normalizeWhatsappUrl(newEvent.whatsappUrl),
    registered: 0,
  };
  const updated = [created, ...current];
  writeJsonStore(EVENTS_FILE, updated);
  return created;
}

export function updateServerEvent(id: string, patch: Partial<Event>): Event | null {
  const current = getServerEvents();
  const idx = current.findIndex((e) => e.id === id);
  if (idx === -1) return null;

  const nextCategory = patch.category || current[idx].category;
  const nextStatus = patch.status ?? current[idx].status ?? "ongoing";
  const updatedItem: Event = {
    ...current[idx],
    ...patch,
    id: current[idx].id,
    status: nextStatus,
    endedAt:
      nextStatus === "ended"
        ? current[idx].endedAt || new Date().toISOString()
        : undefined,
    image:
      patch.image !== undefined
        ? patch.image.trim() || getDefaultEventImage(nextCategory)
        : current[idx].image,
    whatsappUrl: normalizeWhatsappUrl(patch.whatsappUrl ?? current[idx].whatsappUrl),
  };

  const updated = [...current];
  updated[idx] = updatedItem;
  writeJsonStore(EVENTS_FILE, updated);
  if (nextStatus === "ended") {
    releaseVolunteersForEndedEvent(id);
  }
  return updatedItem;
}

export function incrementServerEventRegistered(id: string): Event | null {
  const current = getServerEvents();
  const idx = current.findIndex((e) => e.id === id);
  if (idx === -1) return null;

  const updatedItem: Event = {
    ...current[idx],
    registered: (Number(current[idx].registered) || 0) + 1,
  };
  const updated = [...current];
  updated[idx] = updatedItem;
  writeJsonStore(EVENTS_FILE, updated);
  return updatedItem;
}

export function decrementServerEventRegistered(id: string): Event | null {
  const current = getServerEvents();
  const idx = current.findIndex((e) => e.id === id);
  if (idx === -1) return null;

  const nextCount = Math.max(0, (Number(current[idx].registered) || 0) - 1);
  const updatedItem: Event = {
    ...current[idx],
    registered: nextCount,
  };
  const updated = [...current];
  updated[idx] = updatedItem;
  writeJsonStore(EVENTS_FILE, updated);
  return updatedItem;
}

export function removeServerEvent(id: string): boolean {
  const current = getServerEvents();
  const filtered = current.filter((e) => e.id !== id);
  if (filtered.length === current.length) return false;
  writeJsonStore(EVENTS_FILE, filtered);
  releaseVolunteersForEndedEvent(id);
  return true;
}

export function resetServerDefaultEvents(): Event[] {
  writeJsonStore(EVENTS_FILE, defaultEvents);
  return defaultEvents;
}
