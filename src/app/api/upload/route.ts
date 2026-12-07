import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { ensureDataDir } from "@/lib/serverJsonStore";
import { getSessionUserFromCookies } from "@/lib/serverAuthStore";

const UPLOADS_SUBDIR = "uploads";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const fileId = searchParams.get("id")?.trim();
  if (!fileId || !/^[a-zA-Z0-9._-]+$/.test(fileId)) {
    return NextResponse.json({ error: "Invalid file id" }, { status: 400 });
  }

  const uploadsDir = ensureDataDir(UPLOADS_SUBDIR);
  const fullPath = path.join(uploadsDir, fileId);
  if (!fs.existsSync(fullPath)) {
    return NextResponse.json({ error: "Image not found" }, { status: 404 });
  }

  const buffer = fs.readFileSync(fullPath);
  const ext = path.extname(fileId).toLowerCase();
  const contentType =
    ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUserFromCookies();
    if (!user || user.role !== "admin") {
      return NextResponse.json({ success: false, error: "Admin authorization required" }, { status: 403 });
    }

    const body = await req.json();
    const dataUrl = String(body.dataUrl || "");
    const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      return NextResponse.json({ success: false, error: "Invalid image data URL" }, { status: 400 });
    }

    const ext = match[1] === "png" ? "png" : match[1] === "webp" ? "webp" : "jpg";
    const buffer = Buffer.from(match[2], "base64");
    const filename = `event-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
    const uploadsDir = ensureDataDir(UPLOADS_SUBDIR);
    fs.writeFileSync(path.join(uploadsDir, filename), buffer);

    return NextResponse.json({
      success: true,
      url: `/api/upload?id=${encodeURIComponent(filename)}`,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to save image";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
