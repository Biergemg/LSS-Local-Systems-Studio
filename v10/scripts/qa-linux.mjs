#!/usr/bin/env node
// LSS WEB V10 — ejecuta el QA CANÓNICO completo en Linux (WSL) desde un equipo Windows y trae el registro de vuelta.
//   node v10/scripts/qa-linux.mjs --run <runId> [--mode new-build] [--distro Ubuntu-24.04]
// Por qué existe: Firefox de Playwright no arranca en algunos Windows (R-16). En Linux sí. Esto NO marca nada como aprobado: ejecuta `run-qa.mjs` real
// sobre una copia del proyecto, en el commit exacto del manifiesto, y copia `run-record.json` y `qa/` al expediente. `verify-run.mjs` recalcula el veredicto
// desde esos datos crudos como siempre (la procedencia sigue siendo LOCAL_UNATTESTED). Si algo falla en Linux, el registro lo dice.
// No toca el proyecto original salvo el expediente indicado; no publica; no usa credenciales. Requiere WSL con una distro Linux y red para instalar Node/navegadores.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { RUNNER_SH } from '../lib/qa-linux-runner.mjs';

const argv = process.argv.slice(2);
const val = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const runId = val('--run'); const mode = val('--mode', 'new-build'); const distro = val('--distro', 'Ubuntu-24.04');
const root = realpathSync.native(resolve(val('--root', process.cwd()))); // ruta larga: wslpath no entiende los nombres cortos 8.3 de Windows
if (!/^[a-z0-9][a-z0-9-]{5,63}$/.test(runId || '')) { console.error('Uso: node v10/scripts/qa-linux.mjs --run <runId> [--mode new-build] [--distro Ubuntu-24.04]'); process.exit(2); }
const manifestPath = join(root, 'v10', 'runs', runId, 'manifest.json');
if (!existsSync(manifestPath)) { console.error(`No existe ${manifestPath}. Ejecuta el comando desde la raíz del proyecto.`); process.exit(2); }
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
if (process.platform === 'linux') { console.error('Ya estás en Linux: usa run-qa.mjs directamente.'); process.exit(2); }
const wsl = (args, input) => spawnSync('wsl', ['-d', distro, '-u', 'root', '--', ...args], { encoding: 'utf8', input, windowsHide: true, maxBuffer: 256 * 1024 * 1024 });
const probe = wsl(['bash', '-c', 'echo ok']);
if (!(probe.stdout || '').replace(/\0/g, '').includes('ok')) { console.error(`WSL/${distro} no responde. Comprueba «wsl -l -v». (No se intenta nada más.)`); process.exit(3); }
const wp = wsl(['wslpath', '-a', root]); const linuxRoot = (wp.stdout || '').replace(/\0/g, '').trim();
if (!linuxRoot.startsWith('/')) { console.error('No se pudo convertir la ruta con wslpath.'); process.exit(3); }

const script = String.raw`
set -e
export HOME=/root; unset XDG_RUNTIME_DIR
# WSLENV puede traer TEMP/TMP de Windows (rutas \\wsl.localhost\...): Node las usa como carpeta RELATIVA dentro del proyecto y ensucia el árbol.
export TMPDIR=/tmp TEMP=/tmp TMP=/tmp
SRC="$1"; RUN="$2"; MODE="$3"; COMMIT="$4"
if ! command -v node >/dev/null || [ "$(node -v | cut -d. -f1 | tr -d v)" -lt 22 ]; then
  echo "Instalando Node 22 en la distro (una vez)…"
  curl -fsSL https://nodejs.org/dist/v22.17.1/node-v22.17.1-linux-x64.tar.xz -o /tmp/node.tar.xz
  mkdir -p /opt/node22 && tar -xJf /tmp/node.tar.xz -C /opt/node22 --strip-components=1
  ln -sf /opt/node22/bin/node /usr/local/bin/node; ln -sf /opt/node22/bin/npm /usr/local/bin/npm; ln -sf /opt/node22/bin/npx /usr/local/bin/npx
fi
SLUG=$(basename "$SRC")
DST=/root/v10qa/$SLUG
rm -rf "$DST"; mkdir -p "$DST"
cd "$SRC"
tar --exclude='node_modules' --exclude='.next' --exclude='out' --exclude='test-results' -cf - . | tar -xf - -C "$DST"
cd "$DST"
git config --global --add safe.directory "$DST"; git config core.autocrlf false
# El QA debe correr sobre EL commit del manifiesto; el expediente (no versionado o versionado después) se conserva aparte.
cp -r "v10/runs/$RUN" /tmp/v10-run-keep
git reset -q --hard; git checkout -q --detach "$COMMIT"
rm -rf "v10/runs/$RUN"; mkdir -p v10/runs; cp -r /tmp/v10-run-keep "v10/runs/$RUN"; rm -rf /tmp/v10-run-keep
rm -rf "v10/runs/$RUN/qa" "v10/runs/$RUN/run-record.json"
echo "Instalando dependencias en Linux…"
npm ci --no-audit --no-fund >/dev/null 2>&1
npm ci --prefix v10/qa --no-audit --no-fund >/dev/null 2>&1
(cd v10/qa && npx --no-install playwright install --with-deps chromium firefox webkit >/tmp/v10-pwi.log 2>&1) || { tail -5 /tmp/v10-pwi.log; exit 1; }
${RUNNER_SH}`;
console.log(`QA en Linux (${distro}) · proyecto ${linuxRoot} · commit ${manifest.commit.slice(0, 7)} · modo ${mode}`);
const r = wsl(['bash', '-s', '--', linuxRoot, runId, mode, manifest.commit], script.replace(/\r/g, ''));
process.stdout.write((r.stdout || '').replace(/\0/g, ''));
if (r.status !== 0) {
  process.stderr.write((r.stderr || '').replace(/\0/g, '').split('\n').slice(-12).join('\n') + '\n');
  const ranButFailed = (r.stdout || '').includes('REGISTRO LINUX COPIADO');
  console.error(ranButFailed ? `EL QA EN LINUX SE EJECUTÓ Y EL RUNNER REPORTÓ FALLAS (código ${r.status}). Registro y log íntegro (qa-linux-runner.log) copiados al expediente: verifica con verify-run.mjs.` : `FALLÓ el QA en Linux (código ${r.status}). El expediente de Windows no se modificó si el fallo fue antes de copiar.`);
  process.exit(r.status || 1);
}
console.log(`\nVeredicto (recalculado desde datos crudos): node v10/scripts/verify-run.mjs ${runId}`);
