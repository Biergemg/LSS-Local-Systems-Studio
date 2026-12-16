import WhatsAppFloat from '@/components/ui/WhatsAppFloat';
import { faqSchema } from '@/lib/schema';
import Footer from '@/components/sections/Footer';
import Hero from '@/components/sections/Hero';
import Nav from '@/components/sections/Nav';
import ServiceSection from '@/components/sections/ServiceSection';
import StatementSection from '@/components/sections/StatementSection';
import FaqSection from '@/components/sections/FaqSection';
import FinaleSection from '@/components/sections/FinaleSection';
import ProcessSection from '@/components/sections/ProcessSection';

/* Portada V10 10.4.2 (2026-12-16): problema real -> mecanismo LSS -> qué incluye -> proceso -> preguntas -> diagnóstico.
   El escenario 3D del Visor ya no se monta; sus archivos siguen en el repositorio (rama respaldo/landing-visor-20261216). */
export default function Page() {
  return (
    <>
      <Nav home />
      <main id="contenido">
        <Hero />
        <StatementSection />
        <ServiceSection />
        <ProcessSection />
        <FaqSection />
        <FinaleSection />
      </main>
      <Footer />
      <WhatsAppFloat />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
    </>
  );
}
