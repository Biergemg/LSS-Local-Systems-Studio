import type { ContactInfo, FaqItem, NavLink } from '@/types';
import { CLAIMS } from '@/data/claims';

/* Copy de la landing de LSS (V10 10.4.2, 2026-12-16). Oferta elegida por el titular: sitio + Google + WhatsApp, sin chatbot.
   Estructura del manual de marca: problema real -> mecanismo LSS -> lo que recibes (sin promesas de resultados).
   Fuente de verdad: LSS_OFERTA_RAIZ_PRIMERA_CITA_RESUELTA (documento interno, fuera del repositorio) y data/claims.ts.
   Sin precios, garantías de posición o clientes, casos, testimonios ni ejemplos ficticios. */

export const SITE = {
  name: 'LSS - Local Systems Studio',
  shortName: 'LSS',
  url: 'https://www.lsslocalsystemsstudio.com',
  title: 'LSS | Sitio web, Google y WhatsApp para negocios que atienden por cita',
  description:
    'Hacemos tu sitio, lo preparamos para Google y lo conectamos a tu WhatsApp: que te encuentren, te entiendan y te escriban. Diagnóstico sin costo.',
};

const WA_NUMBER = '528333263389';
export const WA_DEFAULT_TEXT =
  'DIAGNÓSTICO. Nombre: ___ | Ciudad: ___ | Tipo de negocio: ___ | Mi Google o Instagram: ___';

export function waLink(text: string = WA_DEFAULT_TEXT): string {
  return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
}

export const CONTACT: ContactInfo = {
  whatsapp: '+52 833 326 3389',
  whatsappUrl: waLink(),
  email: 'contacto@lsslocalsystemsstudio.com',
  location: 'México / remoto',
  phone: '+52 833 326 3389',
};

export const SOCIALS = [
  { label: 'Instagram', href: 'https://www.instagram.com/localsystemsstudio' },
  { label: 'Facebook', href: 'https://www.facebook.com/lsslocalsystemsstudio' },
];

export const NAV_LINKS: NavLink[] = [
  { href: '#sistema', label: 'Cómo funciona' },
  { href: '#incluye', label: 'Qué incluye' },
  { href: '#proceso', label: 'Proceso' },
  { href: '#preguntas', label: 'Preguntas' },
];

export const NAV_CTA = 'Pedir diagnóstico';

export const HERO = {
  eyebrow: 'Sitio web · Google · WhatsApp',
  title: 'Que te encuentren, te entiendan y puedan agendar.',
  body: 'Hacemos tu sitio, lo preparamos para que Google lo muestre bien y lo conectamos a tu WhatsApp. Quien te busca por primera vez ve tus servicios, entiende cómo empezar y te escribe con un mensaje listo.',
  audience: 'Para clínicas, consultorios y servicios profesionales que trabajan por cita o cotización.',
  ctaPrimary: 'Pedir mi diagnóstico',
  ctaSecondary: 'Ver qué incluye',
  note: 'Diagnóstico sin costo: te buscamos, abrimos tu sitio y te escribimos como un cliente nuevo, y te decimos qué vimos.',
};

/* Muestra del recorrido en la portada: lo que ve un cliente nuevo en cada paso. Es ilustrativa y genérica
   («Tu negocio», «tu servicio»): no representa a ningún cliente real. */
export const DEMO = {
  label: 'Así te ve un cliente nuevo',
  query: 'tu servicio en tu ciudad',
  business: 'Tu negocio',
  message: 'Hola, vi tu sitio. Quiero una cita para: ',
  steps: [
    { n: '01', k: 'Google', v: 'Te encuentran', caption: 'Tu perfil de Google con los mismos datos que tu sitio: servicios, horario y contacto.' },
    { n: '02', k: 'Tu sitio', v: 'Te entienden', caption: 'Una página que dice qué haces, a quién atiendes y cómo empezar, pensada para el celular.' },
    { n: '03', k: 'WhatsApp', v: 'Te escriben', caption: 'Un botón que abre tu WhatsApp con el primer mensaje ya escrito. Lo contestas tú.' },
  ],
};

export const PROBLEM = {
  eyebrow: 'El problema',
  title: 'Te buscan antes de escribirte.',
  body: 'Quien no te conoce busca tu servicio, compara en segundos y decide con lo que encuentra. Ahí se define si te escribe a ti o a alguien más.',
  points: [
    { k: 'En Google', d: 'Datos incompletos o distintos a los de tu sitio: horarios, dirección, teléfono.' },
    { k: 'En tu página', d: 'No queda claro qué haces, a quién atiendes ni cómo empezar. O solo existe tu Instagram.' },
    { k: 'En el contacto', d: 'Escribirte cuesta trabajo: un número suelto, sin mensaje y sin saber qué preguntar.' },
  ],
};

export const FLOW = {
  eyebrow: 'Cómo funciona',
  title: 'Un solo camino: de la búsqueda al mensaje.',
  steps: [
    { n: '01', k: 'Google', t: 'Te encuentran', d: 'Preparamos tu sitio para buscadores y, si tu negocio es elegible, dejamos tu perfil de Google con los mismos datos que tu sitio.' },
    { n: '02', k: 'Tu sitio', t: 'Te entienden', d: 'Una página que explica tus servicios, a quién atiendes y cómo empezar, hecha primero para el celular.' },
    { n: '03', k: 'WhatsApp', t: 'Te escriben', d: CLAIMS.calendar.published },
  ],
  note: 'Sin chatbot. La conversación la llevas tú o tu equipo, y el primer mensaje ya dice quién escribe y qué busca.',
};

export const INCLUDES = {
  eyebrow: 'Qué incluye',
  title: 'Cinco partes, entregadas y probadas.',
  items: [
    { n: '01', t: 'Tu sitio y tus servicios', d: 'Tu sitio con tus servicios explicados con claridad y en tu tono, hecho primero para el celular.' },
    { n: '02', t: 'Preparación para buscadores', d: 'Títulos, descripciones y estructura para que Google entienda qué haces y dónde atiendes.' },
    { n: '03', t: 'Información coherente en Google', d: 'Tu perfil de negocio en Google, el que aparece en Maps, con los mismos datos que tu sitio, cuando tu negocio es elegible y nos das acceso.' },
    { n: '04', t: 'Contacto que funciona', d: 'Botones de WhatsApp con un mensaje inicial en cada parte del sitio, y un botón a tu agenda si ya usas una.' },
    { n: '05', t: 'Publicación y entrega', d: 'Lo publicamos con tu aprobación, probamos el camino completo en celular y computadora, y todo queda a tu nombre.' },
  ],
  note: 'No prometemos posiciones en Google ni clientes. Alcance, inversión y tiempos van por escrito en tu propuesta.',
  cta: 'Pedir mi diagnóstico',
};

export const PROCESS = {
  eyebrow: 'Proceso',
  title: 'Cuatro pasos, sin juntas largas.',
  steps: [
    { title: 'Pides tu diagnóstico', text: 'Escribes DIAGNÓSTICO por WhatsApp. Te buscamos, abrimos tu sitio y te escribimos como un cliente nuevo, y te mandamos lo que vimos en cada prueba.' },
    { title: 'Te enviamos una propuesta', text: 'Qué incluye, cuánto cuesta y en qué tiempos, por escrito.' },
    { title: 'Lo construimos y lo revisas', text: 'Ves tu sitio en un enlace privado y nos mandas tus ajustes en una sola ronda.' },
    { title: 'Lo entregamos', text: 'Pruebas el camino completo desde tu teléfono: buscar, entrar y escribir. Todo queda a tu nombre.' },
  ],
  assurances: [
    'Dominio y cuentas con titularidad tuya, y accesos documentados.',
    'Nada se publica sin tu revisión y aceptación.',
    'Las condiciones de pago se establecen por escrito en tu propuesta.',
  ],
};

export const CTA_SECTION = {
  eyebrow: 'Diagnóstico',
  title: 'Que el primer contacto esté a la altura de tu trabajo.',
  description: 'Hacemos tres pruebas como si fuéramos un cliente nuevo y te mandamos por WhatsApp lo que vimos en cada una, con capturas, y qué corregiríamos primero. Sin costo y sin compromiso.',
  tests: [
    { n: '01', t: 'Te buscamos en Google', d: 'Tu servicio y tu ciudad, desde un celular. Vemos si apareces y con qué datos.' },
    { n: '02', t: 'Abrimos tu sitio', d: 'O tu Instagram si no tienes sitio. Vemos si en segundos se entiende qué haces y cómo empezar.' },
    { n: '03', t: 'Intentamos escribirte', d: 'Vemos si contactarte es un solo paso y si el primer mensaje es claro.' },
  ],
  howto: 'Para pedirlo, escribe DIAGNÓSTICO por WhatsApp con el nombre de tu negocio y tu ciudad.',
  submit: 'Pedir mi diagnóstico',
  micro: ['WhatsApp abre una conversación con LSS.', CLAIMS.quota.published].filter(Boolean).join(' '),
};

export const FAQ_ITEMS: FaqItem[] = [
  { question: '¿Esto me trae clientes nuevos?', answer: 'No compramos ni prometemos tráfico. Dejamos listo lo que hace que, cuando alguien que no te conoce te busca, te encuentre, entienda qué haces y pueda escribirte. Lo demás depende de tu oferta, tu reputación y tu mercado.' },
  { question: '¿Incluye un chatbot?', answer: 'No. Conectamos tu WhatsApp con botones y un mensaje inicial que ordena la conversación; las respuestas las das tú o tu equipo.' },
  { question: '¿Qué recibo en el diagnóstico?', answer: 'Hacemos tres pruebas como un cliente nuevo: te buscamos en Google, abrimos tu sitio o tu Instagram en el celular e intentamos escribirte. Te mandamos por WhatsApp lo que vimos en cada una, con capturas, y qué corregiríamos primero. Solo usamos lo que es público y lo que nos compartas; es sin costo y no obliga a nada.' },
  { question: '¿Qué incluye y cuánto cuesta?', answer: 'Tu sitio con tus servicios, la preparación para buscadores, tu perfil de Google con los mismos datos que tu sitio cuando es elegible, el contacto por WhatsApp y la publicación. El precio y los tiempos llegan por escrito en tu propuesta, antes de pagar nada.' },
  { question: '¿Y si ya tengo página o uso una agenda?', answer: 'Trabajamos con lo que tienes. Si tu página sirve, te decimos qué corregir en lugar de rehacerla. Si usas una agenda, tu sitio lleva un botón hacia ella.' },
  { question: '¿Qué tengo que hacer yo y cuánto tarda?', answer: 'Contarnos de tu negocio, enviarnos fotos, servicios y horarios, darnos acceso a tu perfil de Google y juntar tus ajustes en una sola ronda. El calendario va en tu propuesta y empieza a contar cuando recibimos tu anticipo y tu material completo.' },
];

export const FOOTER = {
  blurb: 'Sitio web, Google y WhatsApp para negocios que atienden por cita. Trabajamos a distancia, en español.',
  trust: 'Trabajamos con información auténtica y permisos del titular. Las funciones y proveedores se definen por escrito en cada proyecto.',
};
