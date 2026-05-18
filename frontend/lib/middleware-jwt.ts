/**
 * Lightweight JWT verifier for Next.js Edge middleware.
 * Uses Web Crypto (available in the Edge Runtime) instead of jose,
 * which pulls in Node.js-only compression streams.
 * Only handles HS256 — matching what lib/jwt.ts issues.
 */

function base64UrlDecode(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/");
  const padding = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + "=".repeat(padding));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

export async function verifyMiddlewareToken(
  token: string,
  secret: string,
): Promise<Record<string, unknown> | null> {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const [header, payload, sig] = parts as [string, string, string];

    const keyData = new TextEncoder().encode(secret);
    const key = await crypto.subtle.importKey(
      "raw",
      keyData,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );

    const dataToVerify = new TextEncoder().encode(`${header}.${payload}`);
    const sigBytes = base64UrlDecode(sig);

    const valid = await crypto.subtle.verify("HMAC", key, sigBytes.buffer as ArrayBuffer, dataToVerify);
    if (!valid) return null;

    const decoded = JSON.parse(
      new TextDecoder().decode(base64UrlDecode(payload)),
    ) as Record<string, unknown>;

    // Check expiry
    if (typeof decoded.exp === "number" && decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    return decoded;
  } catch {
    return null;
  }
}
