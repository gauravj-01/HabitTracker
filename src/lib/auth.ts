import { NextRequest, NextResponse } from "next/server";

export function checkAuth(req: NextRequest): NextResponse | null {
  const secret = process.env.API_SECRET?.trim();
  if (!secret) return null;

  const headerToken = req.headers.get("x-api-key")?.trim();
  const queryToken = req.nextUrl.searchParams.get("token")?.trim();

  if (headerToken === secret || queryToken === secret) {
    return null;
  }

  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
