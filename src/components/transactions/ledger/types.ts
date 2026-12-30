import type { LedgerRow, LedgerSortDir, LedgerSortKey } from "../ledgerRows";

export type LedgerAction = {
  label: string;
  onClick: () => void;
  variant?: "default" | "destructive";
};

/** What the desktop table and the mobile list both need to draw one page of rows. */
export type LedgerListViewProps = {
  rows: LedgerRow[];
  sortKey: LedgerSortKey;
  sortDir: LedgerSortDir;
  onSort: (key: LedgerSortKey) => void;
  personName: (personId: string | null) => string;
  actionsFor: (row: LedgerRow) => LedgerAction[];
  /** Key of the row with a request in flight (its actions are disabled). */
  busyKey: string | null;
};
