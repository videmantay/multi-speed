/**
 * Guardado local del progreso. Aquí se conectará el SDK de Coolmath
 * (y cualquier guardado en la nube) sin tocar la lógica del juego.
 */
export interface Progress {
  beaten: number[];
}

const KEY = 'multi-speed:progress';

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { beaten: [], ...JSON.parse(raw) };
  } catch {
    /* almacenamiento bloqueado: se juega sin guardar */
  }
  return { beaten: [] };
}

export function markBeaten(gymId: number): void {
  const p = loadProgress();
  if (!p.beaten.includes(gymId)) p.beaten.push(gymId);
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* ignorar */
  }
}

/** Punto para el anuncio entre partidas (SDK de Coolmath). */
export function onBreakpoint(): void {
  // TODO: llamar al SDK de Coolmath cuando lo entreguen.
}

/** Preferencias del jugador. */
export interface Settings {
  /** Pilas en el centro: 1 (por defecto) o 2. */
  piles: 1 | 2;
  /** Héroe elegido (null = todavía no eligió). */
  heroId: string | null;
  /** Ya vio la historia inicial. */
  seenStory: boolean;
}

const SETTINGS_KEY = 'multi-speed:settings';

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      return {
        piles: s.piles === 2 ? 2 : 1,
        heroId: typeof s.heroId === 'string' ? s.heroId : null,
        seenStory: !!s.seenStory,
      };
    }
  } catch {
    /* almacenamiento bloqueado */
  }
  return { piles: 1, heroId: null, seenStory: false };
}

/** Guarda solo lo que cambia, sin pisar lo demás. */
export function saveSettings(patch: Partial<Settings>): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...loadSettings(), ...patch }));
  } catch {
    /* ignorar */
  }
}
