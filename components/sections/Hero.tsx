import { CONTACT, HERO } from '@/data/content';

/* Portada: mensaje a la izquierda y, a la derecha, el recorrido Google -> sitio -> WhatsApp como diagrama.
   La única animación de la página es el trazo verde que recorre el diagrama una vez al cargar (CSS, sin JS);
   con movimiento reducido el trazo aparece completo. */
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
        <ol className="flow" aria-label="Recorrido de un cliente nuevo">
          {HERO.flow.map((s, i) => (
            <li className="flow-node" key={s.n} style={{ '--i': i } as React.CSSProperties}>
              <span className="flow-n">{s.n}</span>
              <span className="flow-k">{s.k}</span>
              <span className="flow-v">{s.v}</span>
            </li>
          ))}
          <li className="flow-end" style={{ '--i': HERO.flow.length } as React.CSSProperties}>
            <span className="flow-k">{HERO.flowEnd}</span>
          </li>
        </ol>
      </div>
    </section>
  );
}
