// Concatena three r128 + los complementos usados por el motor (todo desde el paquete npm three@0.128.0). Uso: node build-three.mjs <carpeta three> <salida>
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const [,, dir, out] = process.argv;
const files = ['build/three.min.js','examples/js/shaders/CopyShader.js','examples/js/shaders/LuminosityHighPassShader.js','examples/js/postprocessing/EffectComposer.js','examples/js/postprocessing/RenderPass.js','examples/js/postprocessing/ShaderPass.js','examples/js/postprocessing/UnrealBloomPass.js'];
const head = '/* three.js r128 (MIT, © 2010-2021 three.js authors) + CopyShader, LuminosityHighPassShader, EffectComposer, RenderPass, ShaderPass, UnrealBloomPass. Autoalojado: ver THIRD-PARTY.txt */\n';
writeFileSync(out, head + files.map((f) => readFileSync(join(dir, f), 'utf8').replace(/\r\n/g, '\n')).join('\n;\n') + '\n');
console.log('OK');
