export const SESSION_COOKIE_NAME = "classrescue_session";
export const DEMO_USERNAME = "admin";
export const DEMO_PASSWORD = "admin123";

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
    if (providedSig.length !== expectedSig.length) return null;

    // Constant-time comparison
    let diff = 0;
    for (let i = 0; i < expectedSig.length; i++) {
      diff |= providedSig.charCodeAt(i) ^ expectedSig.charCodeAt(i);
    }
    if (diff !== 0) return null;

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
