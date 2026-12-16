'use client';

import { useEffect, useState, useSyncExternalStore, type KeyboardEvent } from 'react';
import { DEMO } from '@/data/content';

/* Muestra del oficio en la portada: el recorrido de un cliente nuevo (Google -> sitio -> WhatsApp) en una pantalla dibujada
   con el sistema del manual (líneas de 1px, #111, verde solo en la señal y la acción). Recorre los tres pasos UNA vez y se
   detiene (menos de 10 s, sin bucle); después se explora con clic o con las flechas del teclado. Sin bibliotecas ni imágenes.
   Con movimiento reducido no avanza sola, no escribe letra por letra y no hay transiciones. */
const STEP_MS = 3400;
const TYPE_MS = 45;

const mq = '(prefers-reduced-motion: reduce)';
function subscribeMotion(cb: () => void) {
  const m = window.matchMedia(mq);
  m.addEventListener('change', cb);
  return () => m.removeEventListener('change', cb);
}
const noop = () => () => {};

function Typed({ text, live }: { text: string; live: boolean }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!live) return;
    const id = window.setInterval(() => setN((v) => (v >= text.length ? v : v + 1)), TYPE_MS);
    return () => window.clearInterval(id);
  }, [live, text]);
  const done = !live || n >= text.length;
  return <>{done ? text : text.slice(0, n)}{live && !done && <i className="caret" />}</>;
}

function Screen({ step, live }: { step: number; live: boolean }) {
  if (step === 0) {
    return (
      <div className="sc sc-g">
        <div className="sc-search">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></svg>
          <span><Typed text={DEMO.query} live={live} /></span>
        </div>
        <div className="sc-card sc-hit">
          <p className="sc-name">{DEMO.business}</p>
          <p className="sc-meta">Tu servicio · Abierto ahora</p>
          <span className="sc-line" /><span className="sc-line short" />
          <div className="sc-actions"><span>Sitio web</span><span>Cómo llegar</span><span className="go">WhatsApp</span></div>
        </div>
        <div className="sc-card sc-dim"><span className="sc-line" /><span className="sc-line short" /></div>
      </div>
    );
  }
  if (step === 1) {
    return (
      <div className="sc sc-s">
        <div className="sc-top"><span className="sc-mark" /><span>{DEMO.business}</span><span className="sc-burger" /></div>
        <p className="sc-big">Tus servicios, explicados.</p>
        <ul className="sc-rows">
          <li><span>Servicio principal</span><span className="sc-line short" /></li>
          <li><span>Segundo servicio</span><span className="sc-line short" /></li>
          <li><span>A quién atiendes</span><span className="sc-line short" /></li>
        </ul>
        <span className="sc-cta">Escribir por WhatsApp</span>
      </div>
    );
  }
  return (
    <div className="sc sc-w">
      <div className="sc-top"><span className="sc-mark" /><span>{DEMO.business}</span></div>
      <div className="sc-chat"><p className="sc-hint">Primer mensaje, ya escrito por tu sitio:</p></div>
      <div className="sc-input">
        <p><Typed text={DEMO.message + '___'} live={live} /></p>
        <span className="sc-send" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square"><path d="M5 12h13M13 6l6 6-6 6" /></svg>
        </span>
      </div>
    </div>
  );
}

export default function HeroDemo() {
  const reduced = useSyncExternalStore(subscribeMotion, () => window.matchMedia(mq).matches, () => false);
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const running = mounted && auto && !reduced;

  useEffect(() => {
    if (!running) return;
    const id = window.setTimeout(() => {
      if (active < DEMO.steps.length - 1) setActive(active + 1);
      else setAuto(false);
    }, STEP_MS);
    return () => window.clearTimeout(id);
  }, [running, active]);

  const pick = (i: number) => { setAuto(false); setActive(i); };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const last = DEMO.steps.length - 1;
    const next = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? (active === last ? 0 : active + 1)
      : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? (active === 0 ? last : active - 1)
      : e.key === 'Home' ? 0 : e.key === 'End' ? last : -1;
    if (next < 0) return;
    e.preventDefault();
    pick(next);
    document.getElementById(`dt-tab-${next}`)?.focus();
  };
  const s = DEMO.steps[active];

  return (
    <div className="demo">
      <p className="micro">{DEMO.label}</p>
      <div className="dt-tabs" role="tablist" aria-label={DEMO.label} onKeyDown={onKey}>
        {DEMO.steps.map((st, i) => (
          <button
            key={st.n}
            id={`dt-tab-${i}`}
            className="dt-tab"
            type="button"
            role="tab"
            aria-selected={i === active}
            aria-controls="dt-panel"
            tabIndex={i === active ? 0 : -1}
            onClick={() => pick(i)}
          >
            <span className="dt-n">{st.n}</span>
            <span className="dt-k">{st.k}</span>
            <i className={`dt-bar${i < active ? ' full' : ''}${i === active ? (running ? ' run' : ' full') : ''}`} style={{ '--ms': `${STEP_MS}ms` } as React.CSSProperties} />
          </button>
        ))}
      </div>
      <div id="dt-panel" className="dt-panel" role="tabpanel" aria-labelledby={`dt-tab-${active}`} key={active}>
        <div className="screen" aria-hidden="true"><Screen step={active} live={running} /></div>
        <p className="dt-cap"><b>{s.v}.</b> {s.caption}</p>
      </div>
    </div>
  );
}
