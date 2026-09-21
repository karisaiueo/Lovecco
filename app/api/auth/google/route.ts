import crypto from "crypto";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const STATE_COOKIE = "lovecco_google_state";
const STATE_MAX_AGE = 600;

// Mulai alur login Google.
// Tombol "Lanjutkan dengan Google" memanggil endpoint ini (POST),
// lalu frontend diarahkan ke URL authorize Google.
export async function POST(request: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return NextResponse.json(
      { message: "Google login is not configured." },
      { status: 501 }
    );
  }

  const baseUrl = request.nextUrl.origin;
  const redirectUri = `${baseUrl}/api/auth/google/callback`;

  const state = crypto.randomBytes(16).toString("hex");

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    access_type: "online",
    prompt: "select_account",
    state,
  });

  const authorizeUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;

  const response = NextResponse.json({ url: authorizeUrl });

  response.cookies.set(STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: STATE_MAX_AGE,
  });

  return response;
}

// Redirect langsung ke Google agar tombol bisa dipakai lewat link biasa.
export async function GET(request: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(
      new URL("/?tab=login&error=google_not_configured", request.url)
    );
  }

  const baseUrl = request.nextUrl.origin;
  const redirectUri = `${baseUrl}/api/auth/google/callback`;

  const state = crypto.randomBytes(16).toString("hex");

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    access_type: "online",
    prompt: "select_account",
    state,
  });

  const authorizeUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;

  const response = NextResponse.redirect(authorizeUrl);

  response.cookies.set(STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: STATE_MAX_AGE,
  });

  return response;
}