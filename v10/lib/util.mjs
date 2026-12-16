// LSS WEB V10 — utilidades base. Sin dependencias externas.
import { createHash } from 'node:crypto';
import { readFileSync, existsSync, realpathSync } from 'node:fs';
import { resolve, relative, isAbsolute } from 'node:path';
import { spawnSync } from 'node:child_process';

export const sha256 = (b) => createHash('sha256').update(b).digest('hex');
export const sha256File = (p) => sha256(readFileSync(p));

/** JSON canónico (claves ordenadas): mismo objeto => mismo hash. */
export function canonical(v) {
  if (Array.isArray(v)) return '[' + v.map(canonical).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + canonical(v[k])).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v);
}
export const canonicalHash = (v) => sha256(canonical(v));

export function readJson(p) {
  return JSON.parse(readFileSync(p, 'utf8').replace(/^﻿/, ''));
}

/** Une base+nombre y rechaza traversal, rutas absolutas, NUL y symlinks que escapan de base. */
export function safeJoin(base, name) {
  if (typeof name !== 'string' || !name || isAbsolute(name) || name.includes('\0')) return null;
  const full = resolve(base, name);
  const rel = relative(base, full);
  if (!rel || rel.startsWith('..') || isAbsolute(rel)) return null;
  try {
    if (existsSync(full)) {
      const rr = relative(realpathSync(base), realpathSync(full));
      if (rr.startsWith('..') || isAbsolute(rr)) return null;
    }
  } catch { return null; }
  return full;
}

export function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, windowsHide: true, ...opts });
  return { status: r.status, signal: r.signal, stdout: r.stdout || '', stderr: r.stderr || '', error: r.error };
}

/** ISO-8601 estricto con zona horaria; rechaza fechas inválidas. */
export const isoOk = (s) =>
  typeof s === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/.test(s) && !Number.isNaN(Date.parse(s));

export const isFiniteNumber = (n) => typeof n === 'number' && Number.isFinite(n);

/** Mediana de un arreglo numérico. */
export function median(a) {
  const s = [...a].sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Acumulador de errores con códigos estables (los tests afirman códigos, no texto). */
export class Findings {
  constructor() { this.errors = []; this.warnings = []; }
  err(code, detail = '') { this.errors.push(detail ? `${code}: ${detail}` : code); }
  warn(code, detail = '') { this.warnings.push(detail ? `${code}: ${detail}` : code); }
  get ok() { return this.errors.length === 0; }
  has(code) { return this.errors.some((e) => e === code || e.startsWith(code + ':')); }
}
