# Brief — remediación de LSS WEB V10 (expediente de prueba real)

## Audiencia
El titular de Local Systems Studio, que decide si V10 puede gobernar la producción web de la agencia, y los agentes de Claude Code y Codex que ejecutan el sistema dentro de este repositorio. Un tercero técnico debe poder reproducir el expediente leyendo únicamente los archivos versionados y los registros del runner.

## Objetivo
Demostrar con ejecución real, sobre el sitio actual, que el runner canónico registra hechos, que el verificador recalcula los veredictos desde datos crudos y que ninguna capa de aprobación se declara sin firma humana. El resultado esperado no es un sello de calidad, sino un estado derivado por capa: técnico, artístico, titular y publicación.

## Restricciones
No se publica ni se hace push. No se usan credenciales ni se modifica configuración remota. No se tocan secretos ni DNS. Las herramientas de calidad se instalan aisladas en v10/qa con su propio lockfile. Las licencias dudosas quedan señaladas para decisión humana y no se resuelven por el agente. La estética no se evalúa en este expediente.

## Prueba disponible
Línea base reproducible del 2026-11-06 con lint, tipos y build en verde; pruebas adversariales con repositorios Git temporales y firmas SSH reales; hashes del respaldo histórico verificados 256 de 256; versiones fijadas de Playwright, axe-core y Lighthouse en el lockfile aislado. No existen mediciones de campo ni revisión humana independiente todavía.
