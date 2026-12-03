/* ================= utilidades ================= */
const $=(s,r=document)=>r.querySelector(s);
/* Puntos de extensión: los módulos se enganchan aquí en vez de reasignar funciones.
   on(evt,fn) registra · emit(evt,...a) avisa a todos (errores aislados) ·
   filter(evt,valor,...a) encadena el valor por cada manejador · first(evt,...a) devuelve el primer resultado verdadero (interceptar).
   Eventos: days(n) · hub:before · hub:after · view:company|contracts|market(html) · fc:finish(res,why) · battle:result(res) · sb:start · sb:check · sb:pre-end(res) · sb:end(res) (interceptar) */
const HOOK=(()=>{const H={};const l=e=>H[e]||(H[e]=[]);return{
  on(e,f){l(e).push(f);},
  emit(e,...a){l(e).forEach(f=>{try{f(...a);}catch(x){console.error('HOOK',e,x);}});},
  filter(e,v,...a){return l(e).reduce((v2,f)=>f(v2,...a),v);},
  first(e,...a){for(const f of l(e)){const r=f(...a);if(r)return r;}return false;}};})();
let LD=[0,0];
const rnd=n=>Math.floor(Math.random()*n),pick=a=>a[rnd(a.length)],d6=()=>1+rnd(6),r2=()=>{const a=d6(),b=d6();LD=[a,b];return a+b;};
const fmt=n=>Math.round(n).toLocaleString(window.__loc||'es-ES');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pct=x=>Math.round(x*100)+'%';
const P2=n=>{if(n<=2)return 1;if(n>12)return 0;let c=0;for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)if(a+b>=n)c++;return c/36;};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

