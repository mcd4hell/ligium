import type { Metadata } from "next";
import { Container } from "@/components/ui";
import { ToolHeader } from "@/components/tools/tool-kit";
import { StandingsTool } from "@/components/tools/standings-tool";

export const metadata: Metadata = {
  title: "Puan tablosu hesaplayıcı",
  description: "Takımları ve maç sonuçlarını gir, puan durumu otomatik hesaplansın. Ücretsiz, üyelik gerektirmez.",
};

export default function Page() {
  return (
    <Container className="py-12">
      <ToolHeader title="Puan tablosu hesaplayıcı" text="Takımları yaz, maç sonuçlarını gir. Puan, averaj ve form anında hesaplanır. Veriler tarayıcında saklanır; bağlantıyla paylaşabilir ya da PNG olarak indirebilirsin." />
      <StandingsTool />
    </Container>
  );
}
