import { NextResponse } from "next/server";
import { pool } from "../../../lib/db";
import { getSessionUser } from "../../../lib/session";

const EMAIL_RE = /^\S+@\S+\.\S+$/;

async function requireAdmin() {
  const user = await getSessionUser();

  if (!user) {
    return { user, error: NextResponse.json({ message: "Unauthorized." }, { status: 401 }) };
  }

  if (user.role !== "admin") {
    return { user, error: NextResponse.json({ message: "Forbidden." }, { status: 403 }) };
  }

  return { user, error: null };
}

// Cek apakah kolom ada di tabel users (mis. kolom opsional seperti bio).
async function usersTableHasColumn(columnName: string): Promise<boolean> {
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS c
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'users'
       AND COLUMN_NAME = ?`,
    [columnName]
  );
  return Number((rows as any[])[0]?.c ?? 0) > 0;
}

const BASE_SELECT = `id, name, username, email, phone, profile_image, role, status, created_at, updated_at`;

function mapUser(row: any, hasBio: boolean) {
  return {
    id: row.id,
    name: row.name,
    username: row.username,
    email: row.email,
    phone: row.phone,
    profile_image: row.profile_image ?? null,
    role: row.role,
    status: row.status,
    bio: hasBio ? (row.bio ?? "") : null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

// GET /api/admin/profile
// Ambil data profil admin yang sedang login.
export async function GET() {
  try {
    const { user: sessionUser, error } = await requireAdmin();
    if (error) return error;

    const hasBio = await usersTableHasColumn("bio");
    const select = hasBio ? `${BASE_SELECT}, bio` : BASE_SELECT;

    const [rows] = await pool.execute(
      `SELECT ${select} FROM users WHERE id = ? LIMIT 1`,
      [sessionUser!.id]
    );
    const row = (rows as any[])[0];

    if (!row) {
      return NextResponse.json({ message: "User not found." }, { status: 404 });
    }

    return NextResponse.json({ data: mapUser(row, hasBio) });
  } catch (error: any) {
    console.error("GET /api/admin/profile error:", error);
    return NextResponse.json(
      { message: error?.message || "Gagal mengambil data profil." },
      { status: 500 }
    );
  }
}

// PATCH /api/admin/profile
// Update nama, email, telepon, bio admin yang sedang login.
export async function PATCH(request: Request) {
  try {
    const { user: sessionUser, error } = await requireAdmin();
    if (error) return error;

    const body = await request.json();

    const name = body.name === undefined ? undefined : String(body.name).trim();
    const username =
      body.username === undefined
        ? undefined
        : String(body.username).trim().toLowerCase();
    const email = body.email === undefined ? undefined : String(body.email).trim().toLowerCase();
    const phone = body.phone === undefined ? undefined : String(body.phone).trim();
    const bio = body.bio === undefined ? undefined : String(body.bio).trim();

    if (name !== undefined && !name) {
      return NextResponse.json({ message: "Nama tidak boleh kosong." }, { status: 400 });
    }
    if (name !== undefined && name.length > 100) {
      return NextResponse.json({ message: "Nama terlalu panjang (maks 100 karakter)." }, { status: 400 });
    }
    if (email !== undefined && !EMAIL_RE.test(email)) {
      return NextResponse.json({ message: "Format email tidak valid." }, { status: 400 });
    }
    if (email !== undefined && email.length > 150) {
      return NextResponse.json({ message: "Email terlalu panjang (maks 150 karakter)." }, { status: 400 });
    }
    if (username !== undefined && username.length > 50) {
      return NextResponse.json({ message: "Username terlalu panjang (maks 50 karakter)." }, { status: 400 });
    }
    if (phone !== undefined && phone.length > 30) {
      return NextResponse.json({ message: "Nomor telepon terlalu panjang (maks 30 karakter)." }, { status: 400 });
    }
    if (bio !== undefined && bio.length > 2000) {
      return NextResponse.json({ message: "Bio terlalu panjang (maks 2000 karakter)." }, { status: 400 });
    }

    // Email tidak boleh dipakai akun lain (kecuali diri sendiri).
    if (email !== undefined) {
      const [dup] = await pool.execute(
        `SELECT id FROM users WHERE email = ? AND id <> ? LIMIT 1`,
        [email, sessionUser!.id]
      );
      if ((dup as unknown[]).length > 0) {
        return NextResponse.json(
          { message: "Email sudah digunakan oleh akun lain." },
          { status: 409 }
        );
      }
    }

    const hasBio = await usersTableHasColumn("bio");

    const sets: string[] = [];
    const params: (string | null)[] = [];

    if (name !== undefined) {
      sets.push("name = ?");
      params.push(name);
    }
    if (username !== undefined) {
      sets.push("username = ?");
      params.push(username || null);
    }
    if (email !== undefined) {
      sets.push("email = ?");
      params.push(email);
    }
    if (phone !== undefined) {
      sets.push("phone = ?");
      params.push(phone || null);
    }
    if (bio !== undefined && hasBio) {
      sets.push("bio = ?");
      params.push(bio || null);
    }

    if (sets.length === 0) {
      return NextResponse.json({ message: "Tidak ada data yang diubah." }, { status: 400 });
    }

    params.push(sessionUser!.id);
    await pool.execute(`UPDATE users SET ${sets.join(", ")} WHERE id = ?`, params);

    const select = hasBio ? `${BASE_SELECT}, bio` : BASE_SELECT;
    const [rows] = await pool.execute(
      `SELECT ${select} FROM users WHERE id = ? LIMIT 1`,
      [sessionUser!.id]
    );
    const row = (rows as any[])[0];

    return NextResponse.json({
      message: "Profil berhasil disimpan.",
      data: mapUser(row, hasBio),
    });
  } catch (error: any) {
    console.error("PATCH /api/admin/profile error:", error);
    return NextResponse.json(
      { message: error?.message || "Gagal menyimpan profil." },
      { status: 500 }
    );
  }
}

export const PUT = PATCH;