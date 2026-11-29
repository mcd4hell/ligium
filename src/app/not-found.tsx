import Link from "next/link";
import { Container } from "@/components/ui";

export default function NotFound() {
  return (
    <Container className="py-24 text-center">
      <p className="display text-[8rem] leading-none text-turf/20 tnum">404</p>
      <h1 className="mt-2 text-2xl font-bold">Bu sayfa bulunamadı</h1>
      <p className="mx-auto mt-2 max-w-md text-ink-2">Bağlantı hatalı olabilir ya da lig yayından kaldırılmış olabilir.</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/ligler" className="btn btn-primary">Liglere göz at</Link>
        <Link href="/" className="btn btn-ghost">Ana sayfa</Link>
      </div>
    </Container>
  );
}
