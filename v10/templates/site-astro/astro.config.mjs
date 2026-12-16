// Sitio estático (HTML sin JavaScript por defecto). `astro build` genera `out/`; el QA y la vista previa de V10 sirven esa carpeta.
import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  outDir: 'out',
  trailingSlash: 'always',
  build: { format: 'directory' },
  devToolbar: { enabled: false },
});
