/* ================= Flota: compra en bloque de DropShips, JumpShips y WarShips =================
   Los WarShips cuentan como naves de salto (collares y bahías de cazas). El primero es el buque insignia (S.ws);
   los siguientes quedan en reserva (S.wfleet) y se mantienen con el resto de la flota. */
const flQ=()=>[1,2,3,5,10].includes(S.fq)?S.fq:1;
const flWs=()=>typeof wsAvail==='function'&&wsAvail();
const flWK=()=>Object.entries(WSH).filter(([k,d])=>d.buy);
function flWOwn(){return [...(S.ws?[{k:S.ws.k,flag:1}]:[]),...(S.wfleet||[]).map((k,i)=>({k,i}))];}
function shipyardModal(){
  const q=flQ(),cur=DROPS[S.ds],cap=fleetCap(),free=Math.max(0,cap-fleetKeys().length);
  const qsel=`<label class="l">${TX('Cantidad por compra','Amount per purchase','Menge pro Kauf')} <select data-act="flq" data-chg="1">${[1,2,3,5,10].map(v=>`<option value="${v}"${v===q?' selected':''}>×${v}</option>`).join('')}</select></label>`;
  const row=(n,sub,btn)=>`<div class="card rowh"><div><b>${n}</b> <span class="sub">${sub}</span></div>${btn}</div>`;
  modal(`<h3>${TX('Astillero','Shipyard','Werft')}</h3><div class="sub">${TX('Precios estimados (no oficiales). Cada botón compra la cantidad elegida (se detiene si faltan fondos o collares).','Estimated prices (unofficial). Each button buys the chosen amount (stops when funds or collars run out).','Geschätzte Preise. Jeder Knopf kauft die gewählte Menge.')}</div>${qsel}
  <h3 style="margin-top:12px">DropShips</h3><div class="sub">${TX('Principal','Main','Haupt')}: <b>${cur.n}</b> · ${fleetKeys().length}/${cap} ${TX('collares','collars','Kragen')} · ${fleetBays()} ${TX('bahías','bays','Buchten')}</div>
  ${Object.entries(DROPS).map(([k,d])=>row(d.n,`${d.t} t · ${d.bays} mechs · ${d.cargo} t · ${d.g}/${d.gm} g · ${TX('valor','value','Wert')} ${fmt(d.c)} C`,`<div style="display:flex;gap:6px">${k===S.ds?'<span class="chip">'+TX('Actual','Current','Aktuell')+'</span>':`<button class="btn sm" data-act="buyds" data-k="${k}">${TX('Principal','Main','Haupt')} ${fmt(dsUpPrice(k))} C</button>`}<button class="btn sm pri" data-act="buyxds" data-k="${k}" ${!free||d.c>S.cb?'disabled':''}>${TX('Auxiliar','Auxiliary','Hilfs')} ×${Math.min(q,Math.max(1,free))} · ${fmt(d.c*Math.min(q,Math.max(1,free)))} C</button></div>`)).join('')}
  ${(S.fleet||[]).map((k,i)=>row(DROPS[k].n,TX('auxiliar','auxiliary','Hilfs')+' · '+DROPS[k].bays+' mechs',`<button class="btn sm" data-act="sellxds" data-i="${i}">${TX('Vender','Sell','Verkaufen')} ${fmt(Math.round(DROPS[k].c*.5))} C</button>`)).join('')}
  <h3>JumpShips</h3><div class="sub">${jumpKeys().length} ${TX('naves de salto','jump-capable ships','Sprungschiffe')} · ${jumpCol()} ${TX('collares','collars','Kragen')} · ${TX('los WarShips cuentan como naves de salto','WarShips count as jump ships','Kriegsschiffe zählen als Sprungschiffe')}</div>
  ${jumpBase().map((k,i)=>row(JUMPS[k].n,`${i?TX('adicional','additional','zusätzlich'):TX('principal','main','Haupt')} · ${JUMPS[k].col} ${TX('collares','collars','Kragen')} · ${JUMPS[k].ftr} ${TX('cazas','fighters','Jäger')}`,`<button class="btn sm" data-act="selljs" data-i="${i}">${TX('Vender','Sell','Verkaufen')} ${fmt(Math.round(JUMPS[k].c*.5))} C</button>`)).join('')}
  ${Object.entries(JUMPS).filter(([k,j])=>!j.war).map(([k,j])=>row(j.n,`${fmt(j.t)} t · ${j.col} ${TX('collares','collars','Kragen')} · ${j.ftr} ${TX('cazas','fighters','Jäger')} · ${TX('valor','value','Wert')} ${fmt(j.c)} C`,`<button class="btn sm pri" data-act="buyjs" data-k="${k}" ${j.c>S.cb?'disabled':''}>${TX('Comprar','Buy','Kaufen')} ×${q} · ${fmt(j.c*q)} C</button>`)).join('')}
  <h3>WarShips</h3>${flWs()?`<div class="sub">${TX('Naves de guerra con motor de salto propio. La primera es tu buque insignia (combate en las misiones navales); las demás quedan en reserva. Todas aportan collares y cazas.','Warships with their own jump drive. The first is your flagship (fights in naval missions); the rest stay in reserve. All add collars and fighters.','Kriegsschiffe mit eigenem Sprungantrieb. Das erste ist dein Flaggschiff; die übrigen bleiben in Reserve.')}</div>
  ${flWOwn().map(o=>{const d=WSH[o.k],j=JUMPS['W_'+o.k]||{col:0,ftr:0};return row(d.n+(o.flag?' «'+esc(S.ws.name)+'»':''),`${o.flag?TX('buque insignia','flagship','Flaggschiff'):TX('reserva','reserve','Reserve')} · ${j.col} ${TX('collares','collars','Kragen')} · ${j.ftr} ${TX('cazas','fighters','Jäger')}`,o.flag?'':`<button class="btn sm" data-act="wsxsell" data-i="${o.i}">${TX('Vender','Sell','Verkaufen')} ${fmt(Math.round(d.c*.5))} C</button>`);}).join('')}
  ${flWK().map(([k,d])=>{const j=JUMPS['W_'+k];return row(d.n+' <small>'+d.v+'</small>',`${fmt(d.t)} t · ${j.col} ${TX('collares','collars','Kragen')} · ${j.ftr} ${TX('cazas','fighters','Jäger')} · ${TX('valor','value','Wert')} ${fmt(d.c)} C`,`<button class="btn sm pri" data-act="wsb" data-k="${k}" ${d.c>S.cb?'disabled':''}>${TX('Comprar','Buy','Kaufen')} ×${q} · ${fmt(d.c*q)} C</button>`);}).join('')}`:`<div class="sub">${TX('Disponibles desde 3050.','Available from 3050.','Ab 3050 verfügbar.')}</div>`}
  <div class="btns last"><button class="btn" data-act="close">${TX('Cerrar','Close','Schließen')}</button></div>`);
}
const flDone=(k,n,what)=>{save();topBar();toast(k?TX('Compras: '+k+' '+what+'.','Bought: '+k+' '+what+'.','Gekauft: '+k+' '+what+'.'):TX('No se puede comprar (fondos o collares).','Cannot buy (funds or collars).','Kauf nicht möglich.'));shipyardModal();};
Object.assign(ACT,{
  flq(d,el){S.fq=+el.value;shipyardModal();},
  buyxds(d){const n=DROPS[d.k];if(!n)return;let k=0;for(let i=0;i<flQ();i++){if(fleetKeys().length>=fleetCap()||n.c>S.cb)break;S.cb-=n.c;S.fleet=S.fleet||[];S.fleet.push(d.k);k++;}
    if(k)jlog(`Compras ${k} DropShip(s) ${n.n} auxiliar(es). Capacidad de la flota: ${fleetBays()} mechs.`);flDone(k,flQ(),'DropShip(s)');},
  buyjs(d){const n=JUMPS[d.k];if(!n||n.war)return;let k=0;
    for(let i=0;i<flQ();i++){if(n.c>S.cb)break;if(!jumpKeys().length&&fleetKeys().length>n.col&&!k){toast('Ese JumpShip solo tiene '+n.col+' collar'+(n.col>1?'es':'')+' y tu flota tiene '+fleetKeys().length+' DropShips. Compra uno mayor o vende alguna nave auxiliar.');return;}
      S.cb-=n.c;if(S.js)(S.jfleet=S.jfleet||[]).push(d.k);else S.js=d.k;k++;}
    if(k)jlog(`Adquieres ${k} JumpShip(s) ${n.n}. Collares: ${jumpCol()}.`);flDone(k,flQ(),'JumpShip(s)');},
  selljs(d){const L=jumpBase(),i=+d.i,k=L[i];if(!k)return;if(jumpCol()-JUMPS[k].col<fleetKeys().length&&jumpKeys().length>1)return toast('Sin ese JumpShip no hay collares para todos tus DropShips ('+fleetKeys().length+'). Vende antes alguna nave auxiliar.');
    const v=Math.round(JUMPS[k].c*.5);L.splice(i,1);S.js=L[0]||null;S.jfleet=L.slice(1);S.cb+=v;jlog(`Vendes un JumpShip ${JUMPS[k].n} por ${fmt(v)} C.`);save();shipyardModal();topBar();},
  wsb(d){const m=WSH[d.k];if(!m||!m.buy||!wsAvail())return toast(TX('No disponible todavía.','Not available yet.','Noch nicht verfügbar.'));let k=0;
    for(let i=0;i<flQ();i++){if(m.c>S.cb)break;S.cb-=m.c;if(!S.ws)S.ws={k:d.k,name:wsAlias(1)[0],d:null,m:0,k0:0};else(S.wfleet=S.wfleet||[]).push(d.k);k++;}
    if(k)jlog(`Compras ${k} WarShip(s) clase ${m.n}. Naves de salto: ${jumpKeys().length} · collares: ${jumpCol()}.`);
    if(document.getElementById('mroot')&&/Astillero|Shipyard|Werft/.test((document.getElementById('mroot').querySelector('h3')||{}).textContent||''))flDone(k,flQ(),'WarShip(s)');else{save();topBar();hubView();toast(k?'WarShip(s): '+k:'Fondos insuficientes.');}},
  wsxsell(d){const L=S.wfleet||[],k=L[+d.i];if(!k)return;if(jumpCol()-JUMPS['W_'+k].col<fleetKeys().length)return toast('Sin ese WarShip no hay collares para todos tus DropShips. Vende antes alguna nave auxiliar.');const v=Math.round(WSH[k].c*.5);L.splice(+d.i,1);S.cb+=v;jlog(`Vendes un WarShip ${WSH[k].n} de reserva por ${fmt(v)} C.`);save();shipyardModal();topBar();}
});
