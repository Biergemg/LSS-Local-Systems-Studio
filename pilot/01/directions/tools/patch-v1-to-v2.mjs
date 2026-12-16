// Transforma los HTML publicados (v1, _v1-publicado/) en las fuentes vigentes (v2):
//  1) fuentes autoalojadas (OFL) en lugar de Google Fonts,
//  2) retira la frase «Hacemos hasta 10 diagnósticos por semana.» (sin respaldo verificable),
//  3) color-scheme en :root.
// Uso: node patch-v1-to-v2.mjs <dir directions>
import fs from 'node:fs';
import path from 'node:path';
const root = process.argv[2];
const MAP = { a: 'a-plano-secuencia', b: 'b-tres-tomas', c: 'c-luz-encendida' };
const FF = {
  a: [['Space Grotesk', 'space-grotesk-latin-wght-normal.woff2', 'font-weight:300 700'], ['Inter Tight', 'inter-tight-latin-wght-normal.woff2', 'font-weight:100 900'], ['IBM Plex Mono', 'ibm-plex-mono-latin-400-normal.woff2', 'font-weight:400'], ['IBM Plex Mono', 'ibm-plex-mono-latin-500-normal.woff2', 'font-weight:500']],
  b: [['Archivo', 'archivo-latin-standard-normal.woff2', 'font-weight:100 900;font-stretch:62% 125%'], ['Inter Tight', 'inter-tight-latin-wght-normal.woff2', 'font-weight:100 900']],
  c: [['Newsreader', 'newsreader-latin-standard-normal.woff2', 'font-weight:200 800'], ['Inter Tight', 'inter-tight-latin-wght-normal.woff2', 'font-weight:100 900']],
};
function rep(s, from, to, n = 1) {
  const c = s.split(from).length - 1;
  if (c !== n) throw new Error('esperaba ' + n + ' de ' + JSON.stringify(from).slice(0, 70) + ', hay ' + c);
  return s.split(from).join(to);
}
for (const k of Object.keys(MAP)) {
  let s = fs.readFileSync(path.join(root, '_v1-publicado', k + '.html'), 'utf8').replace(/\r\n/g, '\n');
  const before = s.length;
  s = s.replace(/^<link [^\n]*(fonts\.googleapis|fonts\.gstatic)[^\n]*\n/gm, '');
  if (/fonts\.(googleapis|gstatic)/.test(s)) throw new Error(k + ': quedan enlaces a Google Fonts');
  const faces = FF[k].map(([fam, file, extra]) => "@font-face{font-family:'" + fam + "';src:url(../fonts/" + file + ") format('woff2');" + extra + ';font-display:swap}').join('\n');
  s = rep(s, '<style>\n', '<style>\n/* Fuentes autoalojadas (SIL OFL 1.1), paquetes fontsource 5.3.0 */\n' + faces + '\n');
  s = rep(s, ' Hacemos hasta 10 diagnósticos por semana.', '');
  if (k !== 'b') s = rep(s, 'html{color-scheme:dark;', ':root{color-scheme:dark;');
  if (k === 'a') {
    // will-change:transform rasterizaba el mundo a escala 1 y lo ampliaba (texto borroso, costuras en los bordes de los bloques).
    s = rep(s, 'transform-origin:0 0;will-change:transform}', 'transform-origin:0 0}');
  }
  if (k === 'b') {
    // Con la tipografía real (Archivo condensada) el titular ocupa 5 líneas en la columna estrecha: pasa a ancho completo.
    s = rep(s, '.hero .wrap{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:40px;align-items:end}', '.hero .wrap{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:0 40px;align-items:end}\n.hero .wrap>div:first-child{display:contents}.hero h1{grid-column:1/-1}.hero .lede,.hero .acts{grid-column:1}.hero .slate{grid-column:2;grid-row:2/4;align-self:end}');
    s = rep(s, '  .hero .wrap{grid-template-columns:1fr}', '  .hero .wrap{grid-template-columns:1fr}\n  .hero .slate{grid-column:1;grid-row:auto;margin-top:32px}');
  }
  const out = path.join(root, MAP[k]);
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'index.html'), s);
  console.log(k, before, '->', s.length);
}
