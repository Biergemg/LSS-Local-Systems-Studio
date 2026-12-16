import { FLOW, PROBLEM } from '@/data/content';

/* Problema real -> mecanismo LSS. El problema se dibuja como tres puntos sueltos (línea gris discontinua);
   el mecanismo, como el mismo recorrido unido por la línea verde continua del logotipo. */
export default function StatementSection() {
  return (
    <>
      <section id="problema" className="section" aria-labelledby="problema-title">
        <div className="container">
          <div className="section-head">
            <p className="eyebrow">{PROBLEM.eyebrow}</p>
            <h2 id="problema-title" className="h2">{PROBLEM.title}</h2>
            <p className="lede">{PROBLEM.body}</p>
          </div>
          <ul className="cols cols-broken">
            {PROBLEM.points.map((p) => (
              <li className="card" key={p.k}>
                <p className="micro">{p.k}</p>
                <p>{p.d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section id="sistema" className="section section-alt" aria-labelledby="sistema-title">
        <div className="container">
          <div className="section-head">
            <p className="eyebrow">{FLOW.eyebrow}</p>
            <h2 id="sistema-title" className="h2">{FLOW.title}</h2>
          </div>
          <ol className="cols cols-flow">
            {FLOW.steps.map((s) => (
              <li className="card" key={s.n}>
                <p className="micro"><span className="idx">{s.n}</span> {s.k}</p>
                <h3 className="h3">{s.t}</h3>
                <p>{s.d}</p>
              </li>
            ))}
          </ol>
          <p className="note">{FLOW.note}</p>
        </div>
      </section>
    </>
  );
}
