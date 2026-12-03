/* ====== I18N: ES / EN / DE (capa de traducción en tiempo de ejecución) ====== */
var LANG='es';
const I18N=(function(){
  const D=JSON.parse(document.getElementById('i18n').textContent),IDX={en:1,de:2};
  const LOC={es:'es-ES',en:'en-US',de:'de-DE'};
  const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const stat=new Map(Object.entries(D.s)),pre=new Map(),suf=new Map(),gen=[];
  D.p.forEach(row=>{
    const k=row[0],parts=k.split(/\{\d+\}/),N=parts.length-1,lead=N>=1&&parts[0]==='',trail=N>=1&&parts[N]==='';
    const pcs=parts.map((q,i)=>{let a=q,pre='',post='';if(lead&&i===1){a=a.replace(/^\s+/,'');pre='\\s*';}if(trail&&i===N-1){a=a.replace(/\s+$/,'');post='\\s*';}return pre+esc(a)+post;});
    const re=new RegExp('^'+pcs.join('(.*?)')+'$','s'),e={re,en:row[1],de:row[2],n:N,lead,trail};
    const p0=parts[0].trim(),pl=parts[parts.length-1].trim();
    if(p0.length>=4){const key=p0.slice(0,4);(pre.get(key)||pre.set(key,[]).get(key)).push(e);}
    else if(pl.length>=4){const key=pl.slice(-4);(suf.get(key)||suf.set(key,[]).get(key)).push(e);}
    else gen.push(e);
  });
  [...pre.values(),...suf.values(),gen].forEach(a=>a.sort((x,y)=>y.re.source.length-x.re.source.length));
  // fragmentos estáticos para la sustitución de reserva (cadenas concatenadas)
  const frag=Object.keys(D.s).filter(k=>k.length>=4&&/[A-Za-zÀ-ÿ]{3}/.test(k)&&!/^[A-Z0-9 /.\-]+$/.test(k)).sort((a,b)=>b.length-a.length);
  let fragRe=null;
  try{fragRe=new RegExp('(?<![\\p{L}\\p{N}])(?:'+frag.map(esc).join('|')+')(?![\\p{L}])','gu');}catch(e){}
  const cache={en:new Map(),de:new Map()};
  function core(s,ix,depth,nofrag){
    const lang=ix===1?'en':'de',c=cache[lang];
    if(!nofrag&&c.has(s))return c.get(s);
    let r=null;const st=stat.get(s);
    if(st)r=st[ix-1];
    else{
      const cands=[];
      const a=pre.get(s.slice(0,4));if(a)cands.push(a);
      const b=suf.get(s.slice(-4));if(b)cands.push(b);
      cands.push(gen);
      outer:for(const list of cands)for(const e of list){const m=e.re.exec(s);if(m){
        r=(ix===1?e.en:e.de).replace(/\{(\d+)\}/g,(x,n)=>{const v=m[+n];return v==null?'':(depth<3?tr1(v,ix,depth+1):v);});
        if(e.lead&&m[1]==='')r=r.replace(/^\s+/,'');if(e.trail&&m[e.n]==='')r=r.replace(/\s+$/,'');break outer;}}
      if(r==null&&depth<3){
        let mm=/^(\d+\/\d+\/\d+ · )([\s\S]+)$/.exec(s);
        if(mm){const q=core(mm[2],ix,depth+1);if(q!==mm[2])r=mm[1]+q;}
        else{mm=/^([\s\S]*?[^\s.:;,!?…])([.:;,!?…]+)$/.exec(s);if(mm){const q=core(mm[1],ix,depth+1,true);if(q!==mm[1])r=q+mm[2];}}
      }
      if(r==null&&fragRe&&!nofrag){const t=s.replace(fragRe,m=>{const x=stat.get(m);return x?x[ix-1]:m;});if(t!==s)r=t;}
    }
    if(r==null)r=s;
    if(nofrag)return r;
    if(c.size>30000)c.clear();c.set(s,r);return r;
  }
  function tr1(t,ix,depth){
    const m=/^(\s*)([\s\S]*?)(\s*)$/.exec(t);if(!m[2])return t;
    return m[1]+core(m[2],ix,depth||0)+m[3];
  }
  const ORIG=new WeakMap(),AORIG=new WeakMap();
  const SKIP={SCRIPT:1,STYLE:1,TEXTAREA:1,NOSCRIPT:1};
  const ATTRS=['title','aria-label','placeholder','alt'];
  function setText(n){
    let o=ORIG.get(n);
    if(o&&n.data===o.t)o=o; // sin cambios desde nuestra última escritura
    if(!o||n.data!==o.t){o={s:n.data,t:n.data};ORIG.set(n,o);}
    const ix=IDX[LANG];const t=ix?tr1(o.s,ix,0):o.s;
    if(n.data!==t){o.t=t;n.data=t;}else o.t=n.data;
  }
  function setAttrs(el){
    let a=AORIG.get(el);if(!a){a={};AORIG.set(el,a);}
    for(const k of ATTRS){if(!el.hasAttribute||!el.hasAttribute(k))continue;const cur=el.getAttribute(k);let o=a[k];
      if(!o||o.t!==cur){o={s:cur,t:cur};a[k]=o;}
      const ix=IDX[LANG],t=ix?tr1(o.s,ix,0):o.s;if(t!==cur){o.t=t;el.setAttribute(k,t);}else o.t=cur;}
  }
  function walk(root){
    if(!root)return;
    if(root.nodeType===3){setText(root);return;}
    if(root.nodeType!==1)return;
    if(SKIP[root.tagName])return;
    setAttrs(root);
    for(let c=root.firstChild;c;c=c.nextSibling)walk(c);
  }
  let busy=false;
  const mo=new MutationObserver(ms=>{
    if(busy)return;busy=true;
    try{for(const m of ms){
      if(m.type==='childList')m.addedNodes.forEach(n=>walk(n));
      else if(m.type==='characterData'){const o=ORIG.get(m.target);if(!o||m.target.data!==o.t)setText(m.target);}
      else if(m.type==='attributes')setAttrs(m.target);
    }}finally{busy=false;mo.takeRecords();}
  });
  function start(){mo.observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTRS});}
  function tx(s){const ix=IDX[LANG];return ix&&typeof s==='string'?tr1(s,ix,0):s;}
  // canvas
  try{const P=CanvasRenderingContext2D.prototype;['fillText','strokeText','measureText'].forEach(f=>{const o=P[f];if(!o)return;P[f]=function(t,...r){return o.call(this,typeof t==='string'?tx(t):t,...r);};});}catch(e){}
  function set(l,quiet){
    if(!LOC[l])l='es';LANG=l;window.__loc=LOC[l];
    try{localStorage.setItem('bt_lang',l);}catch(e){}
    document.documentElement.lang=l;
    busy=true;try{walk(document.documentElement);}finally{busy=false;mo.takeRecords();}
    document.title={es:'BattleTech · Campaña mercenaria',en:'BattleTech · Mercenary campaign',de:'BattleTech · Söldnerkampagne'}[l];
    if(quiet)return;
    try{if(typeof B!=='undefined'&&B&&typeof draw==='function')draw();}catch(e){}
    try{if(typeof S!=='undefined'&&S&&!B&&!SB&&!$('#mroot').firstChild&&typeof hubView==='function')hubView();else if(typeof S!=='undefined'&&!S&&typeof menuView==='function'&&!$('#mroot').firstChild)menuView();}catch(e){}
  }
  let init='es';try{init=localStorage.getItem('bt_lang')||'';}catch(e){}
  if(!init){const n=(navigator.language||'es').slice(0,2);init=n==='de'?'de':n==='en'?'en':'es';}
  return {set,walk,tx,start,init,tr:tx};
})();
function LANGH(){
  return `<div class="btns" style="margin-top:0">${[['es','Español'],['en','English'],['de','Deutsch']].map(([k,n])=>`<button class="btn sm ${LANG===k?'pri':''}" data-act="lang" data-l="${k}">${n}</button>`).join('')}</div>`;
}
Object.assign(ACT,{
  lang(d){I18N.set(d.l);},
  langcycle(){I18N.set({es:'en',en:'de',de:'es'}[LANG]||'es');}
});
(function(){
  I18N.set(I18N.init,true);I18N.start();
})();

show();
I18N.walk(document.documentElement);
