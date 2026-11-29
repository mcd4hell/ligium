import fs from "node:fs";
import path from "node:path";
import { dataDir, get, run } from "./db";
import { useTurso } from "./public-demo";

export const uploadTypes: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
export const uploadPattern = /^[\w-]+\.(jpg|png|webp)$/;

function uploadPath(name: string) {
  return path.join(dataDir(), "uploads", name);
}

export function writeUpload(name: string, bytes: Buffer) {
  if (useTurso) {
    run("INSERT INTO uploads (name, bytes) VALUES (?, ?)", name, bytes);
    return;
  }
  const target = uploadPath(name);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, bytes);
}

export function removeUpload(name: string | null) {
  if (!name || !uploadPattern.test(name)) return;
  if (useTurso) {
    run("DELETE FROM uploads WHERE name = ?", name);
    return;
  }
  try {
    fs.unlinkSync(uploadPath(name));
  } catch {
    /* already gone */
  }
}

export function readUpload(name: string, viewer: number | null) {
  if (useTurso) {
    const result = get<{ bytes: Uint8Array; published: number }>(
      `SELECT u.bytes, l.published FROM uploads u
       JOIN players p ON p.photo = u.name JOIN leagues l ON l.id = p.league_id
       WHERE u.name = ? AND (l.published = 1 OR l.owner_id = ?)`,
      name, viewer,
    );
    return result ? { bytes: Buffer.from(result.bytes), published: result.published === 1 } : null;
  }
  try {
    return { bytes: fs.readFileSync(uploadPath(name)), published: true };
  } catch {
    return null;
  }
}
