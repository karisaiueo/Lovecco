import { cookies } from "next/headers";
import { pool } from "./db";
import { hashSessionToken } from "./auth";

export type SessionUser = {
  id: string;
  name: string;
  username: string | null;
  email: string;
  phone: string | null;
  profile_image: string | null;
  role: "customer" | "admin";
  status: "active" | "blocked";
};

// Ambil user yang sedang login berdasarkan cookie session.
// Return null kalau belum login / session expired / akun diblokir.
export async function getSessionUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get("lovecco_session")?.value;
  if (!token) return null;

  const tokenHash = hashSessionToken(token);

  const [rows] = await pool.execute(
    `SELECT u.id, u.name, u.username, u.email, u.phone,
            u.profile_image, u.role, u.status
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ?
       AND s.expires_at > NOW()
       AND u.status = 'active'
     LIMIT 1`,
    [tokenHash]
  );

  const row = (rows as SessionUser[])[0];

  if (!row) return null;

  return {
    id: row.id,
    name: row.name,
    username: row.username,
    email: row.email,
    phone: row.phone,
    profile_image: row.profile_image,
    role: row.role,
    status: row.status,
  };
}

// Hanya ambil user_id, dipakai untuk cek autentikasi ringan.
export async function getSessionUserId(): Promise<string | null> {
  const user = await getSessionUser();
  return user?.id ?? null;
}