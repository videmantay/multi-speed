/**
 * Qué archivos de /assets existen de verdad. Vite los descubre al compilar,
 * así que basta con guardar un archivo en la carpeta para que el juego lo use.
 */
const found = import.meta.glob('../../assets/**/*.{svg,png,webp,jpg,mp3,ogg,m4a,wav}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

/** URL del archivo, o undefined si todavía no existe (usar placeholder). */
export function assetUrl(file: string): string | undefined {
  return found[`../../assets/${file}`];
}
