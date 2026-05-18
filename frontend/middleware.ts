import { type NextRequest, NextResponse } from "next/server";
import { COOKIE_NAME } from "@/lib/jwt";
import { verifyMiddlewareToken } from "@/lib/middleware-jwt";

export const config = {
  matcher: ["/dashboard/:path*"],
};

const AUTH_SECRET =
  process.env.AUTH_SECRET ?? "dev-secret-change-in-production-min-32-chars!!";

export async function middleware(request: NextRequest) {
  const token = request.cookies.get(COOKIE_NAME)?.value;

  if (!token) {
    const next = encodeURIComponent(request.nextUrl.pathname + request.nextUrl.search);
    return NextResponse.redirect(new URL(`/?next=${next}`, request.url));
  }

  const session = await verifyMiddlewareToken(token, AUTH_SECRET);
  if (!session) {
    const next = encodeURIComponent(request.nextUrl.pathname + request.nextUrl.search);
    const response = NextResponse.redirect(new URL(`/?next=${next}`, request.url));
    response.cookies.delete(COOKIE_NAME);
    return response;
  }

  return NextResponse.next();
}
