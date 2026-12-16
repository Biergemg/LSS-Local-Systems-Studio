import { CONTACT, INCLUDES } from '@/data/content';

/* Qué incluye: cinco partes de la oferta raíz, como filas numeradas sobre la retícula de 12 columnas. */
export default function ServiceSection() {
  return (
    <section id="incluye" className="section" aria-labelledby="incluye-title">
      <div className="container">
        <div className="section-head">
          <p className="eyebrow">{INCLUDES.eyebrow}</p>
          <h2 id="incluye-title" className="h2">{INCLUDES.title}</h2>
        </div>
        <ol className="rows">
          {INCLUDES.items.map((it) => (
            <li className="row" key={it.n}>
              <span className="idx">{it.n}</span>
              <h3 className="h3">{it.t}</h3>
              <p>{it.d}</p>
            </li>
          ))}
        </ol>
        <div className="section-foot">
          <p className="note">{INCLUDES.note}</p>
          <a className="btn btn-primary" href={CONTACT.whatsappUrl} target="_blank" rel="noopener noreferrer">{INCLUDES.cta}</a>
        </div>
      </div>
    </section>
  );
}
