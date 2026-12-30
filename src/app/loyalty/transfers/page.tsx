import { redirect } from "next/navigation";

/** The transfer history now lives on the Milhas screen. */
export default function LoyaltyTransfersPage() {
  redirect("/loyalty");
}
