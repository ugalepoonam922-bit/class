export const SESSION_COOKIE_NAME = "classrescue_session";
export const ACCOUNTS_COOKIE_NAME = "classrescue_accounts";

export interface DemoAccount {
  username: string;
  password: string;
  role: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  { username: "admin", password: "admin123", role: "Admin" },
  { username: "coordinator", password: "coord123", role: "Coordinator" },
  { username: "hod", password: "hod123", role: "HOD" },
  { username: "principal", password: "principal123", role: "Principal" },
  { username: "faculty", password: "faculty123", role: "Faculty" },
];

export const DEMO_USERNAME = "admin";
export const DEMO_PASSWORD = "admin123";

export interface StoredAccount {
  username: string;
  passwordHash: string;
  role: string;
}

function getSecret(): string {
  return process.env.SESSION_SECRET || "classrescue-demo-dev-secret-change-in-prod";
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + "=".repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function signValue(payload: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  return toBase64Url(new Uint8Array(sig));
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function hashPassword(
  username: string,
  password: string
): Promise<string> {
  const data = `${getSecret()}:${username.toLowerCase()}:${password}`;
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(data)
  );
  return toBase64Url(new Uint8Array(digest));
}

export function findDemoAccount(username: string): DemoAccount | undefined {
  const lower = username.trim().toLowerCase();
  return DEMO_ACCOUNTS.find((a) => a.username.toLowerCase() === lower);
}

export async function createSessionToken(username: string): Promise<string> {
  const payload = JSON.stringify({
    u: username,
    exp: Date.now() + 1000 * 60 * 60 * 24, // 24 hours
  });
  const encoded = toBase64Url(new TextEncoder().encode(payload));
  const sig = await signValue(encoded);
  return `${encoded}.${sig}`;
}

export async function verifySessionToken(
  token: string | undefined
): Promise<{ username: string } | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  try {
    const expectedSig = await signValue(encoded);
    if (!constantTimeEqual(providedSig, expectedSig)) return null;

    const json = new TextDecoder().decode(fromBase64Url(encoded));
    const data = JSON.parse(json) as { u?: string; exp?: number };
    if (!data.u || typeof data.exp !== "number" || data.exp < Date.now()) {
      return null;
    }
    return { username: data.u };
  } catch {
    return null;
  }
}

export async function createAccountsToken(
  accounts: StoredAccount[]
): Promise<string> {
  const encoded = toBase64Url(
    new TextEncoder().encode(JSON.stringify(accounts.slice(-15)))
  );
  const sig = await signValue(encoded);
  return `${encoded}.${sig}`;
}

export async function verifyAccountsToken(
  token: string | undefined
): Promise<StoredAccount[]> {
  if (!token) return [];
  const parts = token.split(".");
  if (parts.length !== 2) return [];
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return [];

  try {
    const expectedSig = await signValue(encoded);
    if (!constantTimeEqual(providedSig, expectedSig)) return [];

    const json = new TextDecoder().decode(fromBase64Url(encoded));
    const parsed = JSON.parse(json) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is StoredAccount =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as StoredAccount).username === "string" &&
        typeof (item as StoredAccount).passwordHash === "string" &&
        typeof (item as StoredAccount).role === "string"
    );
  } catch {
    return [];
  }
}

export { constantTimeEqual };
