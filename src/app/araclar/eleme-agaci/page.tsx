import type { Metadata } from "next";
import { Container } from "@/components/ui";
import { ToolHeader } from "@/components/tools/tool-kit";
import { KnockoutTool } from "@/components/tools/knockout-tool";

export const metadata: Metadata = {
  title: "Eleme ağacı oluşturucu",
  description: "4 ila 32 takımlık kupa eleme ağacı oluştur, skorları gir, kazananlar otomatik ilerlesin. Ücretsiz.",
};

export default function Page() {
  return (
    <Container className="py-12">
      <ToolHeader title="Eleme ağacı oluşturucu" text="Takımları ekle, kurayı çek, skorları gir. Kazanan bir sonraki tura kendiliğinden geçer, beraberlikte penaltı sonucu sorulur." />
      <KnockoutTool />
    </Container>
  );
}
