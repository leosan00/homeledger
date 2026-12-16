import { ChatPanel } from "@/components/chat/ChatPanel";
import { PageHeader } from "@/components/ui/page-header";

export default function ChatPage() {
  return (
    <div className="flex flex-col">
      <PageHeader
        eyebrow="Assistente"
        title="Pergunte sobre seus gastos"
        description="Totais por mês ou período, ou busca pela descrição"
      />
      <ChatPanel />
    </div>
  );
}
