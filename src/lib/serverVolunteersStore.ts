import type { AuthUser, VolunteerEngagement } from "@/types/campus";
import { readJsonStore, writeJsonStore } from "@/lib/serverJsonStore";
import { listServerVolunteerAccounts } from "@/lib/serverAuthStore";
import { getServerEvents } from "@/lib/serverEventsStore";
import type { Event } from "@/data/events";

const VOLUNTEERS_FILE = "volunteers.json";

type VolunteerMap = Record<string, VolunteerEngagement>;

function isEventActive(ev?: Event): boolean {
  return Boolean(ev && ev.status !== "ended");
}

function readVolunteersMap(): VolunteerMap {
  const stored = readJsonStore<VolunteerMap>(VOLUNTEERS_FILE, {});
  return stored && typeof stored === "object" ? stored : {};
}

function writeVolunteersMap(map: VolunteerMap): void {
  writeJsonStore(VOLUNTEERS_FILE, map);
}

function ensureVolunteerRecord(
  map: VolunteerMap,
  user: Pick<AuthUser, "email" | "firstName" | "lastName" | "usn" | "department">
): { record: VolunteerEngagement; changed: boolean } {
  const key = user.email.trim().toLowerCase();
  const existing = map[key];
  if (!existing) {
    const created: VolunteerEngagement = {
      email: key,
      firstName: user.firstName,
      lastName: user.lastName,
      usn: user.usn,
      department: user.department,
      loggedIn: false,
      locked: false,
    };
    map[key] = created;
    return { record: created, changed: true };
  }

  let changed = false;
  if (
    existing.firstName !== user.firstName ||
    existing.lastName !== user.lastName ||
    existing.usn !== user.usn ||
    existing.department !== user.department
  ) {
    map[key] = {
      ...existing,
      firstName: user.firstName,
      lastName: user.lastName,
      usn: user.usn,
      department: user.department,
    };
    changed = true;
  }
  return { record: map[key], changed };
}

/** Auto-unlocks any volunteer whose assigned event was marked ended or removed */
function reconcileLocks(map: VolunteerMap): boolean {
  const events = getServerEvents();
  const byId = new Map(events.map((e) => [e.id, e]));
  let changed = false;

  for (const [key, rec] of Object.entries(map)) {
    if (rec.assignedEventId && rec.locked === undefined) {
      map[key] = { ...rec, locked: true };
      changed = true;
    }

    const current = map[key];
    if (current.assignedEventId) {
      const ev = byId.get(current.assignedEventId);
      if (!isEventActive(ev)) {
        map[key] = {
          ...current,
          lastCompletedEventTitle: current.assignedEventTitle || ev?.title || current.lastCompletedEventTitle,
          assignedEventId: undefined,
          assignedEventTitle: undefined,
          assignedEventDate: undefined,
          assignedEventVenue: undefined,
          assignedBy: undefined,
          assignedAt: undefined,
          locked: false,
          lockedBy: undefined,
        };
        changed = true;
      } else if (
        ev &&
        (current.assignedEventTitle !== ev.title ||
          current.assignedEventDate !== ev.date ||
          current.assignedEventVenue !== ev.venue)
      ) {
        map[key] = {
          ...current,
          assignedEventTitle: ev.title,
          assignedEventDate: ev.date,
          assignedEventVenue: ev.venue,
        };
        changed = true;
      }
    }
  }
  return changed;
}

export function recordVolunteerLogin(user: AuthUser): VolunteerEngagement | null {
  if (user.role !== "volunteer") return null;
  const map = readVolunteersMap();
  ensureVolunteerRecord(map, user);
  reconcileLocks(map);

  const key = user.email.trim().toLowerCase();
  const now = new Date().toISOString();
  map[key] = {
    ...map[key],
    loggedIn: true,
    lastLoginAt: now,
    lastSeenAt: now,
  };
  writeVolunteersMap(map);
  return map[key];
}

export function touchVolunteerSession(user: AuthUser): VolunteerEngagement | null {
  if (user.role !== "volunteer") return null;
  const map = readVolunteersMap();
  ensureVolunteerRecord(map, user);
  reconcileLocks(map);

  const key = user.email.trim().toLowerCase();
  const now = new Date().toISOString();
  map[key] = {
    ...map[key],
    loggedIn: true,
    lastSeenAt: now,
  };
  writeVolunteersMap(map);
  return map[key];
}

export function recordVolunteerLogout(email: string): void {
  const key = email.trim().toLowerCase();
  const map = readVolunteersMap();
  if (!map[key]) return;
  map[key] = {
    ...map[key],
    loggedIn: false,
    lastLogoutAt: new Date().toISOString(),
  };
  writeVolunteersMap(map);
}

export function listServerVolunteers(): VolunteerEngagement[] {
  const map = readVolunteersMap();
  let changed = false;

  for (const acc of listServerVolunteerAccounts()) {
    const res = ensureVolunteerRecord(map, acc);
    if (res.changed) changed = true;
  }

  if (reconcileLocks(map)) {
    changed = true;
  }

  if (changed) {
    writeVolunteersMap(map);
  }

  return Object.values(map).sort((a, b) => {
    if (a.loggedIn !== b.loggedIn) return a.loggedIn ? -1 : 1;
    if (Boolean(a.assignedEventId) !== Boolean(b.assignedEventId)) {
      return a.assignedEventId ? -1 : 1;
    }
    return `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`);
  });
}

export function getServerVolunteerByEmail(email: string): VolunteerEngagement | null {
  const key = email.trim().toLowerCase();
  return listServerVolunteers().find((v) => v.email.toLowerCase() === key) || null;
}

export function assignVolunteerToEvent(params: {
  volunteerEmail: string;
  eventId: string;
  assignedBy: string;
}): {
  success: boolean;
  status: number;
  error?: string;
  volunteer?: VolunteerEngagement;
} {
  const volKey = params.volunteerEmail.trim().toLowerCase();
  const map = readVolunteersMap();

  const knownAccount = listServerVolunteerAccounts().find(
    (acc) => acc.email.toLowerCase() === volKey
  );
  if (knownAccount) {
    ensureVolunteerRecord(map, knownAccount);
  }

  reconcileLocks(map);

  const volunteer = map[volKey];
  if (!volunteer) {
    return {
      success: false,
      status: 404,
      error: "Volunteer account not found.",
    };
  }

  const events = getServerEvents();
  const targetEvent = events.find((e) => e.id === params.eventId);
  if (!targetEvent) {
    return {
      success: false,
      status: 404,
      error: "Selected event does not exist.",
    };
  }
  if (targetEvent.status === "ended") {
    return {
      success: false,
      status: 400,
      error: `"${targetEvent.title}" has already ended. Choose an ongoing event.`,
    };
  }

  const isLocked = volunteer.locked ?? Boolean(volunteer.assignedEventId);

  // If unassigned but explicitly locked by Admin, block self-assignment (Admin can still assign)
  if (!volunteer.assignedEventId && isLocked && params.assignedBy === "self") {
    return {
      success: false,
      status: 403,
      error: "Your console is locked by Admin. Ask Admin to unlock or assign an event.",
    };
  }

  if (volunteer.assignedEventId) {
    if (volunteer.assignedEventId === targetEvent.id) {
      map[volKey] = {
        ...volunteer,
        locked: true,
        lockedBy: params.assignedBy,
      };
      writeVolunteersMap(map);
      return { success: true, status: 200, volunteer: map[volKey] };
    }
    if (isLocked) {
      return {
        success: false,
        status: 403,
        error: `Locked to "${volunteer.assignedEventTitle}". Unlock the volunteer or end that event before changing.`,
      };
    }
  }

  const now = new Date().toISOString();
  const updated: VolunteerEngagement = {
    ...volunteer,
    assignedEventId: targetEvent.id,
    assignedEventTitle: targetEvent.title,
    assignedEventDate: targetEvent.date,
    assignedEventVenue: targetEvent.venue,
    assignedBy: params.assignedBy,
    assignedAt: now,
    locked: true,
    lockedBy: params.assignedBy,
  };

  map[volKey] = updated;
  writeVolunteersMap(map);

  return { success: true, status: 200, volunteer: updated };
}

export function setVolunteerLockServer(params: {
  volunteerEmail: string;
  locked: boolean;
  adminEmail: string;
}): {
  success: boolean;
  status: number;
  error?: string;
  volunteer?: VolunteerEngagement;
} {
  const volKey = params.volunteerEmail.trim().toLowerCase();
  const map = readVolunteersMap();

  const knownAccount = listServerVolunteerAccounts().find(
    (acc) => acc.email.toLowerCase() === volKey
  );
  if (knownAccount) {
    ensureVolunteerRecord(map, knownAccount);
  }

  reconcileLocks(map);

  const volunteer = map[volKey];
  if (!volunteer) {
    return { success: false, status: 404, error: "Volunteer account not found." };
  }

  const updated: VolunteerEngagement = {
    ...volunteer,
    locked: params.locked,
    lockedBy: params.adminEmail,
  };

  map[volKey] = updated;
  writeVolunteersMap(map);
  return { success: true, status: 200, volunteer: updated };
}

export function releaseVolunteersForEndedEvent(eventId: string): number {
  const map = readVolunteersMap();
  let released = 0;

  for (const [key, rec] of Object.entries(map)) {
    if (rec.assignedEventId === eventId) {
      map[key] = {
        ...rec,
        lastCompletedEventTitle: rec.assignedEventTitle || rec.lastCompletedEventTitle,
        assignedEventId: undefined,
        assignedEventTitle: undefined,
        assignedEventDate: undefined,
        assignedEventVenue: undefined,
        assignedBy: undefined,
        assignedAt: undefined,
        locked: false,
        lockedBy: undefined,
      };
      released++;
    }
  }

  if (released > 0) {
    writeJsonStore(VOLUNTEERS_FILE, map);
  }
  return released;
}
