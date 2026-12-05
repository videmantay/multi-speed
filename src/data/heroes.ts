/** Héroes que el jugador puede elegir. Solo cambian nombre, color y retrato. */
export interface Hero {
  id: string;
  name: string;
  /** Color principal (placeholders y detalles de la interfaz). */
  color: number;
  tagline: string;
}

export const HEROES: Hero[] = [
  { id: 'lia', name: 'Lía', color: 0xff7a59, tagline: 'Rápida como un rayo' },
  { id: 'teo', name: 'Teo', color: 0x4fb3ff, tagline: 'Nunca se rinde' },
  { id: 'sami', name: 'Sami', color: 0x6ad48a, tagline: 'Cuenta de cabeza' },
  { id: 'nico', name: 'Nico', color: 0xc58cff, tagline: 'Siempre tiene un plan' },
];

export const heroById = (id: string | undefined): Hero => HEROES.find((h) => h.id === id) ?? HEROES[0];
