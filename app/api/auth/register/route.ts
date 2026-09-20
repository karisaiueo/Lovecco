import crypto from "crypto";
import { NextResponse } from "next/server";
import { pool } from "../../../lib/db";
import { createSessionToken, hashPassword } from "../../../lib/auth";

const COOKIE_NAME = "lovecco_session";
const SESSION_DAYS = 30;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const username = String(body.username ?? "").trim().toLowerCase();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");

    if (!name || !email || !password) {
      return NextResponse.json({ message: "Name, email, and password are required." }, { status: 400 });
    }

    if (name.length > 100 || email.length > 150 || username.length > 50) {
      return NextResponse.json({ message: "One or more fields are too long." }, { status: 400 });
    }

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return NextResponse.json({ message: "Please enter a valid email address." }, { status: 400 });
    }

    if (password.length < 8) {
      return NextResponse.json({ message: "Password must be at least 8 characters." }, { status: 400 });
    }

    const [existing] = await pool.execute(
      "SELECT id FROM users WHERE email = ? OR (? <> '' AND username = ?) LIMIT 1",
      [email, username, username]
    );

    if ((existing as unknown[]).length > 0) {
      return NextResponse.json({ message: "Email or username is already registered." }, { status: 409 });
    }

    const userId = crypto.randomUUID();
    const passwordHash = hashPassword(password);

    await pool.execute(
      `INSERT INTO users (id, name, username, email, password_hash, role, status)
       VALUES (?, ?, ?, ?, ?, 'customer', 'active')`,
      [userId, name, username || null, email, passwordHash]
    );

    const { token, tokenHash } = createSessionToken();
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

    await pool.execute(
      `INSERT INTO sessions (id, user_id, token_hash, expires_at)
       VALUES (?, ?, ?, ?)`,
      [crypto.randomUUID(), userId, tokenHash, expiresAt]
    );

    const response = NextResponse.json({
      message: "Account created successfully.",
      user: { id: userId, name, username: username || null, email, role: "customer" },
    }, { status: 201 });

    response.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_DAYS * 24 * 60 * 60,
    });

    return response;
  } catch (error) {
    console.error("REGISTER_ERROR", error);
    return NextResponse.json({ message: "Unable to create account." }, { status: 500 });
  }
}
