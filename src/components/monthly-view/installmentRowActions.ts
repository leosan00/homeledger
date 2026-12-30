type ActionItem = { label: string; onClick: () => void; variant?: "destructive" };

type InstallmentLike = { id: string; isPaid: boolean };

type Input<T extends InstallmentLike> = {
  inst: T;
  loadingId: string | null;
  handleDelete: (id: string) => void;
  handleMarkPaid: (id: string) => void;
  onEditInstallment?: (inst: T) => void;
  onEditPurchase?: (inst: T) => void;
};

/**
 * Menu items for one card-installment row: edit the installment, edit the whole purchase,
 * mark it paid (only while unpaid) and delete.
 */
export function buildInstallmentRowActions<T extends InstallmentLike>({
  inst,
  loadingId,
  handleDelete,
  handleMarkPaid,
  onEditInstallment,
  onEditPurchase,
}: Input<T>): ActionItem[] {
  const busy = loadingId === inst.id;
  const actions: ActionItem[] = [];
  if (onEditInstallment)
    actions.push({ label: "Editar parcela", onClick: () => onEditInstallment(inst) });
  if (onEditPurchase) actions.push({ label: "Editar compra", onClick: () => onEditPurchase(inst) });
  if (!inst.isPaid)
    actions.push({
      label: busy ? "Salvando…" : "Marcar pago",
      onClick: () => handleMarkPaid(inst.id),
    });
  actions.push({
    label: busy ? "Excluindo…" : "Excluir",
    onClick: () => handleDelete(inst.id),
    variant: "destructive",
  });
  return actions;
}
