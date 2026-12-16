import { PROCESS } from '@/data/content';

/* Proceso en cuatro pasos y las tres condiciones que protegen al cliente. */
export default function ProcessSection() {
  return (
    <section id="proceso" className="section section-alt" aria-labelledby="proceso-title">
      <div className="container">
        <div className="section-head">
          <p className="eyebrow">{PROCESS.eyebrow}</p>
          <h2 id="proceso-title" className="h2">{PROCESS.title}</h2>
        </div>
        <ol className="cols cols-4">
          {PROCESS.steps.map((s, i) => (
            <li className="card" key={s.title}>
              <p className="micro"><span className="idx">{String(i + 1).padStart(2, '0')}</span></p>
              <h3 className="h3">{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
        <ul className="assurances">
          {PROCESS.assurances.map((a) => <li key={a}>{a}</li>)}
        </ul>
      </div>
    </section>
  );
}
