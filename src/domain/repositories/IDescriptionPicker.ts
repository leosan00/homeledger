export type PickItem = { description: string; category: string | null };

export interface IDescriptionPicker {
  /** The positions, in `items`, of those that answer the search. */
  pick(search: string, items: PickItem[]): Promise<number[]>;
}
