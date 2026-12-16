import { FAQ_ITEMS } from '@/data/content';

/* Preguntas frecuentes con <details> nativo: funciona sin JS y con teclado. El mismo contenido alimenta el FAQPage JSON-LD. */
export default function FaqSection() {
  return (
    <section id="preguntas" className="section" aria-labelledby="preguntas-title">
      <div className="container faq-grid">
        <div className="section-head">
          <p className="eyebrow">Preguntas</p>
          <h2 id="preguntas-title" className="h2">Antes de escribirnos.</h2>
        </div>
        <div className="faq">
          {FAQ_ITEMS.map((f) => (
            <details key={f.question}>
              <summary><span>{f.question}</span><i aria-hidden="true" /></summary>
              <p>{f.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
