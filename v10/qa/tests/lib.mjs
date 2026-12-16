// LSS WEB V10 — datos del proyecto para las pruebas: rutas descubiertas en el sitio construido y rasgos de v10/project.json.
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

export function loadRoutes() {
  const f = process.env.V10_ROUTES_FILE;
  if (!f || !existsSync(f)) throw new Error('V10_ROUTES_FILE no definido o inexistente: el check `routes` debe ejecutarse antes que las pruebas de navegador');
  const j = JSON.parse(readFileSync(f, 'utf8'));
  if (!Array.isArray(j.routes) || !j.routes.includes('/')) throw new Error('routes.json inválido');
  return j.routes;
}

export function loadProject() {
  const p = resolve('..', '..', 'v10', 'project.json');
  return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : {};
}
