// LSS WEB V10 — fragmento bash que ejecuta el runner de QA dentro de Linux y propaga SU resultado.
// Defecto corregido (10.4.1): antes el runner iba en `node run-qa.mjs | grep … || true`, que descartaba el código de salida y la salida íntegra:
// un runner con fallas terminaba con código 0. Ahora: (1) salida COMPLETA a un log que se conserva en el expediente, (2) el código del runner se captura,
// (3) el registro se copia siempre que exista (la evidencia de un fallo es evidencia), (4) el script termina con el código del runner.
// Variables esperadas: RUN, MODE, SRC (carpeta del proyecto original), y el directorio actual es la copia de trabajo en Linux.
export const RUNNER_SH = String.raw`
LOG="/tmp/v10-runqa-$RUN.log"
set +e
node v10/scripts/run-qa.mjs --run "$RUN" --mode "$MODE" > "$LOG" 2>&1
RC=$?
set -e
grep -E "^\[|RUNNER|REHÚSA|Error|REGISTRO" "$LOG" || true
mkdir -p "$SRC/v10/runs/$RUN"
cp "$LOG" "$SRC/v10/runs/$RUN/qa-linux-runner.log"
if [ ! -f "v10/runs/$RUN/run-record.json" ]; then echo "SIN REGISTRO: el runner no escribió run-record.json (código $RC)"; exit 4; fi
rm -rf "$SRC/v10/runs/$RUN/qa" "$SRC/v10/runs/$RUN/run-record.json"
cp -r "v10/runs/$RUN/qa" "$SRC/v10/runs/$RUN/qa"; cp "v10/runs/$RUN/run-record.json" "$SRC/v10/runs/$RUN/run-record.json"
echo "REGISTRO LINUX COPIADO a v10/runs/$RUN"
echo "RUNNER_EXIT=$RC"
if [ "$RC" -ne 0 ]; then echo "EL RUNNER REPORTÓ FALLAS (código $RC): registro y log íntegro conservados en v10/runs/$RUN"; exit "$RC"; fi
`;
