import { Button } from "@/components/ui/button";
import type { Person } from "../types";
import { toCents } from "../unifiedTransactionForm/billing";
import { SplitPeopleFields } from "../unifiedTransactionForm/fields";
import {
  addSplit,
  removeSplit,
  setSplitShare,
  splitRemainingCents,
  startSplit,
} from "./splitShares";
import type { BulkRow } from "./types";

type Props = {
  row: BulkRow;
  people: Person[];
  locked: boolean;
  onChange: (patch: Partial<BulkRow>) => void;
};

/** "Dividir" under a card purchase and, once split, who pays what: as on the single entry form. */
export function RowSplit({ row, people, locked, onChange }: Props) {
  const toggle = () => onChange(row.splits ? { splits: null } : startSplit(row, people));

  return (
    <fieldset disabled={locked} className="m-0 flex min-w-0 max-w-md flex-col gap-2 border-0 p-0">
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-fit"
        disabled={!row.splits && toCents(row.amount) <= 0}
        onClick={toggle}
      >
        {row.splits ? "Cancelar divisão" : "Dividir"}
      </Button>
      {row.splits && (
        <SplitPeopleFields
          people={people}
          splitRows={row.splits}
          remainingCents={splitRemainingCents(row)}
          onAddPerson={(id) => onChange(addSplit(row, id))}
          onRemovePerson={(index) => onChange(removeSplit(row, index))}
          onAmountChange={(index, value) => onChange(setSplitShare(row, index, value))}
        />
      )}
    </fieldset>
  );
}
