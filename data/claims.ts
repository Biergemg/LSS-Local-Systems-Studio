/* Afirmaciones operativas SIN respaldo verificado. Estado: pendiente de confirmación de la titular.
   Lo único que se publica es `published`. El texto original del sitio anterior NO vive en este archivo (para que no entre al paquete del navegador):
   está documentado en docs/AFIRMACIONES-PENDIENTES.md junto con el respaldo que falta.
   Para publicar una afirmación original hace falta confirmación expresa de la titular y un respaldo que se pueda mostrar; entonces se cambia `status` y
   `published` en un commit propio y se actualiza la prueba «afirmaciones pendientes» de tests/integration/visor-integration.mjs. */

export const CLAIMS = {
  quota: { status: 'pending', published: '' },
  calendar: {
    status: 'pending',
    published: 'Un botón y un mensaje inicial que ordenan la conversación. Si ya usas una agenda, tu sitio lleva un botón hacia ella.',
  },
} as const;
