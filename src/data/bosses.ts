/**
 * Jefes de gimnasio. Cada uno cuida una tabla de multiplicar y tiene
 * su propio escenario. Las voces no tienen palabras: solo risas,
 * gruñidos y suspiros (`voicePitch` le da a cada uno su tono).
 */
export interface Boss {
  id: string;
  name: string;
  title: string;
  /** Escenario donde se pelea. */
  stage: string;
  bio: string;
  /** Lo que dice antes de la partida (pantalla VS). */
  intro: string;
  /** Lo que dice si gana el jefe. */
  win: string;
  /** Lo que dice si pierde el jefe. */
  lose: string;
  /** Colores del placeholder: cuerpo y fondo del escenario. */
  color: number;
  stageColors: [number, number];
  /** Tono base (Hz) de su voz sintetizada. */
  voicePitch: number;
}

/** En el mismo orden que los gimnasios (ver gyms.ts). */
export const BOSSES: Boss[] = [
  {
    id: 'don-uno', name: 'Don Uno', title: 'Guardián del ×1', stage: 'La plaza del pueblo',
    bio: 'Vende paletas en la plaza y jura que todo empieza con uno.',
    intro: 'Uno, uno, uno… ¿ya te dormiste?', win: '¡Uno a cero para mí!', lose: 'Bueno… uno no siempre gana.',
    color: 0xf2c14e, stageColors: [0x87ceeb, 0xf6e7b0], voicePitch: 180,
  },
  {
    id: 'duquesa-doble', name: 'Duquesa Doble', title: 'Guardiana del ×2', stage: 'El jardín de espejos',
    bio: 'Todo lo ve dos veces. Dice que eso la hace el doble de lista.',
    intro: 'Te veo doble… ¡y te gano doble!', win: '¡El doble de fácil!', lose: 'Dos veces… no, una vez me ganaste.',
    color: 0xff8fc7, stageColors: [0xb8f2e6, 0x5e9e6e], voicePitch: 330,
  },
  {
    id: 'estrella-cinco', name: 'Estrella Cinco', title: 'Guardiana del ×5', stage: 'El observatorio',
    bio: 'Cuenta estrellas de cinco puntas desde la torre más alta.',
    intro: 'Choca esos cinco… ¡si puedes!', win: '¡Cinco estrellas para mí!', lose: 'Se me apagó una estrella.',
    color: 0xffe066, stageColors: [0x1d2b64, 0x6a4c93], voicePitch: 300,
  },
  {
    id: 'maestra-decena', name: 'Maestra Decena', title: 'Guardiana del ×10', stage: 'La biblioteca infinita',
    bio: 'Tiene diez lápices detrás de la oreja y diez reglas para todo.',
    intro: 'Regla número uno: no se juega lento.', win: '¡Diez de diez!', lose: 'Te pongo un diez. Ni modo.',
    color: 0x8fb8de, stageColors: [0x7b4b2a, 0xe9c46a], voicePitch: 260,
  },
  {
    id: 'trebol', name: 'Trébol', title: 'Guardián del ×3', stage: 'El bosque de tréboles',
    bio: 'Busca tréboles de tres hojas porque los de cuatro le parecen presumidos.',
    intro: 'A la una, a las dos… ¡y a las tres!', win: '¡Tres hurras por mí!', lose: 'No era mi día de suerte.',
    color: 0x52b788, stageColors: [0x2d6a4f, 0x95d5b2], voicePitch: 220,
  },
  {
    id: 'sir-cuadrado', name: 'Sir Cuadrado', title: 'Guardián del ×4', stage: 'El castillo de cuatro torres',
    bio: 'Caballero de cuatro esquinas. Nunca dobla una curva.',
    intro: '¡En guardia, en cuatro tiempos!', win: '¡Jaque en cuatro!', lose: 'Me quedé sin esquinas…',
    color: 0x9aa5b1, stageColors: [0x4a4e69, 0xc9ada7], voicePitch: 150,
  },
  {
    id: 'dona-once', name: 'Doña Once', title: 'Guardiana del ×11', stage: 'La azotea de las torres gemelas',
    bio: 'Vive entre dos rascacielos que, de lejos, parecen un once.',
    intro: 'Desde aquí arriba te veo chiquito.', win: '¡Once pisos arriba de ti!', lose: 'Me bajaste de la azotea.',
    color: 0xff9f1c, stageColors: [0xff6b6b, 0x2b2d42], voicePitch: 280,
  },
  {
    id: 'reina-hexa', name: 'Reina Hexa', title: 'Guardiana del ×6', stage: 'El gran panal',
    bio: 'Gobierna un panal de celdas de seis lados. Zumba cuando se enoja.',
    intro: 'Bzzz… ¡seis veces más rápida que tú!', win: '¡Miel para la reina!', lose: 'Bzz… qué amargo.',
    color: 0xffc300, stageColors: [0xffd166, 0x8d5524], voicePitch: 360,
  },
  {
    id: 'gato-nueve', name: 'Gato Nueve', title: 'Guardián del ×9', stage: 'Los tejados de noche',
    bio: 'Dice que tiene nueve vidas. Ya gastó tres jugando cartas.',
    intro: 'Miau. Me quedan nueve vidas, ¿y a ti?', win: '¡Una vida menos para ti!', lose: 'Ay… ya van cuatro.',
    color: 0x6c757d, stageColors: [0x0b132b, 0x3a506b], voicePitch: 240,
  },
  {
    id: 'pulpo-ocho', name: 'Pulpo Ocho', title: 'Guardián del ×8', stage: 'El arrecife de coral',
    bio: 'Juega con ocho brazos a la vez. Nadie sabe dónde mira.',
    intro: 'Ocho brazos, cero piedad.', win: '¡Te abracé con los ocho!', lose: 'Se me enredaron los brazos.',
    color: 0xe76f51, stageColors: [0x0077b6, 0x90e0ef], voicePitch: 120,
  },
  {
    id: 'capitana-siete', name: 'Capitana Siete', title: 'Guardiana del ×7', stage: 'El barco de los siete mares',
    bio: 'Navegó los siete mares buscando a alguien que le gane al siete.',
    intro: '¡Al abordaje, grumete!', win: '¡Siete a la vista… y todas mías!', lose: 'Encontré a quien buscaba.',
    color: 0xd62828, stageColors: [0x003049, 0xfcbf49], voicePitch: 200,
  },
  {
    id: 'rey-docena', name: 'Rey Docena', title: 'Gran Maestro del ×12', stage: 'La torre del reloj',
    bio: 'Vive dentro del reloj gigante. Cuando dan las doce, nadie le gana… hasta hoy.',
    intro: 'Tic, tac. Se te acaba el tiempo.', win: 'Las doce en punto. Fin del juego.', lose: '¿Las doce… y perdí? Imposible.',
    color: 0x7b2cbf, stageColors: [0x240046, 0xc77dff], voicePitch: 100,
  },
];
