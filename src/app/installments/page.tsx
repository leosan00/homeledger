import { cookies } from "next/headers";
import { BillView } from "@/components/credit-cards/BillView";

export default async function InstallmentsPage() {
  const globalPersonId = cookies().get("global-person-id")?.value ?? "";

  return <BillView initialPersonId={globalPersonId} />;
}
