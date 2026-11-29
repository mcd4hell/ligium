import fs from "node:fs";
import path from "node:path";
import { dataDir } from "@/lib/db";

const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const m = /^[\w-]+\.(jpg|png|webp)$/.exec(file);
  if (!m) return new Response("Bulunamadı", { status: 404 });
  const full = path.join(dataDir(), "uploads", file);
  try {
    const buf = fs.readFileSync(full);
    return new Response(buf, {
      headers: {
        "Content-Type": TYPES[m[1]],
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Bulunamadı", { status: 404 });
  }
}
