import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { pool } from "../../../lib/db";
import { hashSessionToken } from "../../../lib/auth";

export async function GET() {
  const token = (await cookies()).get("lovecco_session")?.value;

  if (!token) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  const tokenHash = hashSessionToken(token);
  const [rows] = await pool.execute(
    `SELECT u.id, u.name, u.username, u.email, u.phone,
            u.profile_image, u.role
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ?
       AND s.expires_at > NOW()
       AND u.status = 'active'
     LIMIT 1`,
    [tokenHash]
  );

  const user = (rows as Array<Record<string, unknown>>)[0];

  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  return NextResponse.json({ user });
}