/**
 * Cartas y mazos de múltiplos.
 *
 * Cada mazo de "múltiplos de N" tiene 13 rangos:
 *   rango 1..12 → valor N×rango
 *   rango 0     → carta especial con dos valores: 0 y 13×N
 * Los rangos forman un círculo 0,1,2,…,12,0, así que la carta especial
 * conecta el valor más alto (12N) con el más bajo (N).
 *
 * Una baraja completa son 52 cartas: 4 copias de cada rango.
 * Los palos no importan por ahora (se guardan para el futuro).
 */

export const RANKS = 13;
export const COPIES = 4;

export interface Card {
  id: number;
  /** 0 = carta especial (0 / 13N); 1..12 = N×rango */
  rank: number;
  /** Mazo al que pertenece (el N de "múltiplos de N"). */
  multiple: number;
  suit: number;
  /**
   * Lo que el jugador ve. Hoy es el número; después puede ser "2+2", "2×2"…
   * Las reglas NUNCA leen este campo, solo `rank`.
   */
  face: string;
}

/** Texto por defecto de la cara de una carta. */
export function defaultFace(rank: number, multiple: number): string {
  return rank === 0 ? `0/${RANKS * multiple}` : String(rank * multiple);
}

/** Valores numéricos que representa la carta (la especial tiene dos). */
export function cardValues(card: Pick<Card, 'rank' | 'multiple'>): number[] {
  return card.rank === 0 ? [0, RANKS * card.multiple] : [card.rank * card.multiple];
}

export function createDeck(multiple: number): Card[] {
  const deck: Card[] = [];
  let id = 0;
  for (let suit = 0; suit < COPIES; suit++) {
    for (let rank = 0; rank < RANKS; rank++) {
      deck.push({ id: id++, rank, multiple, suit, face: defaultFace(rank, multiple) });
    }
  }
  return deck;
}

/** Generador pseudoaleatorio con semilla (mulberry32), para pruebas reproducibles. */
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: T[], rng: () => number = Math.random): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
