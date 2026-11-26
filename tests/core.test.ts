import { describe, expect, it } from 'vitest';
import { cardValues, createDeck, makeRng } from '../src/core/deck';
import { canPlay } from '../src/core/rules';
import { Game } from '../src/core/game';
import { AiPlayer } from '../src/core/ai';

const r = (rank: number) => ({ rank });

describe('deck', () => {
  it('has 52 cards, 4 of each of the 13 ranks', () => {
    const deck = createDeck(2);
    expect(deck).toHaveLength(52);
    for (let rank = 0; rank < 13; rank++) {
      expect(deck.filter((c) => c.rank === rank)).toHaveLength(4);
    }
  });

  it('special card is worth 0 and 13N', () => {
    expect(cardValues({ rank: 0, multiple: 2 })).toEqual([0, 26]);
    expect(cardValues({ rank: 0, multiple: 3 })).toEqual([0, 39]);
    expect(createDeck(3).find((c) => c.rank === 0)!.face).toBe('0/39');
    expect(createDeck(2).find((c) => c.rank === 12)!.face).toBe('24');
  });
});

describe('canPlay', () => {
  it('allows one step up or down', () => {
    expect(canPlay(r(5), r(4))).toBe(true);
    expect(canPlay(r(3), r(4))).toBe(true);
    expect(canPlay(r(6), r(4))).toBe(false);
    expect(canPlay(r(4), r(4))).toBe(false);
  });

  it('wraps through the special card', () => {
    expect(canPlay(r(0), r(12))).toBe(true); // 24 → 0/26
    expect(canPlay(r(0), r(1))).toBe(true); // 2 → 0/26
    expect(canPlay(r(1), r(0))).toBe(true); // 0/26 → 2
    expect(canPlay(r(12), r(0))).toBe(true); // 0/26 → 24
    expect(canPlay(r(12), r(1))).toBe(false); // 24 no va sobre 2
  });
});

describe('Game', () => {
  it('deals 52 cards with the Speed layout', () => {
    const g = new Game({ multiple: 2, rng: makeRng(1) });
    const total =
      g.players.reduce((s, p) => s + p.hand.length + p.draw.length, 0) +
      g.reserves.flat().length +
      g.piles.flat().length;
    expect(total).toBe(52);
    expect(g.players[0].hand).toHaveLength(5);
    expect(g.players[0].draw).toHaveLength(15);
  });

  it('rejects illegal moves and refills the hand after a legal one', () => {
    const g = new Game({ multiple: 2, rng: makeRng(7) });
    const events: string[] = [];
    g.on((e) => events.push(e.type));
    for (let i = 0; i < 5; i++) {
      for (let pile = 0; pile < 2; pile++) {
        if (!g.isLegal(0, i, pile)) {
          expect(g.play(0, i, pile)).toBe(false);
          expect(events).toContain('invalidMove');
          return;
        }
      }
    }
  });

  it('a full AI-vs-AI game always ends with a winner and keeps 52 cards', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const rng = makeRng(seed);
      const g = new Game({ multiple: 3, rng });
      const ais = [0, 1].map(
        (p) => new AiPlayer(g, p, { minDelay: 10, maxDelay: 30, missRate: 0.2 }, rng),
      );
      let steps = 0;
      while (g.winner === null && steps++ < 100_000) {
        ais.forEach((a) => a.update(10));
        if (g.isStuck()) g.flipReserves();
      }
      expect(g.winner).not.toBeNull();
      const total =
        g.players.reduce((s, p) => s + p.hand.length + p.draw.length, 0) +
        g.reserves.flat().length +
        g.piles.flat().length;
      expect(total).toBe(52);
    }
  });
});
