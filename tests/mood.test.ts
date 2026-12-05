import { describe, expect, it } from 'vitest';
import { Game } from '../src/core/game';
import { makeRng } from '../src/core/deck';
import { MoodTracker } from '../src/core/mood';

function setup() {
  const g = new Game({ multiple: 2, rng: makeRng(4) });
  const m = new MoodTracker(g, 0, 1);
  g.on((e) => m.onEvent(e));
  return { g, m };
}

describe('MoodTracker', () => {
  it('starts neutral with an even game', () => {
    const { m } = setup();
    expect(m.update(5000)).toBeNull();
    expect(m.mood).toBe('neutral');
  });

  it('laughs right away when the player makes an invalid move, then calms down', () => {
    const { g, m } = setup();
    m.update(5000);
    const bad = [0, 1, 2, 3, 4].find((i) => !g.isLegal(0, i, 0))!;
    g.play(0, bad, 0);
    expect(m.update(16)).toBe('laugh');
    expect(m.update(1000)).toBeNull();
    expect(m.update(3000)).toBe('neutral');
  });

  it('laughs at a false "no tengo"', () => {
    const { g, m } = setup();
    while (g.legalMoves(0).length === 0) g.flipReserves();
    m.update(5000);
    g.requestFlip(0);
    expect(m.update(16)).toBe('laugh');
  });

  it('is sad when far behind and laughs when far ahead, respecting the gap', () => {
    const { g, m } = setup();
    m.update(5000);
    g.players[1].draw.push(...g.players[0].draw.splice(0, 6)); // jefe 6 cartas atrás
    expect(m.update(16)).toBe('sad');
    g.players[0].draw.push(...g.players[1].draw.splice(0, 12)); // ahora 6 adelante
    expect(m.update(100)).toBeNull(); // muy pronto
    expect(m.update(3000)).toBe('laugh');
  });

  it('final mood follows the winner', () => {
    const { m } = setup();
    m.onEvent({ type: 'gameOver', winner: 0 });
    expect(m.update(1)).toBe('sad');
  });
});
