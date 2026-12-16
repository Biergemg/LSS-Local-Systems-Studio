'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import Logo from '@/components/ui/Logo';
import { NAV_LINKS, NAV_CTA, CONTACT } from '@/data/content';

/* Cabecera fija y sólida en todas las páginas (#0B0B0B con filete de 1px). Incluye «Saltar al contenido»
   como primer elemento enfocable. En la portada los enlaces son anclas; en el resto, vuelven a la portada. */
export default function Nav({ home = false }: { home?: boolean }) {
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const prefix = home ? '' : '/';

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); toggleRef.current?.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <a className="skip-link" href="#contenido">Saltar al contenido</a>
      <header className="nav">
        <nav className="nav-inner" aria-label="Navegación principal">
          <Logo />
          <div className="nav-links">
            {NAV_LINKS.map((l) => (
              <a key={l.href} href={prefix + l.href}>{l.label}</a>
            ))}
            <a className="btn btn-primary btn-sm" href={CONTACT.whatsappUrl} target="_blank" rel="noopener noreferrer">{NAV_CTA}</a>
          </div>
          <button
            ref={toggleRef}
            className="nav-toggle"
            type="button"
            aria-expanded={open}
            aria-controls="menu-movil"
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setOpen((v) => !v)}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" aria-hidden="true">
              {open ? <path d="M5 5l14 14M19 5L5 19" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </nav>
        {open && (
          <div id="menu-movil" className="nav-panel">
            {NAV_LINKS.map((l) => (
              <a key={l.href} href={prefix + l.href} onClick={() => setOpen(false)}>{l.label}</a>
            ))}
            <Link href="/servicios/presencia-digital" onClick={() => setOpen(false)}>Web, Google y WhatsApp</Link>
            <a className="btn btn-primary" href={CONTACT.whatsappUrl} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>{NAV_CTA}</a>
          </div>
        )}
      </header>
    </>
  );
}
