import type { Metadata } from "next";
import project from "../v10/project.json";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: project.name, template: `%s | ${project.name}` },
  description: "Sitio en construcción.",
  // Mientras sea un prototipo privado no se indexa. `indexable` solo cambia en la autorización de publicación.
  robots: project.indexable ? undefined : { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang={project.locale}>
      <body>
        <a className="skip" href="#contenido">Saltar al contenido</a>
        {children}
      </body>
    </html>
  );
}
