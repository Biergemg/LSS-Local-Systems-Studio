#!/usr/bin/env node
// LSS WEB V10 — instala SOLO el núcleo en un proyecto existente (simulación por defecto; --apply para copiar). Compatible con la versión anterior.
// Para un cliente NUEVO usa new-client.mjs: instala, crea el sitio base, hereda las anclas del titular, inicializa git y abre el expediente sin pasos manuales.
// No instala paquetes, no toca git, no copia anclas de otro proyecto ni pins ni expedientes.
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { installCore, targetMustBeSeparate } from '../lib/install.mjs';
import { readOwner, anchorsFromOwner } from '../lib/owner.mjs';

const source = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const arg = process.argv[2]; const apply = process.argv.includes('--apply');
if (!arg || arg.startsWith('--')) { console.error('Uso: node v10/scripts/bootstrap-project.mjs <proyecto-destino> [--apply]   (cliente nuevo: node v10/scripts/new-client.mjs)'); process.exit(2); }
const target = resolve(arg);
try { targetMustBeSeparate(source, target); } catch (e) { console.error(e.message); process.exit(2); }
const owner = readOwner();
let r; try { r = installCore({ source, target, apply, anchors: owner ? anchorsFromOwner(owner) : null }); } catch (e) { console.error(e.message); process.exit(1); }
if (!apply) { console.log(`SIMULACIÓN: se instalarían ${r.dests.length} archivos en ${target}. Añade --apply para instalar.`); process.exit(0); }
console.log(`V10 INSTALADO: ${r.dests.length} archivos en ${target}. Sin instalación de paquetes y sin cambios de git.${owner ? `\nAnclas: clave pública del titular ${owner.principal} (${owner.fingerprint}).` : '\nAnclas vacías: el titular se registra una vez con npm run v10:trust-init.'}\nSiguientes pasos: npm ci --prefix v10/qa · confirmar en main · node v10/scripts/init-run.mjs`);
