import Link from "next/link";

export default function NotFound() {
  return (
    <main id="contenido">
      <h1>Página no encontrada</h1>
      <p>La dirección no existe o cambió.</p>
      <Link href="/">Volver al inicio</Link>
    </main>
  );
}
