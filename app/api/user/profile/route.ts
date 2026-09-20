import { NextResponse } from "next/server";
import { pool } from "../../../lib/db";
import { hashPassword, verifyPassword } from "../../../lib/auth";
import { getSessionUserId } from "../../../lib/session";

type UserRow = {
  id: string;
  name: string;
  username: string | null;
  email: string;
  phone: string | null;
  profile_image: string | null;
  role: "customer" | "admin";
};

/* =========================================================
   GET — ambil data profile user yang sedang login
========================================================= */
export async function GET() {
  const userId = await getSessionUserId();

  if (!userId) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const [rows] = await pool.execute(
    `SELECT id, name, username, email, phone, profile_image, role FROM users WHERE id = ? LIMIT 1`,
    [userId]
  );

  const user = (rows as UserRow[])[0];

  if (!user) {
    return NextResponse.json({ message: "User not found." }, { status: 404 });
  }

  return NextResponse.json({ user });
}

/* =========================================================
   PUT — update data profile (nama, username, email, telepon,
   dan opsional ganti password). Hanya UPDATE, tidak ada DELETE
   sama sekali, jadi data lama tidak pernah hilang.
========================================================= */
export async function PUT(request: Request) {
  try {
    const userId = await getSessionUserId();

    if (!userId) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }

    const body = await request.json();

    const name = String(body.name ?? "").trim();
    const username = String(body.username ?? "").trim().toLowerCase();
    const email = String(body.email ?? "").trim().toLowerCase();
    const phone = String(body.phone ?? "").trim();

    const currentPassword = String(body.currentPassword ?? "");
    const newPassword = String(body.newPassword ?? "");
    const confirmNewPassword = String(body.confirmNewPassword ?? "");

    if (!name || !email) {
      return NextResponse.json(
        { message: "Name and email are required." },
        { status: 400 }
      );
    }

    if (
      name.length > 100 ||
      email.length > 150 ||
      username.length > 50 ||
      phone.length > 30
    ) {
      return NextResponse.json(
        { message: "One or more fields are too long." },
        { status: 400 }
      );
    }

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return NextResponse.json(
        { message: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    // Pastikan email/username tidak dipakai akun lain (tapi boleh sama
    // dengan punya diri sendiri, makanya ada "id <> ?").
    const [existing] = await pool.execute(
      `SELECT id FROM users
       WHERE (email = ? OR (? <> '' AND username = ?))
         AND id <> ?
       LIMIT 1`,
      [email, username, username, userId]
    );

    if ((existing as unknown[]).length > 0) {
      return NextResponse.json(
        { message: "Email or username is already used by another account." },
        { status: 409 }
      );
    }

    let passwordUpdateClause = "";
    const params: (string | null)[] = [name, username || null, email, phone || null];

    // Ganti password hanya kalau salah satu field password diisi.
    if (currentPassword || newPassword || confirmNewPassword) {
      if (!currentPassword) {
        return NextResponse.json(
          { message: "Enter your current password to set a new one." },
          { status: 400 }
        );
      }

      if (newPassword.length < 8) {
        return NextResponse.json(
          { message: "New password must be at least 8 characters." },
          { status: 400 }
        );
      }

      if (newPassword !== confirmNewPassword) {
        return NextResponse.json(
          { message: "New password confirmation does not match." },
          { status: 400 }
        );
      }

      const [passwordRows] = await pool.execute(
        `SELECT password_hash FROM users WHERE id = ? LIMIT 1`,
        [userId]
      );
      const passwordRow = (passwordRows as Array<{ password_hash: string }>)[0];

      if (!passwordRow || !verifyPassword(currentPassword, passwordRow.password_hash)) {
        return NextResponse.json(
          { message: "Current password is incorrect." },
          { status: 401 }
        );
      }

      passwordUpdateClause = ", password_hash = ?";
      params.push(hashPassword(newPassword));
    }

    params.push(userId);

    await pool.execute(
      `UPDATE users
       SET name = ?, username = ?, email = ?, phone = ?${passwordUpdateClause}
       WHERE id = ?`,
      params
    );

    const [rows] = await pool.execute(
      `SELECT id, name, username, email, phone, profile_image, role FROM users WHERE id = ? LIMIT 1`,
      [userId]
    );
    const user = (rows as UserRow[])[0];

    return NextResponse.json({
      message: "Profile updated successfully.",
      user,
    });
  } catch (error) {
    console.error("PROFILE_UPDATE_ERROR", error);
    return NextResponse.json(
      { message: "Unable to update profile." },
      { status: 500 }
    );
  }
}