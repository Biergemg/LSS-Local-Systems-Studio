import { CONTACT, CTA_SECTION } from '@/data/content';

/* Cierre: el diagnóstico explicado en concreto (tres pruebas como cliente nuevo) y una sola acción por WhatsApp. */
export default function FinaleSection() {
  return (
    <section id="diagnostico" className="section section-final" aria-labelledby="diagnostico-title">
      <div className="container">
        <p className="eyebrow">{CTA_SECTION.eyebrow}</p>
        <h2 id="diagnostico-title" className="display">{CTA_SECTION.title}</h2>
        <p className="lede">{CTA_SECTION.description}</p>
        <ol className="cols cols-flow tests">
          {CTA_SECTION.tests.map((t) => (
            <li className="card" key={t.n}>
              <p className="micro"><span className="idx">{t.n}</span> Prueba</p>
              <h3 className="h3">{t.t}</h3>
              <p>{t.d}</p>
            </li>
          ))}
        </ol>
        <p className="note">{CTA_SECTION.howto}</p>
        <div className="cta-row" data-hide-wa>
          <a className="btn btn-primary btn-lg" href={CONTACT.whatsappUrl} target="_blank" rel="noopener noreferrer">{CTA_SECTION.submit}</a>
          <a className="link-line" href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
        </div>
        <p className="small">{CTA_SECTION.micro}</p>
      </div>
    </section>
  );
}
