import { RANKS, type Card } from './deck';

/**
 * Una carta se puede jugar si su rango está a un paso (arriba o abajo)
 * del rango de la carta en la pila, dando la vuelta al círculo.
 * Ej. en ×2: sobre 8 → 6 o 10; sobre 24 → 22 o 0/26; sobre 0/26 → 2 o 24.
 */
export function canPlay(card: Pick<Card, 'rank'>, top: Pick<Card, 'rank'>): boolean {
  const diff = (card.rank - top.rank + RANKS) % RANKS;
  return diff === 1 || diff === RANKS - 1;
}
