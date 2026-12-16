import Link from "next/link";
import project from "../v10/project.json";

export default function Home() {
  return (
    <>
      <header className="site-head">
        <Link className="brand" href="/">{project.name}</Link>
        <nav aria-label="Principal">
          <a href="#servicios">Servicios</a>
          <a href="#contacto">Contacto</a>
          <a href="tel:+520000000000">Llamar</a>
        </nav>
      </header>
      <main id="contenido" style={{ padding: 24, maxWidth: "70ch" }}>
        <h1>Proyecto nuevo</h1>
        <p>Esta página es el andamio de V10: estructura mínima que ya cumple el QA genérico. Sustitúyela por el diseño de este cliente.</p>
        <h2 id="servicios">Servicios</h2>
        <ul>
          <li>Primer servicio (texto provisional)</li>
          <li>Segundo servicio (texto provisional)</li>
        </ul>
        <h2 id="contacto">Contacto</h2>
        <p><a href="tel:+520000000000">Llamar ahora</a> · <a href="mailto:contacto@ejemplo.invalid">Escribir un correo</a></p>
      </main>
      <footer className="site-foot"><p>Datos de contacto provisionales (N/D). Prototipo privado, no indexable.</p></footer>
    </>
  );
}
