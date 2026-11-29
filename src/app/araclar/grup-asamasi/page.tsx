import type { Metadata } from "next";
import { Container } from "@/components/ui";
import { ToolHeader } from "@/components/tools/tool-kit";
import { GroupsTool } from "@/components/tools/groups-tool";

export const metadata: Metadata = {
  title: "Grup aşaması oluşturucu",
  description: "Kura çek, grup maçlarını gir, gruptan çıkan takımlar eleme eşleşmelerine aktarılsın. Ücretsiz.",
};

export default function Page() {
  return (
    <Container className="py-12">
      <ToolHeader title="Grup aşaması oluşturucu" text="Takımları gruplara dağıt, grup maçlarının skorlarını gir. Gruplardan çıkanlar çapraz eşleşmeyle eleme turuna hazırlanır." />
      <GroupsTool />
    </Container>
  );
}
