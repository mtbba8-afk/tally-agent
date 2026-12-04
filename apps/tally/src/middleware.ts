import { NextResponse, type NextRequest } from "next/server";

const COOKIE = "tally_sid";

export function middleware(request: NextRequest) {
  const existing = request.cookies.get(COOKIE)?.value;
  const sessionId = existing && /^[a-zA-Z0-9-]{8,80}$/.test(existing) ? existing : crypto.randomUUID();
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-tally-sid", sessionId);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  if (!existing) {
    response.cookies.set(COOKIE, sessionId, {
      httpOnly: true,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
