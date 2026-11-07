// Porta el motor A 2.1 (JS dentro de pilot/03/a-visor-21/index.html) a public/visor/engine.js.
// Uso: node port-engine.mjs <entrada.html> <salida.js>. Cada reemplazo debe coincidir EXACTAMENTE una vez.
import { readFileSync, writeFileSync } from 'node:fs';
const [,, inp, out] = process.argv;
const html = readFileSync(inp, 'utf8').replace(/\r\n/g, '\n');
const s0 = html.indexOf("<script>\n(function(){\n'use strict';");
const s1 = html.lastIndexOf('})();\n</script>');
if (s0 < 0 || s1 < 0) throw new Error('no se encontró el bloque del motor');
let js = html.slice(s0 + '<script>\n'.length, s1 + '})();\n'.length);
function rep(a, b) { const n = js.split(a).length - 1; if (n !== 1) throw new Error(`reemplazo ${n}× (esperado 1): ${a.slice(0, 70)}`); js = js.replace(a, () => b); }
function cut(a0, a1, b = '') { const i = js.indexOf(a0); const j = js.indexOf(a1, i); if (i < 0 || j < 0) throw new Error('corte: ' + a0.slice(0, 50)); js = js.slice(0, i) + b + js.slice(j + a1.length); }

rep("(function(){\n'use strict';\nvar T=window.THREE,root=document.documentElement,film=document.getElementById('film'),cv=document.getElementById('gl');\nvar reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;\nif(!T||!T.EffectComposer||!T.UnrealBloomPass||!T.ShaderPass)return;\nvar renderer;\ntry{renderer=new T.WebGLRenderer({canvas:cv,antialias:false,alpha:false,powerPreference:'high-performance'})}catch(e){return}\nif(!renderer.getContext())return;\ncv.addEventListener('webglcontextlost',function(e){e.preventDefault();root.classList.remove('gl')});\n",
"(function(){\n'use strict';\n/* Motor «Visor» (A 2.1 → integración comercial). Three.js r128 autoalojado. La página lo inicia con LSSVisor.start(cfg). */\nfunction boot(cfg){\nvar T=window.THREE,stage=cfg.stage,cv=cfg.canvas,reduce=false;\nif(!T||!T.EffectComposer||!T.UnrealBloomPass||!T.ShaderPass||!stage||!cv)return null;\nvar renderer;\ntry{renderer=new T.WebGLRenderer({canvas:cv,antialias:false,alpha:false,powerPreference:'high-performance'})}catch(e){return null}\nif(!renderer.getContext())return null;\nvar active=false,raf=0,ready=false,dead=false,rl=0,anchors=[],fnl=null,vis=new Map(),io=null,ro=null;\ncv.addEventListener('webglcontextlost',function(e){e.preventDefault();destroy();cfg.onLost&&cfg.onLost()});\n");
rep("var P=innerHeight>innerWidth*1.05;", "var P=(stage.clientHeight||innerHeight)>(stage.clientWidth||innerWidth)*1.05;");
cut("var STN=[ [null],", "[null]];\n", "");
rep("var track=film,target=0,cur=0", "var target=0,cur=0");
rep("vw=innerWidth;vh=innerHeight;var np=vh>vw*1.05;if(np!==P){location.reload();return}", "vw=stage.clientWidth||innerWidth;vh=stage.clientHeight||innerHeight;if(dead)return;var np=vh>vw*1.05;if(np!==P){clearTimeout(rl);rl=setTimeout(function(){location.reload()},350);return}");
rep("\n film.style.setProperty('--track',(vh*(P?7.2:8.2))+'px');needs=true}", "\n needs=true}");
rep("function getTarget(){var r=film.getBoundingClientRect(),m=r.height-vh;return m>0?cl(-r.top/m,0,1):0}\naddEventListener('scroll',function(){needs=true},{passive:true});addEventListener('resize',resize);addEventListener('orientationchange',function(){setTimeout(resize,250)});\n",
`/* Progreso de cámara a partir de las secciones reales de la página: cada [data-kf] ancla un fotograma clave en su centro;
   [data-kf-final] fija el fotograma final mientras su sección está a la vista (hay salas opacas entre ambos tramos). */
function measure(){var sy=scrollY,vv=innerHeight;anchors=[];fnl=null;
 [].forEach.call(document.querySelectorAll('[data-kf]'),function(el){var r=el.getBoundingClientRect(),top=r.top+sy,k=parseFloat(el.getAttribute('data-kf'));
  if(el.hasAttribute('data-kf-final')){fnl={top:top,kf:k};return}
  anchors.push({a:top+r.height/2-vv/2,kf:k})})}
function kfAt(y){
 if(fnl&&y+innerHeight>fnl.top)return fnl.kf;
 if(!anchors.length)return 0;
 if(y<=anchors[0].a)return anchors[0].kf;
 for(var i=0;i<anchors.length-1;i++){var A=anchors[i],B=anchors[i+1];if(y<B.a)return B.a>A.a?lerp(A.kf,B.kf,(y-A.a)/(B.a-A.a)):B.kf}
 return anchors[anchors.length-1].kf}
function getTarget(){return cl(kfAt(scrollY)/NK,0,1)}
function onScroll(){needs=true}
function onResize(){measure();resize()}
function onOrient(){setTimeout(onResize,250)}
addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',onResize);addEventListener('orientationchange',onOrient);
function setActive(v){if(dead||v===active)return;active=v;cfg.onActive&&cfg.onActive(v);if(v){lastT=performance.now();needs=true;if(!raf&&ready)raf=requestAnimationFrame(frame)}}
function destroy(){if(dead)return;dead=true;active=false;if(raf)cancelAnimationFrame(raf);clearTimeout(rl);removeEventListener('scroll',onScroll);removeEventListener('resize',onResize);removeEventListener('orientationchange',onOrient);io&&io.disconnect();ro&&ro.disconnect();try{composer&&composer.renderTarget1&&composer.renderTarget1.dispose();composer&&composer.renderTarget2&&composer.renderTarget2.dispose();renderer.dispose();renderer.forceContextLoss()}catch(e){}if(window.__lssVisor===api)window.__lssVisor=null}
`);
cut("var elCap=document.getElementById('capt')", "capTimer=0;\n", "var elTC=cfg.tc||null;\n");
cut("function setCap(i){", "},reduce?0:260)}\n", "");
rep(" requestAnimationFrame(frame);\n var dt=", " raf=0;if(!active||dead)return;raf=requestAnimationFrame(frame);\n var dt=");
rep(" var st=z.i+(z.f>.5?1:0);setCap(st);\n elHero.style.opacity=String(1-sm(.0,.035,cur));elHero.style.pointerEvents=cur>.05?'none':'auto';elEnd.classList.toggle('on',cur>.965);\n var secs=cur*68,fr=Math.floor(secs*24);elTC.textContent=", " if(elTC){var secs=cur*68,fr=Math.floor(secs*24);elTC.textContent=");
rep("+':'+pad(fr%24,2);\n", "+':'+pad(fr%24,2)}\n");
cut(" var g=document.getElementById('grain')", "g.style.display='none';\n", "");
rep(" resize();buildComposer();resize();setMsg(0);root.classList.add('gl');requestAnimationFrame(frame);\n", " if(dead)return;measure();resize();buildComposer();resize();setMsg(0);cur=target=getTarget();ready=true;\n if(window.IntersectionObserver){io=new IntersectionObserver(function(es){es.forEach(function(e){vis.set(e.target,e.isIntersecting)});var any=false;vis.forEach(function(v){if(v)any=true});setActive(any)});[].forEach.call(document.querySelectorAll('[data-kf-zone]'),function(z){io.observe(z)})}\n if(window.ResizeObserver){ro=new ResizeObserver(function(){measure();needs=true});ro.observe(document.body)}\n cfg.onReady&&cfg.onReady();setActive(true);\n");
rep("var fl=document.fonts&&document.fonts.load?Promise.all([document.fonts.load('500 30px \"IBM Plex Mono\"'),document.fonts.load('400 30px \"Instrument Serif\"'),document.fonts.load('700 30px \"Space Grotesk\"')]).catch(function(){}):Promise.resolve();",
"var fl=document.fonts&&document.fonts.load?Promise.all((cfg.fontLoad||[]).map(function(f){return document.fonts.load(f)})).catch(function(){}):Promise.resolve();");
rep("g.font='500 '+(P?50:50)+'px \"IBM Plex Mono\",ui-monospace,monospace';", "g.font='500 50px '+(cfg.fontMono||'\"IBM Plex Mono\"')+',ui-monospace,monospace';");
// cierre: API pública
const tail = "window.__lssA={";
const ti = js.indexOf(tail);
if (ti < 0) throw new Error('no se halló __lssA');
js = js.slice(0, ti) + `var api={destroy:destroy,
 get info(){return {calls:renderer.info.render.calls,tris:renderer.info.render.triangles,geo:renderer.info.memory.geometries,tex:renderer.info.memory.textures}},
 get p(){return cur},get q(){return {bloom:bloomOn,dpr:dprScale,ema:ema,active:active}},
 setKf:function(k){measure();var y=0;if(fnl&&k>=fnl.kf)y=fnl.top-innerHeight*.35;else{y=anchors.length?anchors[0].a:0;for(var i=0;i<anchors.length;i++){if(anchors[i].kf<=k)y=anchors[i].a;if(i<anchors.length-1&&k>anchors[i].kf&&k<anchors[i+1].kf){y=lerp(anchors[i].a,anchors[i+1].a,(k-anchors[i].kf)/(anchors[i+1].kf-anchors[i].kf));break}}}scrollTo(0,Math.max(0,y));needs=true}};
window.__lssVisor=api;
return api;
}
window.LSSVisor={start:boot};
})();
`;
// sin sentencias de depuración de la creación original
writeFileSync(out, js);
console.log('OK', js.length, 'bytes');
