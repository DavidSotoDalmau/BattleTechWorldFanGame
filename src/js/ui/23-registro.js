/* ================= ficha de registro (círculos de armadura / estructura) ================= */
const LS={H:'CAB',CT:'TC',LT:'TI',RT:'TD',LA:'BI',RA:'BD',LL:'PI',RL:'PD'};
function pipRow(n,max,cls){let h='';for(let i=0;i<max;i++)h+=`<i class="pip ${cls}${i<n?'':' x'}"></i>`;return h;}
const RG={H:{x:106,y:2,w:48,h:42,rx:15},CT:{x:98,y:48,w:64,h:98,rx:8},LT:{x:54,y:48,w:44,h:98,rx:8},RT:{x:162,y:48,w:44,h:98,rx:8},LA:{x:6,y:54,w:44,h:132,rx:12},RA:{x:210,y:54,w:44,h:132,rx:12},LL:{x:66,y:152,w:60,h:176,rx:10},RL:{x:134,y:152,w:60,h:176,rx:10}};
const RGR={LT:{x:54,y:2,w:44,h:66,rx:8},CT:{x:98,y:2,w:64,h:66,rx:8},RT:{x:162,y:2,w:44,h:66,rx:8}};
function pipsSVG(n,max,cls,R){
  const x0=R.x+4,y0=R.y+15,w=R.w-8,h=R.h-19;let r=7,pitch,cols,rows;
  for(;r>=2;r-=.5){pitch=2*r+2.4;cols=Math.max(1,Math.floor(w/pitch));rows=Math.max(1,Math.floor(h/pitch));if(cols*rows>=max)break;}
  let o='';
  for(let i=0;i<max;i++){const row=Math.floor(i/cols),cnt=Math.min(cols,max-row*cols),col=i%cols;
    const cx=x0+(w-cnt*pitch)/2+pitch/2+col*pitch,cy=y0+pitch/2+row*pitch;
    o+=`<circle class="p ${cls}${i<n?'':' x'}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r).toFixed(1)}"/>`;}
  return o;
}
function figSVG(u,f,kind){
  const gone=u.gone||{};let body='';
  const spec=kind==='rear'?RGR:RG;
  for(const l of Object.keys(spec)){
    const R=spec[l];let n,max,cls,lab;
    if(kind==='ar'){n=u.ar[l];max=f.ar[l];cls='ar';lab=`${LS[l]} ${n}`;}
    else if(kind==='rear'){n=u.ar[l+'r'];max=f.ar[l+'r'];cls='ar';lab=`${LS[l]} ${n}`;}
    else{n=u.is[l];max=f.is[l];cls='is';lab=`${LS[l]} ${n}`;}
    const g=!!gone[l];
    body+=`<rect class="rg${g?' gone':''}" x="${R.x}" y="${R.y}" width="${R.w}" height="${R.h}" rx="${R.rx}"/>`+
      `<text x="${R.x+R.w/2}" y="${R.y+11}">${lab}</text>`+pipsSVG(n,max,cls,R)+
      (g?`<text class="gx" x="${R.x+R.w/2}" y="${R.y+R.h/2+8}">✕</text>`:'');
  }
  if(kind!=='rear')body+=`<rect class="deco" x="112" y="146" width="36" height="12" rx="4"/>`;
  return `<svg class="fgs" viewBox="0 0 260 ${kind==='rear'?70:332}" role="img" aria-label="${kind==='ar'?'Blindaje':kind==='is'?'Estructura interna':'Blindaje trasero'}">${body}</svg>`;
}
function recordSheet(u,live,noW){
  const f=freshState(u.key),d=MECHS[u.key],L=layout(u.key),gone=u.gone||{},crit=u.crit||{};
  const live_=live?`<div class="rsl"><span>Calor <b>${u.heat}</b></span>${u.shut?'<span class="bad">APAGADO</span>':''}${u.prone?'<span class="warn">CAÍDO</span>':''}${u.unc?'<span class="bad">INCONSCIENTE</span>':''}${u.tw?'<span>Torso girado</span>':''}<span>Piloto ${pipRow(u.pilot.w,6,'ar')}</span></div>${heatBar(u.heat)}`:'';
  const crits=[];for(const l of LOCS)for(const s_ of crit[l]||[]){const it=L[l][s_];if(it.t!=='w'&&it.t!=='a')crits.push(`${LS[l]}: ${{q:(EQ[it.k]||{}).n||'equipo',eng:'motor',gyro:'giroscopio',sens:'sensores',cock:'cabina',life:'soporte vital',act:'actuador '+(it.k||'')}[it.t]}`);}
  const wl=d.wp.map(([k,loc],i)=>{const W=WPN[k];const bad=gone[loc]||(crit[loc]||[]).some(s_=>{const it=L[loc][s_];return it.t==='w'&&it.i===i;});
    const am=W.am?d.am.reduce((a,[ak],j)=>a+(ak===k?(u.ammo?u.ammo[j]:0):0),0):null;
    return `<tr class="${bad?'bad':''}"><td>${W.n}</td><td>${LS[loc]}</td><td>${W.cl?W.cl+'×'+W.dmg:W.dmg}</td><td>${W.heat*(W.ultra?2:1)}</td><td>${W.r.join('/')}${W.min?' (mín '+W.min+')':''}</td><td>${bad?'Dañada':am===null?'OK':'Mun. '+am}</td></tr>`;}).join('');
  return `<div class="rs">${live_}<div class="rsl"><span><i class="pip ar"></i>blindaje</span><span><i class="pip is"></i>estructura interna</span><span><i class="pip ar x"></i>dañado</span></div>
  <div class="fgp"><div class="fgt">Blindaje</div>${figSVG(u,f,'ar')}</div>
  <div class="fgp"><div class="fgt">Blindaje trasero</div>${figSVG(u,f,'rear')}</div>
  <div class="fgp"><div class="fgt">Estructura interna</div>${figSVG(u,f,'is')}</div>
  ${noW?'':`<table style="margin-top:8px"><tr><th>Arma</th><th>Loc.</th><th>Daño</th><th>Calor</th><th>Alcance</th><th></th></tr>${wl}</table>`}
  ${crits.length?`<p class="warn" style="margin:6px 0 0">Críticos: ${crits.join('; ')}</p>`:''}</div>`;
}

