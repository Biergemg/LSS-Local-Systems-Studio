import { CONTACT, CTA_SECTION } from '@/data/content';

/* Cierre: una sola acción, el diagnóstico por WhatsApp. */
export default function FinaleSection() {
  return (
    <section id="diagnostico" className="section section-final" aria-labelledby="diagnostico-title">
      <div className="container">
        <p className="eyebrow">{CTA_SECTION.eyebrow}</p>
        <h2 id="diagnostico-title" className="display">{CTA_SECTION.title}</h2>
        <p className="lede">{CTA_SECTION.description}</p>
        <div className="cta-row" data-hide-wa>
          <a className="btn btn-primary btn-lg" href={CONTACT.whatsappUrl} target="_blank" rel="noopener noreferrer">{CTA_SECTION.submit}</a>
          <a className="link-line" href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
        </div>
        <p className="small">{CTA_SECTION.micro}</p>
      </div>
    </section>
  );
}
