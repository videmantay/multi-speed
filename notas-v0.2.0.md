## 🎮 Multi-Speed v0.2.0: Personajes, historia y animaciones

Juego de cartas tipo *Speed* para practicar las tablas de multiplicar.

### ✨ Novedades

**Personajes**
- 4 héroes para elegir: Lía, Teo, Sami y Nico.
- 12 jefes de gimnasio, uno por cada tabla (del ×1 al ×12), cada uno con su escenario.
- Los jefes cambian de humor durante la partida: se ríen, se enojan o se ponen tristes.
- Voces sin palabras (risas, gruñidos y suspiros), con un tono distinto para cada jefe.

**Historia**
- Introducción en la ciudad de Multiplia y la Liga de Múltiplos.
- Selección de héroe, pantalla VS y frases del jefe al final de cada partida.
- Cada gimnasio es más difícil: el rival juega más rápido y se equivoca menos.

**Experiencia de juego**
- Animaciones al repartir, lanzar cartas, rellenar la mano y voltear la reserva.
- Mano en abanico, en primera persona.
- La carta nueva aparece en el mismo lugar, para que las demás no se muevan.
- Botón **"¡No tengo!"**: la reserva se voltea solo cuando los dos jugadores lo piden. La computadora también lo pide cuando se queda sin jugadas.
- Una pila en el centro por defecto (o dos). Si una carta sirve para las dos pilas, ambas se iluminan.

**Código**
- Nuevas escenas: `StoryScene`, `HeroSelectScene`, `VersusScene` y `BootScene`.
- El humor de los jefes es lógica pura (`src/core/mood.ts`) y tiene sus propias pruebas.
- Sistema de assets: pon tus archivos en `assets/`. Si falta alguno, `npm run placeholders` genera uno temporal.

### 📌 Nota
Las imágenes todavía son placeholders. El arte y los sonidos finales llegarán en una próxima versión.

**Todos los cambios:** https://github.com/videmantay/multi-speed/compare/722979b...v0.2.0
