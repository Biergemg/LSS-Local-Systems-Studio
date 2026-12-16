# LSS WEB V10 — modelo de confianza

Tres propiedades distintas. Confundirlas fue el defecto original (SHA-256 + manifiesto escrito por el agente).

| Propiedad | Pregunta | Mecanismo en V10 | ¿Lo puede falsificar el constructor? |
|---|---|---|---|
| **Integridad** | ¿El archivo cambió desde que se registró? | SHA-256 + cadena de hashes del registro de QA (`prevHash`/`recordHash`/`finalDigest`) + digest del árbol material | Sí, si controla además el registro (puede recalcular la cadena). La integridad solo detecta alteración *parcial* o descuidada. |
| **Procedencia** | ¿Esos comandos corrieron realmente sobre ESTE código? | Runner canónico (`run-qa.mjs`) que ejecuta solo comandos de `qa.config.json` **del commit**; el verificador recalcula veredictos desde logs/JSON crudos; árbol limpio antes/después de cada check; vínculo a `materialDigest`, lockfiles y runner | Localmente sí (R-01). En CI, solo con atestación de GitHub verificada (`gh attestation verify` + bundle). |
| **Autenticidad** | ¿Quién aprobó? | Firmas SSH (`ssh-keygen -Y`) verificadas contra `v10/trust/allowed_signers`, con rol en `roles.json` y separación de funciones (el constructor no puede firmar) | No, **si** la clave privada humana está fuera del alcance del agente (FIDO2 `-sk` con verificación de usuario, o frase de contraseña que el agente no conoce). |

## Estado derivado, no declarado
`verify-run.mjs` calcula el estado de cada gate (`NOT_STARTED → IN_PROGRESS → EVIDENCE_READY → VERIFIED → APPROVED`, más `BLOCKED` y `REJECTED`) leyendo archivos, firmas y registros. El manifiesto solo declara identidad (modo, perfil, constructor, commit, base). Nada se "marca".

* Un gate no avanza si una dependencia obligatoria no está satisfecha (`DEP_INCOMPLETE`).
* Las aprobaciones se vinculan a `materialDigest` (árbol material), `humanEvidenceDigest`, `mode` y `profile`: si cambia código, evidencia humana, modo o perfil después de firmar, la firma deja de aplicar.
* El **piso de modo** (`hotfix < revision < new-build`) y el **piso de riesgo** se calculan desde el diff real contra `merge-base(main)`. Declarar un modo o riesgo menor es bloqueo, no opción. Riesgo alto/crítico añade `independent-review` aunque el modo no lo exija.

## Salida por capas (nunca un único PASS)
1. Código técnicamente verificado (con su procedencia: `LOCAL_UNATTESTED`, `CI_CLAIMED_ATTESTATION_NOT_VERIFIED`, `CI_ATTESTED`).
2. Revisión artística (revisores humanos firmados, ciegos cuando el perfil lo exige; la crítica IA se reporta aparte y no cuenta).
3. Aceptación del titular (firma).
4. Publicación autorizada (firma + procedencia atestada **o** excepción firmada por el titular `exception:local-provenance`, que queda registrada como tal).

`V10 ENGINEERING VERIFIED` describe la infraestructura. No equivale a `PREMIUM VERIFIED` ni a `TOP 1 % VERIFIED`.

## Lo que este diseño NO puede impedir (riesgo residual)
* **R-01** Un único actor con control del código, del ejecutor y de los archivos locales puede fabricar un registro de QA completo (logs, hashes, cadena). Se bloquea la *publicación* en la frontera de confianza (CI atestado o excepción firmada por humano), no la fabricación local. Prueba: `T03b`.
* **R-02** El agente constructor puede modificar `allowed_signers`, `roles.json`, el runner o el verificador en la misma rama. Mitigación: CODEOWNERS + branch protection + revisión obligatoria **en GitHub** (configuración remota; no verificada ni activada por V10), y `pins.json` firmado.
* **R-03** Si la clave privada humana está al alcance del agente (archivo sin frase, agente SSH desbloqueado), el agente puede firmar como humano. La separación de funciones por claves solo protege si la clave exige presencia humana.
* **R-04** La validación estructural de documentos no juzga veracidad ni calidad: prosa sin sentido pero bien formada pasa `VERIFIED`. Por eso los gates creativos, de revisión y de aprobación exigen firma humana.
* **R-05** axe, Lighthouse y Playwright cubren una parte de accesibilidad y rendimiento. No certifican WCAG ni Core Web Vitals de campo.
* **R-06** Las variables de entorno y el nombre de proveedor de CI son declarativos; solo una atestación verificada (Sigstore/GitHub) acredita que corrió en CI.

## Configurar la confianza externa (acciones del titular)
1. Generar una clave con presencia humana: `ssh-keygen -t ed25519-sk -O verify-required -C titular-lss`.
2. Añadirla a `v10/trust/allowed_signers` con `namespaces="lss-web-v10"` y declarar el rol en `v10/trust/roles.json`.
3. En GitHub: CODEOWNERS sobre `v10/**`, `.github/**` y `v10/trust/**`; branch protection en `main` con revisión obligatoria y el check `V10` requerido. *(Requiere autorización del titular; V10 no lo modifica.)*
4. Firmar `v10/trust/pins.json` (digests de runner, verificador, contrato y configuración de QA) con la misma clave.

Hasta completar el paso 2, toda aprobación es `NOT_CERTIFIED` y `publication-authorization` no puede llegar a `APPROVED`.
