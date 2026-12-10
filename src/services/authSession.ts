import type { AuthSession } from "../models/auth.model";
import { environment } from "@environment";

type SessionListener = (session: AuthSession | null) => void;

interface StoredAuthState {
  session: AuthSession;
  lastInteractionAt: number;
}

const STORAGE_KEY = "sigocalco.auth.session";
const idleTimeoutMilliseconds = environment.sessionIdleTimeoutMinutes * 60 * 1000;
const listeners = new Set<SessionListener>();

function removeStoredSession(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {

  }
}

function hasExpired(value: AuthSession, interactionAt: number): boolean {
  const now = Date.now();
  const serverExpiresAt = Date.parse(value.sessionExpiresAt);

  if (!Number.isFinite(serverExpiresAt) || !Number.isFinite(interactionAt) || interactionAt <= 0 || interactionAt > now) {
    return true;
  }

  const idleExpired =  now - interactionAt >= idleTimeoutMilliseconds;
  const serverExpired = now >= serverExpiresAt;

  return idleExpired || serverExpired;
}

function restoreSession(): StoredAuthState | null {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);

    if (!stored) {
      return null;
    }

    const data: Partial<StoredAuthState> = JSON.parse(stored);
    const storedSession = data?.session;
    const interactionAt = data?.lastInteractionAt;

    if (!storedSession || typeof storedSession.accessToken !== "string" || typeof storedSession.refreshToken !== "string" || typeof storedSession.sessionExpiresAt !== "string" || !storedSession.user || !Array.isArray(storedSession.menuOptions) || typeof interactionAt !== "number") {
      removeStoredSession();
      return null;
    }

    if (hasExpired(storedSession, interactionAt)) {
      removeStoredSession();
      return null;
    }

    return {
      session: storedSession,
      lastInteractionAt: interactionAt,
    };
  } catch {
    removeStoredSession();
    return null;
  }
}

const restoredState = restoreSession();

let session: AuthSession | null = restoredState?.session ?? null;
let lastInteractionAt = restoredState?.lastInteractionAt ?? 0;
let sessionRevision = 0;

function persistSession(): void {
  if (!session) {
    removeStoredSession();
    return;
  }

  const data: StoredAuthState = {
    session,
    lastInteractionAt,
  };

  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {

  }
}

function notify(): void {
  listeners.forEach((listener) => listener(session));
}

export function getSession(): AuthSession | null {
  return session;
}

export function getSessionRevision(): number {
  return sessionRevision;
}

export function startSession(value: AuthSession): void {
  sessionRevision++;
  session = value;
  lastInteractionAt = Date.now();
  persistSession();
  notify();
}

export function isSessionExpired(): boolean {
  if (!session) {
    return true;
  }

  return hasExpired(session, lastInteractionAt);
}

export function registerLocalActivity(): boolean {
  if (!session || isSessionExpired()) {
    return false;
  }

  lastInteractionAt = Date.now();

  persistSession();

  return true;
}

export function replaceSession(value: AuthSession, expectedRevision: number): boolean {
  if (!session || sessionRevision !== expectedRevision || isSessionExpired()) {
    return false;
  }

  session = value;

  persistSession();
  notify();

  return true;
}

export function updateSessionExpiration(sessionExpiresAt: string, expectedRevision: number): void {
  if (!session || sessionRevision !== expectedRevision) {
    return;
  }

  session = {
    ...session,
    sessionExpiresAt,
  };

  persistSession();
  notify();
}

export function clearSession(expectedRevision?: number): void {
  if (expectedRevision !== undefined && expectedRevision !== sessionRevision) {
    return;
  }

  removeStoredSession();

  if (!session) {
    return;
  }

  sessionRevision++;
  session = null;
  lastInteractionAt = 0;

  notify();
}

export function subscribeSession(listener: SessionListener): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}