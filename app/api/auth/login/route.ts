import crypto from "crypto";
import { NextResponse } from "next/server";
import { pool } from "../../../lib/db";
import { createSessionToken, verifyPassword } from "../../../lib/auth";

const COOKIE_NAME = "lovecco_session";
const SESSION_DAYS = 30;

type UserRow = {
  id: string;
  name: string;
  username: string | null;
  email: string;
  phone: string | null;
  password_hash: string;
  role: "customer" | "admin";
  status: "active" | "blocked";
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const identifier = String(body.identifier ?? body.name ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");

    if (!identifier || !password) {
      return NextResponse.json({ message: "Name, username, or email and password are required." }, { status: 400 });
    }

    const [rows] = await pool.execute(
      `SELECT id, name, username, email, phone, password_hash, role, status
       FROM users
       WHERE LOWER(email) = ? OR LOWER(username) = ? OR LOWER(name) = ?
       LIMIT 1`,
      [identifier, identifier, identifier]
    );

    const user = (rows as UserRow[])[0];

    if (!user || !verifyPassword(password, user.password_hash)) {
      return NextResponse.json({ message: "Invalid login credentials." }, { status: 401 });
    }

    if (user.status !== "active") {
      return NextResponse.json({ message: "This account is blocked." }, { status: 403 });
    }

    const { token, tokenHash } = createSessionToken();
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

    await pool.execute(
      `INSERT INTO sessions (id, user_id, token_hash, expires_at)
       VALUES (?, ?, ?, ?)`,
      [crypto.randomUUID(), user.id, tokenHash, expiresAt]
    );

    const response = NextResponse.json({
      message: "Login successful.",
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });

    response.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_DAYS * 24 * 60 * 60,
    });

    return response;
  } catch (error) {
    console.error("LOGIN_ERROR", error);
    return NextResponse.json({ message: "Unable to log in." }, { status: 500 });
  }
}