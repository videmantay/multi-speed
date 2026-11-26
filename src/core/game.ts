/**
 * Estado y reglas de una partida de Speed con múltiplos.
 * Lógica pura: no sabe nada de Phaser, sonido ni red.
 *
 * Cada jugador es solo un índice que "envía jugadas" con play().
 * Hoy el jugador 1 es la IA; mañana puede ser alguien por red.
 */
import { createDeck, shuffle, type Card } from './deck';
import { canPlay } from './rules';

export const HAND_SIZE = 5;
export const DRAW_SIZE = 15;
export const RESERVE_SIZE = 5;

export interface PlayerState {
  hand: Card[];
  draw: Card[];
}

export type GameEvent =
  | { type: 'cardPlayed'; player: number; card: Card; pile: number }
  | { type: 'invalidMove'; player: number; handIndex: number; pile: number }
  | { type: 'handRefilled'; player: number }
  | { type: 'reserveFlipped' }
  | { type: 'gameOver'; winner: number };

export type Listener = (e: GameEvent) => void;

export interface GameOptions {
  multiple: number;
  rng?: () => number;
}

export class Game {
  readonly multiple: number;
  players: PlayerState[];
  /** Pilas del centro; la carta de arriba es el último elemento. */
  piles: Card[][];
  /** Montones de reserva a los lados. */
  reserves: Card[][];
  winner: number | null = null;
  private listeners: Listener[] = [];
  private rng: () => number;

  constructor(opts: GameOptions) {
    this.multiple = opts.multiple;
    this.rng = opts.rng ?? Math.random;
    const deck = shuffle(createDeck(opts.multiple), this.rng);
    const take = (n: number) => deck.splice(0, n);

    this.players = [0, 1].map(() => ({ hand: take(HAND_SIZE), draw: take(DRAW_SIZE) }));
    this.reserves = [take(RESERVE_SIZE), take(RESERVE_SIZE)];
    this.piles = [take(1), take(1)];
  }

  on(fn: Listener): () => void {
    this.listeners.push(fn);
    return () => (this.listeners = this.listeners.filter((l) => l !== fn));
  }

  private emit(e: GameEvent) {
    for (const l of this.listeners) l(e);
  }

  top(pile: number): Card {
    const p = this.piles[pile];
    return p[p.length - 1];
  }

  isLegal(player: number, handIndex: number, pile: number): boolean {
    const card = this.players[player]?.hand[handIndex];
    return !!card && !!this.piles[pile] && canPlay(card, this.top(pile));
  }

  /** Todas las jugadas legales de un jugador. */
  legalMoves(player: number): { handIndex: number; pile: number }[] {
    const moves: { handIndex: number; pile: number }[] = [];
    this.players[player].hand.forEach((_, handIndex) => {
      for (let pile = 0; pile < this.piles.length; pile++) {
        if (this.isLegal(player, handIndex, pile)) moves.push({ handIndex, pile });
      }
    });
    return moves;
  }

  /** Intenta jugar una carta. Devuelve true si se aceptó. */
  play(player: number, handIndex: number, pile: number): boolean {
    if (this.winner !== null) return false;
    if (!this.isLegal(player, handIndex, pile)) {
      this.emit({ type: 'invalidMove', player, handIndex, pile });
      return false;
    }
    const p = this.players[player];
    const [card] = p.hand.splice(handIndex, 1);
    this.piles[pile].push(card);
    this.emit({ type: 'cardPlayed', player, card, pile });

    if (p.draw.length > 0) {
      p.hand.push(p.draw.shift()!);
      this.emit({ type: 'handRefilled', player });
    }
    if (p.hand.length === 0 && p.draw.length === 0) {
      this.winner = player;
      this.emit({ type: 'gameOver', winner: player });
    }
    return true;
  }

  /** Nadie puede jugar: hay que voltear la reserva. */
  isStuck(): boolean {
    return this.winner === null && this.players.every((_, i) => this.legalMoves(i).length === 0);
  }

  /**
   * Voltea una carta de cada reserva sobre las pilas del centro.
   * Si las reservas se acabaron, se rearman con las pilas del centro
   * (dejando solo la carta de arriba de cada una).
   */
  flipReserves(): void {
    if (this.reserves.some((r) => r.length === 0)) {
      const recycled = this.piles.flatMap((p) => p.splice(0, p.length - 1));
      const mixed = shuffle([...this.reserves.flat(), ...recycled], this.rng);
      const half = Math.ceil(mixed.length / 2);
      this.reserves = [mixed.slice(0, half), mixed.slice(half)];
    }
    for (let i = 0; i < this.piles.length; i++) {
      const c = this.reserves[i].pop();
      if (c) this.piles[i].push(c);
    }
    this.emit({ type: 'reserveFlipped' });
  }

  cardsLeft(player: number): number {
    const p = this.players[player];
    return p.hand.length + p.draw.length;
  }
}
