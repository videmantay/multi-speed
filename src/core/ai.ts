/**
 * Rival controlado por la computadora. Usa exactamente las mismas
 * reglas que el jugador (Game.legalMoves / Game.play).
 */
import type { Game } from './game';

export interface AiProfile {
  /** Milisegundos que tarda en "pensar" cada jugada (mín–máx). */
  minDelay: number;
  maxDelay: number;
  /** Probabilidad (0–1) de no ver una jugada válida y dejar pasar el turno. */
  missRate: number;
}

export class AiPlayer {
  private timer = 0;
  private wait: number;

  constructor(
    private game: Game,
    private player: number,
    private profile: AiProfile,
    private rng: () => number = Math.random,
  ) {
    this.wait = this.nextDelay();
  }

  private nextDelay() {
    const { minDelay, maxDelay } = this.profile;
    return minDelay + this.rng() * (maxDelay - minDelay);
  }

  /** Llamar en cada frame con los ms transcurridos. */
  update(dtMs: number): void {
    if (this.game.winner !== null) return;
    this.timer += dtMs;
    if (this.timer < this.wait) return;
    this.timer = 0;
    this.wait = this.nextDelay();

    const moves = this.game.legalMoves(this.player);
    if (moves.length === 0) {
      // Como el jugador humano: dice "¡No tengo!" y espera al otro.
      if (!this.game.flipRequests[this.player]) this.game.requestFlip(this.player);
      return;
    }
    if (this.rng() < this.profile.missRate) return;
    const m = moves[Math.floor(this.rng() * moves.length)];
    this.game.play(this.player, m.handIndex, m.pile);
  }
}
