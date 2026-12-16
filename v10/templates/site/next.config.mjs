// Sitio estático exportable: `next build` genera `out/` (sin servidor Node). El QA y la vista previa de V10 sirven esa carpeta.
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
};
export default nextConfig;
