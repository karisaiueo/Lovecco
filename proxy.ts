import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { pool } from "./app/lib/db";
import { hashSessionToken } from "./app/lib/auth";

export const config = {
  matcher: "/admin/:path*",
};

export async function proxy(request: NextRequest) {
  const token = request.cookies.get("lovecco_session")?.value;
  if (!token) {
    return NextResponse.redirect(new URL("/?tab=login", request.url));
  }

  try {
    const tokenHash = hashSessionToken(token);

    const [rows] = await pool.execute(
      `SELECT u.role
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?
         AND s.expires_at > NOW()
         AND u.status = 'active'
       LIMIT 1`,
      [tokenHash]
    );

    const role = (rows as { role: string }[])[0]?.role;

    if (role !== "admin") {
      return NextResponse.redirect(new URL("/?tab=login", request.url));
    }
  } catch {
    return NextResponse.redirect(new URL("/?tab=login", request.url));
  }

  return NextResponse.next();
}