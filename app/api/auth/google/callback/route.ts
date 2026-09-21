import crypto from "crypto";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { pool } from "../../../../lib/db";
import { createSessionToken } from "../../../../lib/auth";

const STATE_COOKIE = "lovecco_google_state";
const SESSION_COOKIE = "lovecco_session";
const SESSION_DAYS = 30;

type GoogleUserInfo = {
  sub: string;
  email: string;
  email_verified?: boolean;
  name?: string;
  picture?: string | null;
};

type UserRow = {
  id: string;
  email: string;
  name: string;
  google_id: string | null;
  role: "customer" | "admin";
  status: "active" | "blocked";
};

function errorRedirect(
  request: NextRequest,
  url: string
): NextResponse {
  const response = NextResponse.redirect(
    new URL(url, request.url)
  );
  response.cookies.delete(STATE_COOKIE);
  return response;
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;

    const code = searchParams.get("code");
    const state = searchParams.get("state");
    const googleError = searchParams.get("error");

    const storedState =
      request.cookies.get(STATE_COOKIE)?.value;

    if (
      !code ||
      googleError ||
      !state ||
      !storedState ||
      state !== storedState
    ) {
      return errorRedirect(
        request,
        "/?tab=login&error=google_denied"
      );
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      return errorRedirect(
        request,
        "/?tab=login&error=google_not_configured"
      );
    }

    const baseUrl = request.nextUrl.origin;
    const redirectUri = `${baseUrl}/api/auth/google/callback`;

    let userInfo: GoogleUserInfo;

    const tokenResponse = await fetch(
      "https://oauth2.googleapis.com/token",
      {
        method: "POST",
        headers: {
          "Content-Type":
            "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: "authorization_code",
        }),
      }
    );

    if (!tokenResponse.ok) {
      console.error(
        "GOOGLE_OAUTH_TOKEN_EXCHANGE_FAILED",
        tokenResponse.status
      );
      throw new Error(
        "Failed to exchange authorization code."
      );
    }

    const tokens = (await tokenResponse.json()) as {
      access_token?: string;
    };

    if (!tokens.access_token) {
      throw new Error("Missing access token.");
    }

    const profileResponse = await fetch(
      "https://www.googleapis.com/oauth2/v3/userinfo",
      {
        headers: {
          Authorization: `Bearer ${tokens.access_token}`,
        },
      }
    );

    if (!profileResponse.ok) {
      throw new Error("Failed to fetch Google profile.");
    }

    const parsed = (await profileResponse.json()) as
      | GoogleUserInfo
      | null;

    if (!parsed || !parsed.sub) {
      throw new Error("Invalid Google profile.");
    }

    userInfo = parsed;

    const email = String(userInfo.email ?? "")
      .trim()
      .toLowerCase();

    if (!email || !userInfo.email_verified) {
      return errorRedirect(
        request,
        "/?tab=login&error=google_email_unverified"
      );
    }

    const name =
      String(userInfo.name ?? "").trim() ||
      email.split("@")[0] ||
      "Google User";
    const picture = userInfo.picture ?? null;
    const googleId = userInfo.sub;

    const [existingRows] = await pool.execute(
      `SELECT id, email, name, google_id, role, status
       FROM users
       WHERE google_id = ? OR email = ?
       LIMIT 1`,
      [googleId, email]
    );

    const existing = (existingRows as UserRow[])[0];

    let userId: string;

    if (existing) {
      if (existing.status !== "active") {
        return errorRedirect(
          request,
          "/?tab=login&error=blocked"
        );
      }

      userId = existing.id;

      if (!existing.google_id) {
        await pool.execute(
          `UPDATE users SET google_id = ?, updated_at = NOW() WHERE id = ?`,
          [googleId, userId]
        );
      }
    } else {
      userId = crypto.randomUUID();

      await pool.execute(
        `INSERT INTO users (id, name, username, email, password_hash, profile_image, google_id, role, status)
         VALUES (?, ?, NULL, ?, NULL, ?, ?, 'customer', 'active')`,
        [userId, name, email, picture, googleId]
      );
    }

    const { token, tokenHash } = createSessionToken();
    const expiresAt = new Date(
      Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000
    );

    await pool.execute(
      `INSERT INTO sessions (id, user_id, token_hash, expires_at)
       VALUES (?, ?, ?, ?)`,
      [crypto.randomUUID(), userId, tokenHash, expiresAt]
    );

    const response = NextResponse.redirect(
      new URL("/?tab=login", request.url)
    );

    response.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_DAYS * 24 * 60 * 60,
    });

    response.cookies.delete(STATE_COOKIE);

    return response;
  } catch (error) {
    console.error("GOOGLE_LOGIN_ERROR", error);
    return errorRedirect(
      request,
      "/?tab=login&error=google_failed"
    );
  }
}