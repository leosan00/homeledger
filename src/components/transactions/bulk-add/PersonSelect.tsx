import { Select } from "@/components/ui/select";
import type { Person } from "../types";

type Props = {
  value: string;
  onChange: (value: string) => void;
  people: Person[];
  disabled?: boolean;
  id?: string;
};

export function PersonSelect({ value, onChange, people, disabled, id }: Props) {
  return (
    <Select
      id={id}
      aria-label="Pessoa"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
    >
      <option value="">Pessoa</option>
      {people.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </Select>
  );
}
