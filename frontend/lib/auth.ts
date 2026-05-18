import { createSiweMessage } from "viem/siwe";
import { baseSepolia } from "wagmi/chains";

export type UserRole = "hospital" | "owner" | "viewer";

export interface SessionPayload {
  address: `0x${string}`;
  displayName: string;
  role: UserRole;
}

/**
 * Builds and returns a signed SIWE message then exchanges it with the server
 * for a JWT session cookie.
 *
 * @param address  The connected account address
 * @param signMessage  wagmi's signMessage action (from useSignMessage().signMessageAsync)
 */
export async function signIn(
  address: `0x${string}`,
  signMessage: (args: { message: string }) => Promise<`0x${string}`>,
): Promise<SessionPayload> {
  // 1. Get a fresh nonce from the server
  const nonceRes = await fetch("/api/auth/nonce");
  if (!nonceRes.ok) throw new Error("Could not reach authentication server");
  const { nonce } = (await nonceRes.json()) as { nonce: string };

  // 2. Build the EIP-4361 message
  const message = createSiweMessage({
    address,
    chainId: baseSepolia.id,
    domain: window.location.host,
    nonce,
    uri: window.location.origin,
    version: "1",
    statement: "Sign in to Onchain FL",
  });

  // 3. Sign it (triggers the passkey/Smart Wallet UI)
  const signature = await signMessage({ message });

  // 4. Submit to the server; server verifies, issues httpOnly cookie
  const verifyRes = await fetch("/api/auth/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, signature }),
  });

  if (!verifyRes.ok) {
    const { error } = (await verifyRes.json().catch(() => ({ error: "Verification failed" }))) as {
      error: string;
    };
    throw new Error(error ?? "Sign-in verification failed");
  }

  return (await verifyRes.json()) as SessionPayload;
}

/** Clears the session cookie by calling the sign-out endpoint. */
export async function signOut(): Promise<void> {
  await fetch("/api/auth/sign-out", { method: "POST" });
}
