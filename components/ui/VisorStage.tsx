'use client';

import { useEffect, useRef } from 'react';

/* Escenario fijo detrás de la portada: cartel CSS (visible desde el primer pintado), lienzo WebGL del Visor, degradados suaves de lectura y marcas de visor.
   El motor (Three.js autoalojado + engine.js) es una mejora progresiva: se pide hasta la primera interacción o 3,5 s después de la carga y solo si el navegador
   no pidió movimiento reducido ni ahorro de datos (las clases gl-able / gl las gestiona el guion de arranque del layout y este componente).
   Sin WebGL, con movimiento reducido o si el motor falla, la página muestra la secuencia estática con los carteles. */

type Visor = { destroy: () => void };
type VisorCfg = {
  stage: HTMLElement; canvas: HTMLCanvasElement; tc: HTMLElement | null; fontMono: string; fontLoad: string[];
  onReady: () => void; onLost: () => void; onActive: (v: boolean) => void;
};
declare global { interface Window { LSSVisor?: { start: (cfg: VisorCfg) => Visor | null }; THREE?: unknown } }

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src; s.async = false; s.onload = () => resolve(); s.onerror = () => reject(new Error('No se pudo cargar ' + src));
    document.head.appendChild(s);
  });
}

export default function VisorStage() {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tcRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains('gl-able')) return;
    let started = false; let dead = false; let api: Visor | null = null; let timer = 0;
    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'] as const;

    const fail = () => { root.classList.remove('gl-able', 'gl'); root.classList.add('gl-failed'); };
    const go = () => {
      if (started) return; started = true; clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, go));
      const stage = stageRef.current; const canvas = canvasRef.current;
      if (!stage || !canvas) return;
      const mono = getComputedStyle(root).getPropertyValue('--font-mono').trim() || '"IBM Plex Mono"';
      (window.THREE && window.LSSVisor ? Promise.resolve() : loadScript('/visor/three-bundle.js').then(() => loadScript('/visor/engine.js')))
        .then(() => {
          if (dead || !window.LSSVisor) return;
          api = window.LSSVisor.start({
            stage, canvas, tc: tcRef.current, fontMono: mono, fontLoad: ['500 30px ' + mono],
            onReady: () => root.classList.add('gl'),
            onLost: fail,
            onActive: (v) => { stage.dataset.active = v ? '1' : '0'; },
          });
          if (!api) fail();
        })
        .catch(fail);
    };
    const arm = () => {
      events.forEach((e) => window.addEventListener(e, go, { passive: true, once: true }));
      timer = window.setTimeout(go, 3500);
    };
    if (document.readyState === 'complete') arm(); else window.addEventListener('load', arm, { once: true });
    return () => {
      dead = true; clearTimeout(timer);
      window.removeEventListener('load', arm);
      events.forEach((e) => window.removeEventListener(e, go));
      api?.destroy(); root.classList.remove('gl');
    };
  }, []);

  return (
    <div className="stage" ref={stageRef} aria-hidden="true" data-active="1">
      <div className="stage-poster" />
      <canvas className="stage-canvas" ref={canvasRef} />
      <div className="stage-shade" />
      <div className="vf a" /><div className="vf b" /><div className="vf c" /><div className="vf d" />
      <div className="tc"><i /><span ref={tcRef}>00:00:00:00</span></div>
    </div>
  );
}
