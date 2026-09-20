import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { pool } from "../../../../lib/db";
import { getSessionUser } from "../../../../lib/session";

const MAX_SIZE = 5 * 1024 * 1024; // 5 MB = 5242880 byte
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

// POST /api/admin/profile/photo
// Upload foto profil admin yang sedang login.
// Foto disimpan di public/uploads/profiles, path-nya di-UPDATE ke
// kolom users.profile_image.
export async function POST(request: Request) {
  try {
    const sessionUser = await getSessionUser();

    if (!sessionUser) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }

    if (sessionUser.role !== "admin") {
      return NextResponse.json({ message: "Forbidden." }, { status: 403 });
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { message: "File foto tidak ditemukan." },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { message: "Tipe file harus berupa gambar (jpg, png, webp, gif)." },
        { status: 400 }
      );
    }

    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { message: "Foto maks 5 MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const ext = path.extname(file.name) || ".jpg";
    const fileName = `${sessionUser.id}-${randomUUID()}${ext}`;
    const uploadDir = path.join(process.cwd(), "public", "uploads", "profiles");
    const filePath = path.join(uploadDir, fileName);

    await mkdir(uploadDir, { recursive: true });
    await writeFile(filePath, buffer);

    const publicPath = `/uploads/profiles/${fileName}`;

    await pool.execute(
      `UPDATE users SET profile_image = ? WHERE id = ?`,
      [publicPath, sessionUser.id]
    );

    return NextResponse.json({
      message: "Foto profil berhasil diperbarui.",
      profile_image: publicPath,
    });
  } catch (error) {
    console.error("ADMIN_PROFILE_PHOTO_UPLOAD_ERROR", error);
    return NextResponse.json(
      { message: "Gagal mengunggah foto profil." },
      { status: 500 }
    );
  }
}