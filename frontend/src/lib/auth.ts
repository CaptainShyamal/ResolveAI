export type OperatorRole = "admin" | "agent" | "analyst";

export interface OperatorSession {
  name: string;
  email: string;
  role: OperatorRole;
  signedInAt: string;
}

const SESSION_KEY = "resolveai_operator_session";

export const DEMO_PROFILES: Array<{
  label: string;
  name: string;
  email: string;
  role: OperatorRole;
}> = [
  {
    label: "Demo Admin",
    name: "Demo Admin",
    email: "admin@resolveai.demo",
    role: "admin",
  },
  {
    label: "Support Agent",
    name: "Sarah Chen",
    email: "agent@resolveai.demo",
    role: "agent",
  },
  {
    label: "Support Analyst",
    name: "David Kim",
    email: "analyst@resolveai.demo",
    role: "analyst",
  },
];

export function getSession(): OperatorSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.email === "string" && typeof parsed.name === "string") {
      return parsed as OperatorSession;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveSession(session: OperatorSession): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

export function getInitials(name: string): string {
  const parts = (name || "DA").trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return (parts[0].slice(0, 2) || "DA").toUpperCase();
}
