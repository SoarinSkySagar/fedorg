import { NextResponse } from "next/server";
import { createNonce } from "@/lib/nonce-store";

export function GET() {
  const nonce = createNonce();
  return NextResponse.json({ nonce });
}
