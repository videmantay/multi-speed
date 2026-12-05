import type { AiProfile } from '../core/ai';
import { BOSSES, type Boss } from './bosses';

export interface Gym {
  id: number;
  name: string;
  multiple: number;
  boss: Boss;
  ai: AiProfile;
}

/** Orden de los gimnasios: de las tablas fáciles a las difíciles. */
const ORDER = [1, 2, 5, 10, 3, 4, 11, 6, 9, 8, 7, 12];

export const GYMS: Gym[] = ORDER.map((multiple, i) => ({
  id: i + 1,
  name: `Gimnasio ${i + 1}`,
  multiple,
  boss: BOSSES[i],
  ai: {
    // Cada gimnasio, el rival es más rápido y se equivoca menos.
    minDelay: Math.round(2600 - i * 170),
    maxDelay: Math.round(4200 - i * 250),
    missRate: Math.max(0.05, 0.4 - i * 0.03),
  },
}));
