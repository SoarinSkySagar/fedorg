import { generateSiweNonce } from "viem/siwe";

// In-memory nonce store — swap for Redis in production.
// Each nonce expires after 5 minutes to limit replay window.
const store = new Map<string, number>();
const TTL_MS = 5 * 60 * 1000;

export function createNonce(): string {
  const nonce = generateSiweNonce();
  store.set(nonce, Date.now() + TTL_MS);
  return nonce;
}

export function consumeNonce(nonce: string): boolean {
  const expiry = store.get(nonce);
  if (!expiry || Date.now() > expiry) return false;
  store.delete(nonce); // one-time use
  return true;
}
