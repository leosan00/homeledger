import {
  Activity,
  CreditCard,
  Download,
  Inbox,
  List,
  type LucideIcon,
  MessageCircle,
  Plane,
  Receipt,
  Tag,
  Users,
} from "lucide-react";
import { PENDING_HREF } from "./PendingCountBadge";

export type NavItem = { href: string; label: string; icon: LucideIcon };
export type NavGroup = { label?: string; items: NavItem[] };

export const NAV_GROUPS: NavGroup[] = [
  {
    items: [
      { href: "/dashboard", label: "Visão geral", icon: Activity },
      { href: "/chat", label: "Assistente", icon: MessageCircle },
    ],
  },
  {
    label: "Lançamentos",
    items: [
      { href: "/transactions", label: "Transações", icon: List },
      { href: PENDING_HREF, label: "Caixa de entrada", icon: Inbox },
      { href: "/billing-import", label: "Importar extrato", icon: Download },
    ],
  },
  {
    label: "Cartões",
    items: [
      { href: "/installments", label: "Faturas", icon: Receipt },
      { href: "/credit-cards", label: "Cartões", icon: CreditCard },
      { href: "/loyalty", label: "Milhas", icon: Plane },
    ],
  },
  {
    label: "Configurações",
    items: [
      { href: "/categories", label: "Categorias", icon: Tag },
      { href: "/people", label: "Pessoas", icon: Users },
    ],
  },
];

/** Where the mobile "+" opens the new-transaction form. */
export const NEW_TRANSACTION_HREF = "/transactions?new=1";

export function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
