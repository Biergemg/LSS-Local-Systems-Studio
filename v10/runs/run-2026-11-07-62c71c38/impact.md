# Impacto — remediación de V10

## Alcance
El cambio sustituye el verificador de release, añade el runner canónico, la máquina de estados derivada, las firmas SSH para aprobaciones y revisiones, los módulos de conocimiento, la rúbrica, el protocolo de benchmark, la configuración de CI y los archivos de gobierno. No modifica componentes, rutas ni estilos del sitio público, y no cambia contenido comercial ni datos de contacto.

## Riesgo
Riesgo: crítico
Se toca el verificador, el runner, los contratos de agentes, el CI y los archivos de confianza, todos clasificados como críticos por ruta. El riesgo para el sitio publicado es bajo porque el código de la aplicación no cambia, pero el riesgo para el proceso de aprobación es alto: un error en el verificador podría autorizar lo que no debe. Por eso se exige revisión independiente.

## Plan de reversión
La rama se revierte con git revert del commit de remediación o descartando la rama local, ya que no hubo push ni merge. El respaldo histórico externo conserva los archivos retirados y las modificaciones previas del árbol con sus hashes. Las skills globales pueden restaurarse con el script de sincronización desde cualquier commit anterior.
