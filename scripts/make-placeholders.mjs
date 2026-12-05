/**
 * Crea un archivo placeholder (SVG) para cada imagen de src/assets/list.ts
 * que todavía no exista en /assets, y escribe assets/TODO.md con lo que falta.
 * NUNCA sobrescribe un archivo existente: el arte real está a salvo.
 *
 * Uso: npm run placeholders
 */
import { createServer } from 'vite';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(new URL(import.meta.url).pathname), '..');
const ASSETS = join(ROOT, 'assets');
const MARK = 'PLACEHOLDER';

const vite = await createServer({ root: ROOT, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { IMAGES, SOUNDS } = await vite.ssrLoadModule('/src/assets/list.ts');
await vite.close();

const hex = (n) => '#' + n.toString(16).padStart(6, '0');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function label(a, y) {
  return `<text x="${a.width / 2}" y="${y}" font-family="Arial" font-size="${Math.max(12, a.width / 40)}" fill="#000" fill-opacity="0.55" text-anchor="middle">${MARK} · ${a.width}×${a.height} · ${esc(a.file)}</text>`;
}

/** Cara de caricatura según el humor. Centro (256, 230) en un lienzo de 512. */
function face(mood) {
  const eyes = {
    neutral: '<circle cx="206" cy="215" r="16"/><circle cx="306" cy="215" r="16"/>',
    laugh: '<path d="M186 220 q20 -26 40 0 M286 220 q20 -26 40 0" stroke="#1b2a3a" stroke-width="10" fill="none" stroke-linecap="round"/>',
    angry: '<circle cx="206" cy="222" r="14"/><circle cx="306" cy="222" r="14"/><path d="M176 180 l60 24 M336 180 l-60 24" stroke="#1b2a3a" stroke-width="12" stroke-linecap="round"/>',
    sad: '<circle cx="206" cy="222" r="14"/><circle cx="306" cy="222" r="14"/><path d="M180 200 l50 -18 M332 200 l-50 -18" stroke="#1b2a3a" stroke-width="10" stroke-linecap="round"/><path d="M200 248 q-10 24 0 30 q10 -6 0 -30z" fill="#4fb3ff"/>',
  }[mood];
  const mouth = {
    neutral: '<path d="M216 300 h80" stroke="#1b2a3a" stroke-width="10" stroke-linecap="round"/>',
    laugh: '<path d="M196 284 q60 90 120 0 z" fill="#7a1f2b" stroke="#1b2a3a" stroke-width="8"/>',
    angry: '<path d="M206 318 q50 -40 100 0" stroke="#1b2a3a" stroke-width="10" fill="none" stroke-linecap="round"/>',
    sad: '<path d="M211 320 q45 -30 90 0" stroke="#1b2a3a" stroke-width="10" fill="none" stroke-linecap="round"/>',
  }[mood];
  return `<g fill="#1b2a3a">${eyes}</g>${mouth}`;
}

function character(a) {
  const c = hex(a.color);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <!-- ${MARK}: ${esc(a.note)} -->
  <path d="M96 512 q0 -120 160 -130 q160 10 160 130z" fill="${c}" stroke="#1b2a3a" stroke-width="8"/>
  <circle cx="256" cy="240" r="150" fill="${c}" stroke="#1b2a3a" stroke-width="8"/>
  <circle cx="256" cy="240" r="118" fill="#ffe4c4"/>
  ${face(a.mood ?? 'laugh')}
  <text x="256" y="70" font-family="Arial Black, Arial" font-size="40" fill="#1b2a3a" text-anchor="middle">${esc(a.title)}</text>
  ${label(a, 500)}
</svg>`;
}

function stage(a) {
  const [top, bottom] = a.colors.map(hex);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${a.width}" height="${a.height}" viewBox="0 0 ${a.width} ${a.height}">
  <!-- ${MARK}: ${esc(a.note)} -->
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>
  <rect width="100%" height="100%" fill="url(#g)"/>
  <path d="M0 560 q320 -60 640 0 t640 0 v160 h-1280z" fill="#000" fill-opacity="0.18"/>
  ${a.title ? `<text x="${a.width - 16}" y="${a.height - 12}" font-family="Arial Black, Arial" font-size="26" fill="#fff" fill-opacity="0.4" text-anchor="end">${esc(a.title)}</text>` : ''}
  <text x="12" y="${a.height - 10}" font-family="Arial" font-size="14" fill="#fff" fill-opacity="0.4">${MARK} · ${a.width}×${a.height} · ${esc(a.file)}</text>
</svg>`;
}

function hand(a) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${a.width}" height="${a.height}" viewBox="0 0 ${a.width} ${a.height}">
  <!-- ${MARK}: ${esc(a.note)} -->
  <rect x="250" y="190" width="260" height="70" rx="20" fill="#3b6fb6"/>
  <ellipse cx="380" cy="170" rx="190" ry="70" fill="#f2c9a0" stroke="#1b2a3a" stroke-width="6"/>
  <ellipse cx="560" cy="120" rx="60" ry="34" transform="rotate(-30 560 120)" fill="#f2c9a0" stroke="#1b2a3a" stroke-width="6"/>
  ${label(a, 250)}
</svg>`;
}

const made = [];
for (const a of IMAGES) {
  const path = join(ASSETS, a.file);
  if (existsSync(path)) continue;
  mkdirSync(dirname(path), { recursive: true });
  const svg = a.kind === 'stage' ? stage(a) : a.kind === 'ui' ? hand(a) : character(a);
  writeFileSync(path, svg + '\n');
  made.push(a.file);
}

const isPlaceholder = (file) => {
  const p = join(ASSETS, file);
  return !existsSync(p) || (file.endsWith('.svg') && readFileSync(p, 'utf8').includes(MARK));
};
const todoImages = IMAGES.filter((a) => isPlaceholder(a.file));
const todoSounds = SOUNDS.filter((s) => !existsSync(join(ASSETS, s.file)));

writeFileSync(
  join(ASSETS, 'TODO.md'),
  `# Arte y sonido pendientes

Generado por \`npm run placeholders\`. Para reemplazar un placeholder, guarda el archivo real
con el mismo nombre (si es .png en vez de .svg, cambia la extensión en \`src/assets/list.ts\`).
Los sonidos que faltan usan un sonido sintetizado mientras tanto.
Anota fuente y licencia de cada archivo en \`CREDITS.md\`.

## Imágenes (${todoImages.length} pendientes)

| Archivo | Tamaño | Qué es |
|---|---|---|
${todoImages.map((a) => `| \`${a.file}\` | ${a.width}×${a.height} | ${a.note} |`).join('\n')}

## Sonidos (${todoSounds.length} pendientes)

| Archivo | Qué es |
|---|---|
${todoSounds.map((s) => `| \`${s.file}\` | ${s.note} |`).join('\n')}
`,
);

const credits = join(ASSETS, 'CREDITS.md');
if (!existsSync(credits)) {
  writeFileSync(credits, '# Créditos y licencias\n\n| Archivo | Autor / fuente | Licencia | Enlace |\n|---|---|---|---|\n');
}

console.log(`Placeholders creados: ${made.length}. Pendientes: ${todoImages.length} imágenes, ${todoSounds.length} sonidos (ver assets/TODO.md).`);
