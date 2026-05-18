import { NextRequest, NextResponse } from "next/server";
import { createPublicClient, http } from "viem";
import { baseSepolia } from "wagmi/chains";
import { parseSiweMessage, validateSiweMessage } from "viem/siwe";
import { consumeNonce } from "@/lib/nonce-store";
import { createSessionToken, COOKIE_NAME } from "@/lib/jwt";
import type { SessionPayload, UserRole } from "@/lib/auth";

const publicClient = createPublicClient({
  chain: baseSepolia,
  transport: http(process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC_URL || "https://sepolia.base.org"),
});

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { message?: string; signature?: string };
    if (!body.message || !body.signature) {
      return NextResponse.json({ error: "Missing message or signature" }, { status: 400 });
    }

    const siweMessage = parseSiweMessage(body.message);
    if (!siweMessage.nonce || !siweMessage.address) {
      return NextResponse.json({ error: "Invalid message format" }, { status: 400 });
    }

    // Verify nonce was issued by us and hasn't been used
    if (!consumeNonce(siweMessage.nonce)) {
      return NextResponse.json({ error: "Invalid or expired nonce" }, { status: 400 });
    }

    // Validate message fields (domain, URI, chain, expiration)
    const isValid = validateSiweMessage({
      message: siweMessage,
      address: siweMessage.address,
      domain: req.headers.get("host") ?? undefined,
    });
    if (!isValid) {
      return NextResponse.json({ error: "Message validation failed" }, { status: 400 });
    }

    // Verify the signature on-chain (supports both EOAs and smart wallets via EIP-1271)
    const verified = await publicClient.verifyMessage({
      address: siweMessage.address,
      message: body.message,
      signature: body.signature as `0x${string}`,
    });
    if (!verified) {
      return NextResponse.json({ error: "Signature verification failed" }, { status: 401 });
    }

    const payload: SessionPayload = {
      address: siweMessage.address,
      displayName: "Hospital",
      role: "hospital" as UserRole,
    };

    const token = await createSessionToken(payload);

    const isProd = process.env.NODE_ENV === "production";
    const response = NextResponse.json(payload);
    response.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isProd,
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: "/",
    });

    return response;
  } catch (err) {
    console.error("[auth/verify]", err);
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}
