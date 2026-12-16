/** Turns texts into vectors that are close when the texts mean similar things. */
export interface IEmbedder {
  embed(texts: string[]): Promise<number[][]>;
}
