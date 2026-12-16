import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Salidas y scripts de evidencia de V10 (no se despliegan ni forman parte del sitio): el QA canonico detecto que
    // los .cjs de v10/evidence/perf-experiments rompian `npm run lint`. El codigo de v10/lib, v10/scripts, v10/tests y v10/qa SIGUE linteado.
    "v10/evidence/**",
    "v10/runs/**",
    // Plantillas del nucleo 10.4.2 para clientes nuevos (Astro/Next): no son codigo de este sitio.
    "v10/templates/**",
    // Motor Visor autoalojado (three.js r128 + engine.js portado, ver tools/visor): codigo de terceros o generado; no se lintea.
    "public/visor/**",
  ]),
]);

export default eslintConfig;
