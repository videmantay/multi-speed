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
