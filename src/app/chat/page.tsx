import { ChatPanel } from "@/components/chat/ChatPanel";
import { PageHeader } from "@/components/ui/page-header";

export default function ChatPage() {
  return (
    <div className="flex flex-col">
      <PageHeader
        eyebrow="Assistente"
        title="Pergunte sobre seus gastos"
        description="Um mês por pergunta, por categoria ou pessoa"
      />
      <ChatPanel />
    </div>
  );
}
