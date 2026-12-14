/* ====== APOYO AÉREO EN COMBATE TERRESTRE: cazas de tu hangar ====== */
window.DEPA=window.DEPA||new Set();
const AIRMAX=3,airCost=a=>AFT[a.key].t*300,aaCap=u=>!u.dead&&isAlive(u)&&u.kind!=='inf'&&(u.d.wp||[]).some(([k])=>{const w=WPN[k];return w&&(w.cl||w.dmg>=5);});
function airDeployH(){
  S.aero=S.aero||[];if(!S.aero.length)return '';
  const rows=S.aero.map(a=>{const d=AFT[a.key],fl=aeroFlyable(a),on=DEPA.has(a.id);
    return `<div class="card rowh"><div><b>${esc(d.n)} ${esc(d.v)}</b><div class="sub">${a.pil?esc(a.pil.name)+' ('+a.pil.g+'/'+a.pil.p+')':'Sin piloto'} · estado ${Math.round(aeroCond(a)*100)} % · ${d.bb} bombas</div></div><button class="btn sm ${on?'pri':''}" data-act="depair" data-id="${a.id}" ${fl?'':'disabled'}>${fl?(on?'Apoyo ✓':'Apoyo'):'No operativo'}</button></div>`;}).join('');
  return `<h3>Apoyo aéreo (hasta ${AIRMAX})</h3><div class="sub">Cada caza puede hacer hasta 2 pasadas de ataque durante la misión. Coste de la salida: 300 C por tonelada.</div>${rows}`;
}
const _dm=deployModal;
deployModal=function(){
  _dm();const m=document.querySelector('.modal'),b=m&&m.querySelector('[data-act="go"]');
  if(m&&b){const h=airDeployH();if(h){const wrap=b.parentElement;wrap.insertAdjacentHTML('beforebegin',h);}}
};
Object.assign(ACT,{
  depair(d){const id=+d.id;if(DEPA.has(id))DEPA.delete(id);else if(DEPA.size<AIRMAX){const a=(S.aero||[]).find(x=>x.id===id);if(a&&aeroFlyable(a))DEPA.add(id);}deployModal();},
  airsel(d){if(!B||B.phase!=='fire')return;const f=B.air.find(x=>x.id==d.id);if(!f||f.gone||f.fled||f.used===B.turn)return;B.ui.air=B.ui.air==f.id?null:f.id;B.ui.airT=null;B.ui.airDir=B.ui.airDir||0;if(B.ui.air==null)B.airFx=null;updUI();draw();},
  airdir(d){if(!B||B.ui.air==null)return;B.ui.airDir=+d.d;airPrev();updUI();draw();},
  airm(d){if(B&&B.ui){B.ui.airM=d.m;airPrev();updUI();draw();}},
  airb(d){if(B&&B.ui){B.ui.airB=d.b;updUI();}},
  airl(d){if(B&&B.ui){B.ui.airL=+d.n;airPrev();updUI();draw();}},
  airgo(){if(B&&B.ui.air!=null&&B.ui.airT)airStrike(B.ui.airT);},
  aircl(){if(B){B.ui.air=null;B.ui.airT=null;B.airFx=null;updUI();draw();}},
  airok(){closeModal();if(!B)return;B.ui.air=null;B.airFx=B.airFx;const r=checkEnd();if(r){endBattle(r);flushReport();return;}updUI();draw();}
});
const _sb=startBattle;
startBattle=function(ids,quick){
  const fl=[...DEPA].map(id=>(S.aero||[]).find(a=>a.id===id)).filter(a=>a&&aeroFlyable(a));
  _sb(ids,quick);
  if(!B)return;
  B.air=quick?[]:fl.map(a=>{const d=AFT[a.key];return {id:a.id,a,d,pil:a.pil,ar:{...(a.st?a.st.ar:d.ar)},si:a.st?a.st.si:d.si,passes:0,used:-1,bombs:d.bb,kills:0,w:a.pil.w,gone:false,fled:false,pdead:false};});
  DEPA=new Set();window.DEPA=DEPA;
  if(B.air.length){blog(`<b>Apoyo aéreo disponible:</b> ${B.air.map(f=>esc(f.d.n)).join(', ')}.`);updUI();}
};
function airHit(f,dmg){
  let rem=dmg;for(const k of ['N','L','R','A']){const t=Math.min(f.ar[k],rem);f.ar[k]-=t;rem-=t;if(!rem)break;}
  if(rem>0){f.si-=Math.ceil(rem/5);if(r2()>=11)f.w=Math.min(5,f.w+1);}
  if(f.si<=0)f.gone=true;
}
/* la pasada cubre el hexagono objetivo y los dos contiguos segun la direccion de vuelo (0-5) */
const AIRARR=['↑','↗','↘','↓','↙','↖'];
function airStrip(h,dir,len){const D=DIRS[((dir%6)+6)%6],L=len||(B&&B.ui&&B.ui.airL)||3,out=[];for(let i=-Math.floor((L-1)/2);i<=Math.floor(L/2);i++)out.push({q:h.q+D[0]*i,r:h.r+D[1]*i});return out.filter(x=>inMap(B.map,x.q,x.r));}
const AIRMODES={strafe:['Ametrallado','Strafe'],strike:['Ataque puntual','Strike'],dive:['Bombardeo en picado','Dive bomb'],level:['Bombardeo a nivel','Level bomb']};
const AIRBOMB={he:['Bomba HE','HE bomb'],cl:['Racimo','Cluster'],inc:['Incendiaria','Incendiary']};
const airHexes=(h,dir,m)=>(m==='strike'||m==='dive')?[{q:h.q,r:h.r}].filter(x=>inMap(B.map,x.q,x.r)):airStrip(h,dir);
const airMaxPasses=f=>Math.max(2,Math.min(4,Math.floor((f.d.ts||4)/2)));
function airPrev(){B.airFx=B.ui.airT?airHexes(B.ui.airT,B.ui.airDir||0,B.ui.airM||'strafe'):null;}
/* fuego tierra-aire (AT2 p.27): cualquier unidad con armas dispara al caza; alcance largo +2 por nivel de altitud (strike/picado vuelan más bajo) */
function airAA(f,cen,low){
  const L=[],alt=low?1:2;let n=0;
  for(const u of B.units.filter(x=>x.side==='e'&&!x.kind&&isAlive(x)&&x.d&&x.d.wp&&!x.hid)){
    if(n>=6)break;
    const ws=u.d.wp.map(w=>WPN[Array.isArray(w)?w[0]:w]).filter(w=>w&&!(w.min>0&&hdist(u,cen)<=w.min)&&hdist(u,cen)<=w.r[2]+2*alt);
    if(!ws.length)continue;n++;const w=ws.sort((a,b)=>(b.dmg*(b.cl||1))-(a.dmg*(a.cl||1)))[0],need=(u.pilot?u.pilot.g:4)+5,roll=r2(),hit=roll>=need;
    L.push(`${esc(u.d.n)} dispara al caza (${w.n}): ${roll} (necesita ${need}) ${hit?'impacta.':'falla.'}`);
    if(hit)airHit(f,Math.max(2,Math.round(w.dmg*(w.cl?w.cl/2:1))));}
  return L;
}
function airStrike(h){
  const f=B.air.find(x=>x.id===B.ui.air);if(!f)return;
  if(!inMap(B.map,h.q,h.r)){return;}
  const L=[],me=esc(f.d.n),cen={q:h.q,r:h.r},hexes=airHexes(h,B.ui.airDir||0,B.ui.airM||'strafe');
  B.airFx=hexes.slice();
  L.push(`<b>${me}</b> inicia la pasada sobre el objetivo.`);
  /* fuego antiaéreo */
  const md=B.ui.airM||'strafe',bty=B.ui.airB||'he';L.push(`Modo: ${AIRMODES[md][0]}${md==='strafe'?'':''}.`);
  for(const t of airAA(f,cen,md==='strike'||md==='dive'))L.push(t);
  if(f.gone){L.push(`<b class="bad">El ${me} es derribado antes de atacar.</b>`);}
  else{
    const g=f.pil.g,wk=f.d.wp.filter(w=>w[1]==='N').map(w=>aeroWD(w[0],1).dmg),tot=wk.reduce((a,b)=>a+b,0),before=new Set(B.units.filter(u=>!isAlive(u)).map(u=>u.id));
    const hurt=(t,d,tag)=>{let rem=d,n=0;const sd=sideOf({q:t.q,r:t.r+3},t);while(rem>0){const c=Math.min(5,rem);hitAt(t,sd,c,true);rem-=c;n+=c;}
      if(t.side==='p'){L.push('<b class="bad">¡Fuego amigo!</b>');}L.push(`${tag}: ${esc(t.d?t.d.n:'Edificio')} recibe ${n} puntos de daño.`);};
    if(md==='strafe'||md==='strike'){const need=g+(md==='strike'?3:4);
      for(const hx of hexes){const t=unitAt(hx.q,hx.r);if(!t)continue;
        const roll=r2();if(roll>=need)hurt(t,tot,AIRMODES[md][0]);else L.push(`${AIRMODES[md][0]}: ${esc(t.d.n)} esquiva la pasada.`);}}
    else{
      const nb=Math.min(md==='level'?hexes.length:Math.min(2,f.bombs),f.bombs),tgt=md==='level'?hexes:Array(nb).fill(cen),need=g+(md==='dive'?2:3);
      for(let i=0;i<nb;i++){f.bombs--;const roll=r2();let tx=tgt[i]||cen;
        if(roll<need){
          if(md==='dive'){const dd=DIRS[(d6()-1)%6],dist=d6();tx={q:tx.q+dd[0]*Math.ceil(dist/2),r:tx.r+dd[1]*Math.ceil(dist/2)};L.push(`Bomba: se dispersa ${Math.ceil(dist/2)} hexágono(s).`);}
          else{const dd=pick(DIRS);tx={q:tx.q+dd[0],r:tx.r+dd[1]};L.push('Bomba: se desvía a un hexágono vecino.');}}
        if(!inMap(B.map,tx.q,tx.r)){L.push('Bomba: cae fuera del mapa.');continue;}
        B.airFx.push(tx);
        const bomb=(c,dmg,tag)=>{const t=unitAt(c.q,c.r),bt=BLD[B.map.t[hk(c.q,c.r)]];
          if(t)hurt(t,dmg,tag);else if(bt){const px=bproxy('b:'+hk(c.q,c.r));hitAt(px,'front',dmg,true);L.push('Bomba: impacta en un edificio.');}else L.push('Bomba: cae en un hexágono vacío.');};
        if(bty==='cl'){bomb(tx,5,'Racimo');for(const D of DIRS){const c={q:tx.q+D[0],r:tx.r+D[1]};if(inMap(B.map,c.q,c.r)&&unitAt(c.q,c.r))bomb(c,5,'Racimo');}}
        else if(bty==='inc'){bomb(tx,5,'Incendiaria');if(typeof fireStart==='function'&&B.fire)fireStart(tx.q,tx.r,'bomba incendiaria');}
        else bomb(tx,10,'Bomba');}}
    for(const u of B.units)if(u.side==='e'&&!isAlive(u)&&!before.has(u.id)){f.kills++;L.push(`Baja enemiga: ${esc(u.d.n)}.`);}
  }
  f.used=B.turn;f.passes++;
  if(!f.gone&&f.passes>=airMaxPasses(f)){f.fled=true;L.push(`${me} regresa a repostar.`);}
  if(f.gone)L.push(`<b class="bad">El ${me} es derribado.</b>`);
  L.push(`Integridad del caza: ${Math.round(Math.max(0,f.si)/f.d.si*100)} %.`);
  modal(`<h3>Pasada de ataque</h3>${L.map(t=>`<p>${t}</p>`).join('')}<div class="btns last"><button class="btn pri" data-act="airok">Continuar</button></div>`,true);
  B.ui.air=null;B.ui.airT=null;blog(`Apoyo aéreo: ${me} ataca (${f.kills} bajas acumuladas).`);draw();
}
const _th=tapHex;
tapHex=function(h){if(B&&B.ui&&B.ui.air!=null&&B.phase==='fire'&&B.air){if(!inMap(B.map,h.q,h.r))return;const t=B.ui.airT;if(t&&t.q===h.q&&t.r===h.r){airStrike(h);return;}B.ui.airT={q:h.q,r:h.r};airPrev();updUI();draw();return;}_th(h);};
const _uu=updUI;
updUI=function(){
  _uu();if(B&&B.phase!=='fire')B.airFx=null;if(!B||!B.air||!B.air.length||B.phase!=='fire')return;
  const sh=$('#sheet');if(!sh)return;
  const rows=B.air.map(f=>{const st=f.gone?'Derribado':f.fled?'Repostando':f.used===B.turn?'Ya ha atacado este turno':'';
    return `<div class="rowh"><div><b>${esc(f.d.n)}</b> <span class="sub">${esc(f.pil.name)} · integridad ${Math.max(0,Math.round(f.si/f.d.si*100))} % · ${f.bombs} bombas · ${airMaxPasses(f)-f.passes} pasadas</span></div>${st?`<span class="sub">${st}</span>`:`<button class="btn sm ${B.ui.air===f.id?'on':''}" data-act="airsel" data-id="${f.id}">${B.ui.air===f.id?'Elige objetivo…':'Pasada de ataque'}</button>`}</div>`;}).join('');
  sh.insertAdjacentHTML('afterbegin',`<div class="card" style="margin-bottom:8px"><b>Apoyo aéreo</b>${rows}${B.ui.air!=null?`<div class="sub">${TX('Toca el hexágono objetivo y elige la dirección de la pasada: se ataca ese hexágono y los dos contiguos en la línea de vuelo (se ven marcados). El fuego amigo es posible. Toca de nuevo el objetivo o pulsa Atacar para confirmar.','Tap the target hex and choose the strafing direction: that hex and the two next to it along the flight line are attacked (shown highlighted). Friendly fire is possible. Tap the target again or press Attack to confirm.','Tippe das Zielfeld und wähle die Anflugrichtung: Das Feld und die zwei angrenzenden auf der Flugbahn werden angegriffen (markiert). Eigenbeschuss ist möglich. Tippe das Ziel erneut oder drücke Angriff.')}</div><div class="btns">${Object.keys(AIRMODES).map(k=>`<button class="btn sm ${(B.ui.airM||'strafe')===k?'on':''}" data-act="airm" data-m="${k}">${TX(AIRMODES[k][0],AIRMODES[k][1],AIRMODES[k][0])}</button>`).join('')}</div><div class="btns">${Object.keys(AIRBOMB).map(k=>`<button class="btn sm ${(B.ui.airB||'he')===k?'on':''}" data-act="airb" data-b="${k}">${TX(AIRBOMB[k][0],AIRBOMB[k][1],AIRBOMB[k][0])}</button>`).join('')}</div>${['strafe','level'].includes(B.ui.airM||'strafe')?`<div class="btns"><span class="sub">${TX('Línea de ataque (hexágonos)','Attack line (hexes)','Angriffslinie (Felder)')}</span>${[1,2,3,4,5].map(n=>`<button class="btn sm ${(B.ui.airL||3)===n?'on':''}" data-act="airl" data-n="${n}">${n}</button>`).join('')}</div>`:''}<div class="btns">${AIRARR.map((a,i)=>`<button class="btn sm ${(B.ui.airDir||0)===i?'on':''}" data-act="airdir" data-d="${i}" title="${TX('Dirección','Direction','Richtung')}">${a}</button>`).join('')}</div><div class="btns"><button class="btn sm pri" data-act="airgo" ${B.ui.airT?'':'disabled'}>${TX('Atacar','Attack','Angriff')}</button><button class="btn sm" data-act="aircl">${TX('Cancelar','Cancel','Abbrechen')}</button></div>`:''}</div>`);
};
function airAfter(lines){
  if(!B||!B.air||!B.air.length)return;
  let cost=0;
  for(const f of B.air){const a=S.aero.find(z=>z.id===f.id);if(!a)continue;cost+=airCost(a);
    if(f.gone){
      if(r2()>=6){const p=a.pil;p.w=Math.min(2,f.w+1);p.k=(p.k||0)+f.kills;S.apool=S.apool||[];S.apool.push(p);lines.push(`<b class="bad">Se pierde el ${esc(f.d.n)}</b>; ${esc(p.name)} se eyecta y sobrevive.`);}
      else lines.push(`<b class="bad">${esc(a.pil.name)} muere y se pierde el ${esc(f.d.n)}.</b>`);
      S.aero=S.aero.filter(z=>z!==a);
    }else{
      const o=a.st||{};a.st={ar:{...f.ar},si:f.si,eng:o.eng||0,fc:o.fc||0,av:o.av||0,wk:o.wk,am:o.am};
      a.m=(a.m||0)+1;const p=a.pil;p.m=(p.m||0)+1;p.k=(p.k||0)+f.kills;p.w=f.w;
      lines.push(`${esc(f.d.n)}: ${f.kills} bajas y estado ${Math.round(aeroCond(a)*100)} %.`);
    }}
  if(cost){S.cb-=cost;lines.push(`Coste de las salidas aéreas: ${fmt(cost)} C.`);}
}
