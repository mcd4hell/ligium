import { currentUser } from "@/lib/auth";
import { readUpload, uploadPattern, uploadTypes } from "@/lib/uploads";
import { useTurso } from "@/lib/public-demo";

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const m = uploadPattern.exec(file);
  if (!m) return new Response("Bulunamadı", { status: 404 });
  const viewer = useTurso ? await currentUser() : null;
  const photo = readUpload(file, viewer?.id ?? null);
  if (!photo) return new Response("Bulunamadı", { status: 404 });
  return new Response(photo.bytes, {
    headers: {
      "Content-Type": uploadTypes[m[1]],
      "Cache-Control": photo.published ? "public, max-age=300" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
