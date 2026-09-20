import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { pool } from "../../../lib/db";
import { hashSessionToken } from "../../../lib/auth";

export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get("lovecco_session")?.value;

  if (token) {
    await pool.execute("DELETE FROM sessions WHERE token_hash = ?", [hashSessionToken(token)]);
  }

  const response = NextResponse.json({ message: "Logged out." });
  response.cookies.set("lovecco_session", "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });

  return response;
}
