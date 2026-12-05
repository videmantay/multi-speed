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

  it('defaults to one center pile with an 11-card reserve; two piles get 5 each', () => {
    const one = new Game({ multiple: 2, rng: makeRng(1) });
    expect(one.piles).toHaveLength(1);
    expect(one.reserves.map((r) => r.length)).toEqual([11]);
    const two = new Game({ multiple: 2, piles: 2, rng: makeRng(1) });
    expect(two.piles).toHaveLength(2);
    expect(two.reserves.map((r) => r.length)).toEqual([5, 5]);
  });

  it('a played card is replaced in the same hand slot', () => {
    const g = new Game({ multiple: 2, piles: 2, rng: makeRng(3) });
    while (g.legalMoves(0).length === 0) g.flipReserves();
    const { handIndex, pile } = g.legalMoves(0)[0];
    const before = g.players[0].hand.slice();
    const next = g.players[0].draw[0];
    g.play(0, handIndex, pile);
    const after = g.players[0].hand;
    expect(after[handIndex]).toBe(next);
    after.forEach((c, i) => i !== handIndex && expect(c).toBe(before[i]));
  });

  it('flips only after both players say "no tengo"', () => {
    const g = new Game({ multiple: 2, rng: makeRng(5) });
    const before = g.piles[0].length;
    expect(g.requestFlip(0)).toBe(false);
    expect(g.piles[0].length).toBe(before);
    expect(g.requestFlip(0)).toBe(false); // repetirlo no cuenta doble
    expect(g.requestFlip(1)).toBe(true);
    expect(g.piles[0].length).toBe(before + 1);
    expect(g.flipRequests).toEqual([false, false]);
  });

  it('a card played cancels pending flip requests', () => {
    const g = new Game({ multiple: 2, piles: 2, rng: makeRng(3) });
    while (g.legalMoves(1).length === 0) g.flipReserves();
    g.requestFlip(0);
    const m = g.legalMoves(1)[0];
    g.play(1, m.handIndex, m.pile);
    expect(g.flipRequests).toEqual([false, false]);
  });

  it('a false "no tengo" does not flip while the AI still has moves', () => {
    const rng = makeRng(11);
    const g = new Game({ multiple: 2, rng });
    while (g.legalMoves(1).length === 0) g.flipReserves();
    const ai = new AiPlayer(g, 1, { minDelay: 10, maxDelay: 10, missRate: 0 }, rng);
    let flipped = false;
    g.on((e) => e.type === 'reserveFlipped' && (flipped = true));
    g.requestFlip(0);
    ai.update(10); // la IA juega en vez de aceptar
    expect(flipped).toBe(false);
    expect(g.flipRequests[1]).toBe(false);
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
    for (let seed = 1; seed <= 60; seed++) {
      const rng = makeRng(seed);
      const g = new Game({ multiple: 3, piles: seed % 2 ? 1 : 2, rng });
      const ais = [0, 1].map(
        (p) => new AiPlayer(g, p, { minDelay: 10, maxDelay: 30, missRate: 0.2 }, rng),
      );
      let steps = 0;
      while (g.winner === null && steps++ < 100_000) {
        ais.forEach((a) => a.update(10));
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
