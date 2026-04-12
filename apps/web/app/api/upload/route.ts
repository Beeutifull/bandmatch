import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { rateLimit } from "@/lib/rate-limit";

const UPLOAD_DIR = path.join(process.cwd(), "uploads");

const ALLOWED_TYPES: Record<string, { extensions: string[]; maxSize: number; folder: string }> = {
  avatar: {
    extensions: [".jpg", ".jpeg", ".png", ".webp"],
    maxSize: 2 * 1024 * 1024, // 2MB
    folder: "avatars",
  },
  audio: {
    extensions: [".mp3", ".wav", ".ogg", ".m4a"],
    maxSize: 20 * 1024 * 1024, // 20MB
    folder: "audio",
  },
  video: {
    extensions: [".mp4", ".webm"],
    maxSize: 100 * 1024 * 1024, // 100MB
    folder: "video",
  },
  image: {
    extensions: [".jpg", ".jpeg", ".png", ".webp", ".gif"],
    maxSize: 5 * 1024 * 1024, // 5MB
    folder: "images",
  },
};

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { success } = rateLimit(`upload:${session.user.id}`, 20, 60 * 1000);
  if (!success) {
    return NextResponse.json({ error: "Previše upload-a. Sačekajte minut." }, { status: 429 });
  }

  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  const type = formData.get("type") as string | null;

  if (!file) {
    return NextResponse.json({ error: "Fajl nije pronađen" }, { status: 400 });
  }

  if (!type || !ALLOWED_TYPES[type]) {
    return NextResponse.json({ error: "Nevažeći tip uploada" }, { status: 400 });
  }

  const config = ALLOWED_TYPES[type];
  const ext = path.extname(file.name).toLowerCase();

  if (!config.extensions.includes(ext)) {
    return NextResponse.json(
      { error: `Dozvoljeni formati: ${config.extensions.join(", ")}` },
      { status: 400 }
    );
  }

  if (file.size > config.maxSize) {
    const maxMB = Math.round(config.maxSize / (1024 * 1024));
    return NextResponse.json(
      { error: `Maksimalna veličina: ${maxMB}MB` },
      { status: 400 }
    );
  }

  const fileName = `${randomUUID()}${ext}`;
  const folderPath = path.join(UPLOAD_DIR, config.folder);
  const filePath = path.join(folderPath, fileName);

  await mkdir(folderPath, { recursive: true });

  const bytes = await file.arrayBuffer();
  await writeFile(filePath, Buffer.from(bytes));

  const url = `/api/uploads/${config.folder}/${fileName}`;

  return NextResponse.json({ url, fileName, size: file.size });
}
