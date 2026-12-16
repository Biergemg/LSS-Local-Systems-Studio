import { CONTACT, HERO } from '@/data/content';
import HeroDemo from '@/components/ui/HeroDemo';

/* Portada: mensaje a la izquierda (7 columnas) y, a la derecha, la muestra del recorrido de un cliente nuevo (HeroDemo). */
export default function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="container hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">{HERO.eyebrow}</p>
          <h1 id="hero-title" className="display">{HERO.title}</h1>
          <p className="lede">{HERO.body}</p>
          <p className="hero-audience">{HERO.audience}</p>
          <div className="cta-row" data-hide-wa>
            <a className="btn btn-primary btn-lg" href={CONTACT.whatsappUrl} target="_blank" rel="noopener noreferrer">{HERO.ctaPrimary}</a>
            <a className="btn btn-ghost btn-lg" href="#incluye">{HERO.ctaSecondary}</a>
          </div>
          <p className="small">{HERO.note}</p>
        </div>
        <HeroDemo />
      </div>
    </section>
  );
}
