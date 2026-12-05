/**
 * Humor del jefe según cómo va la partida. Lógica pura: la escena
 * solo pregunta el humor y cambia la cara / el sonido.
 */
import type { Game, GameEvent } from './game';

export type Mood = 'neutral' | 'laugh' | 'angry' | 'sad';
export const MOODS: Mood[] = ['neutral', 'laugh', 'angry', 'sad'];

export interface MoodOptions {
  /** Ventaja en cartas a partir de la cual el jefe se ríe o se pone triste. */
  bigLead: number;
  /** Tiempo mínimo entre cambios de cara (ms). */
  minGap: number;
  /** Cuánto dura una reacción de momento (ms). */
  pulseMs: number;
  /** Jugadas seguidas del jugador en `streakWindow` ms que lo enojan. */
  streak: number;
  streakWindow: number;
}

export const DEFAULT_MOOD_OPTIONS: MoodOptions = {
  bigLead: 5,
  minGap: 2500,
  pulseMs: 1800,
  streak: 3,
  streakWindow: 3500,
};

const REACTION_GAP = 400;

export class MoodTracker {
  mood: Mood = 'neutral';
  private now = 0;
  private lastChange = -Infinity;
  private pulse: { mood: Mood; until: number } | null = null;
  private humanPlays: number[] = [];
  private final: Mood | null = null;
  private opts: MoodOptions;

  constructor(
    private game: Game,
    private human: number,
    private boss: number,
    opts: Partial<MoodOptions> = {},
  ) {
    this.opts = { ...DEFAULT_MOOD_OPTIONS, ...opts };
  }

  /** Pasarle cada evento del juego. */
  onEvent(e: GameEvent): void {
    const { human } = this;
    switch (e.type) {
      case 'invalidMove':
        if (e.player === human) this.setPulse('laugh');
        break;
      case 'flipRequested':
        // "¡No tengo!" pero sí tenía jugada: el jefe se burla.
        if (e.player === human && this.game.legalMoves(human).length > 0) this.setPulse('laugh');
        break;
      case 'cardPlayed':
        if (e.player === human) {
          this.humanPlays = [...this.humanPlays, this.now].filter((t) => this.now - t <= this.opts.streakWindow);
          if (this.humanPlays.length >= this.opts.streak) {
            this.humanPlays = [];
            this.setPulse('angry');
          }
        }
        break;
      case 'gameOver':
        this.final = e.winner === this.boss ? 'laugh' : 'sad';
        break;
    }
  }

  private setPulse(mood: Mood) {
    this.pulse = { mood, until: this.now + this.opts.pulseMs };
  }

  /** Humor de fondo según la ventaja del jefe. */
  private baseMood(): Mood {
    const lead = this.game.cardsLeft(this.human) - this.game.cardsLeft(this.boss);
    if (lead >= this.opts.bigLead) return 'laugh';
    if (lead <= -this.opts.bigLead) return 'sad';
    return 'neutral';
  }

  /**
   * Avanza el reloj. Devuelve el humor nuevo si cambió, o null.
   * Las reacciones de momento ganan sobre el humor de fondo.
   */
  update(dtMs: number): Mood | null {
    this.now += dtMs;
    let want: Mood;
    if (this.final) {
      want = this.final;
    } else {
      if (this.pulse && this.now >= this.pulse.until) this.pulse = null;
      want = this.pulse?.mood ?? this.baseMood();
      // Las reacciones de momento casi no esperan; el humor de fondo sí, para no parpadear.
      const gap = this.pulse ? REACTION_GAP : this.opts.minGap;
      if (want === this.mood || this.now - this.lastChange < gap) return null;
    }
    if (want === this.mood) return null;
    this.mood = want;
    this.lastChange = this.now;
    return want;
  }
}
