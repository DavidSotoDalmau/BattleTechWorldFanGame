/* ====== WARSHIPS (3050+): astillero, misiones navales y escolta en emboscadas ====== */
/* Valores de juego simplificados y estimados (no son cifras oficiales de TRO). Se juegan con el motor de BattleSpace:
   cada batería agrupa sus armas capitales en un «factor de fuego» mucho mayor que el de un DropShip y con más alcance. */
const WSH={
 FOX:{n:'Fox',v:'Corbeta',t:100000,c:250000000,crew:120,buy:1},
 LOL:{n:'Lola III',v:'Destructor',t:200000,c:500000000,crew:280,buy:1},
 AVA:{n:'Avalon',v:'Crucero',t:450000,c:900000000,crew:550,buy:1},
 WHW:{n:'Whirlwind',v:'Destructor Clan',t:230000,c:600000000,crew:260,buy:0},
 AEG:{n:'Aegis',v:'Crucero pesado Clan',t:500000,c:1100000000,crew:600,buy:0}
};
const wsBay=(n,arc,ff)=>({n,arc,ff,r:[8,16,24]});
Object.assign(SPACE,{
 FOX:{n:'Fox',si:200,ar:{N:110,L:90,R:90,A:50},tp:3,bays:[wsBay('Proa · 2 cañones navales NAC/10','N',100),wsBay('Babor · láser naval y cañones AC','L',60),wsBay('Estribor · láser naval y cañones AC','R',60),wsBay('Popa · láser naval','A',40)]},
 LOL:{n:'Lola III',si:280,ar:{N:140,L:110,R:110,A:70},tp:3,bays:[wsBay('Proa · 3 NPPC','N',140),wsBay('Babor · 2 NAC/20','L',90),wsBay('Estribor · 2 NAC/20','R',90),wsBay('Popa · 2 láseres navales','A',50)]},
 AVA:{n:'Avalon',si:400,ar:{N:200,L:150,R:150,A:100},tp:2,bays:[wsBay('Proa · 4 NPPC','N',180),wsBay('Babor · 3 NAC/30','L',120),wsBay('Estribor · 3 NAC/30','R',120),wsBay('Popa · 3 láseres navales','A',80)]},
 WHW:{n:'Whirlwind',si:300,ar:{N:150,L:115,R:115,A:75},tp:3,bays:[wsBay('Proa · cañones ER de capital','N',150),wsBay('Babor · láser pulsado de capital','L',90),wsBay('Estribor · láser pulsado de capital','R',90),wsBay('Popa · láser ER de capital','A',60)]},
 AEG:{n:'Aegis',si:480,ar:{N:230,L:170,R:170,A:110},tp:2,bays:[wsBay('Proa · 4 cañones ER de capital','N',200),wsBay('Babor · láseres pulsados de capital','L',140),wsBay('Estribor · láseres pulsados de capital','R',140),wsBay('Popa · láseres de capital','A',80)]},
 MRC:{n:'Mercante',si:50,ar:{N:30,L:25,R:25,A:15},tp:2,bays:[{n:'Proa · defensa ligera',arc:'N',ff:10,r:[4,8,12]},{n:'Popa · defensa ligera',arc:'A',ff:8,r:[4,8,12]}]}
});
const wsYear=()=>Math.floor(dkey()/100);
const wsAvail=()=>wsYear()>=3050;
const wsMax=k=>({ar:{...SPACE[k].ar},si:SPACE[k].si});
const wsMonthly=()=>S&&S.ws?WSH[S.ws.k].crew*1200+Math.round(WSH[S.ws.k].c*.0003):0;   // la reserva (S.wfleet) se paga en shipMonthly
const WNAMES=['Resolución','Centinela','Tormenta','Vanguardia','Halcón','Coloso','Aurora','Relámpago','Baluarte','Ariete'];
function wsMissing(){const w=S.ws,m=wsMax(w.k),d=w.d||m;let ar=0;for(const k of Object.keys(m.ar))ar+=m.ar[k]-d.ar[k];return {ar,si:m.si-d.si};}
function wsRepairCost(){if(!S.ws)return 0;const x=wsMissing(),sc=WSH[S.ws.k].c/250000000;return Math.round((x.ar*9000+x.si*45000)*sc/1000)*1000;}
function wsCond(){const w=S.ws,m=wsMax(w.k),d=w.d||m;const t=Object.values(m.ar).reduce((a,b)=>a+b,0)+m.si*2,c=Object.values(d.ar).reduce((a,b)=>a+b,0)+d.si*2;return c/t;}
function wsSum(k){const d=SPACE[k],ar=Object.values(d.ar).reduce((a,b)=>a+b,0),ff=d.bays.reduce((a,b)=>a+b.ff,0);
  return `${fmt(WSH[k].t)} t · empuje ${d.tp} · estructura ${d.si} · blindaje ${ar} · ${d.bays.length} baterías (FF total ${ff}) · tripulación ${WSH[k].crew}`;}
/* ---- astillero (pestaña Mercado) ---- */
function wsMarket(){
  if(!wsAvail())return '';
  const w=S.ws,sv=S.wsalv&&S.wsalv.sys===S.loc&&S.day-S.wsalv.day<=30?S.wsalv:null;
  let own='';
  if(w){const d=WSH[w.k],rc=wsRepairCost();
    own=`<div class="card"><div class="rowh"><div><b>${esc(d.n)} «${esc(w.name)}»</b> <span class="sub">${d.v}</span><div class="sub">Estado ${Math.round(wsCond()*100)} % · ${w.m||0} misión(es) · ${w.k0||0} nave(s) enemiga(s) destruida(s)</div></div></div>
    <div class="btns"><button class="btn sm" data-act="wsr" ${rc>0&&S.cb>=rc?'':'disabled'}>Reparar ${rc?fmt(rc)+' C':'(intacta)'}</button><button class="btn sm dan" data-act="wss">Vender ${fmt(d.c*.5*Math.max(.4,wsCond()))} C</button></div></div>`;}
  const shop=Object.entries(WSH).filter(([k,d])=>d.buy).map(([k,d])=>`<div class="card"><div class="rowh"><div><h3>${d.n} <small>${d.v}</small></h3><div class="sub">${wsSum(k)}</div></div><button class="btn sm pri" data-act="wsb" data-k="${k}" ${S.cb>=d.c?'':'disabled'}>${fmt(d.c)} C</button></div></div>`).join('');
  const salv=sv?(()=>{const d=WSH[sv.k],p=Math.round(d.c*.35/1000)*1000;return `<h3>Casco capturado</h3><div class="card"><div class="rowh"><div><h3>${d.n} <small>${d.v}</small></h3><div class="sub">Casco recuperado de un combate, dañado y listo para rehabilitar. Oferta válida 30 días.</div><div class="sub">${wsSum(sv.k)}</div></div><button class="btn sm pri" data-act="wsbs" ${!w&&S.cb>=p?'':'disabled'}>${fmt(p)} C</button></div></div>`;})():'';
  return `<h2 style="margin-top:22px">Astillero · WarShips</h2><p class="sub">Naves de guerra con motor de salto propio, disponibles desde 3050. El primero es tu buque insignia (el que combate en las misiones); los demás quedan en reserva y cuentan como naves de salto. Mantenimiento: ${fmt(wsMonthly())} C/mes. Se usan en las misiones navales (Contratos) y escoltan tu nave en las emboscadas piratas.</p>
  <h3>Tu WarShip</h3>${own||'<div class="card sub">No tienes ningún WarShip.</div>'}${salv}<h3>A la venta</h3>${shop}`;
}
/* ---- misiones navales ---- */
const WK={esc:{n:'Escolta de convoy',b:6000000,d:4},int:{n:'Interceptar flotilla',b:8000000,d:3},blk:{n:'Ruptura de bloqueo Clan',b:16000000,d:5}};
const WENEMY={
 esc:[['LEO','LEO'],['UNI','LEO'],['FOX','UNI'],['LOL','FOX']],
 int:[['LEO','LEO'],['UNI','LEO'],['FOX','LEO'],['FOX','UNI']],
 blk:[['UNI','UNI'],['WHW'],['WHW','UNI'],['AEG','WHW']]
};
function wsJobGen(){
  const L=[],ks=['esc','int','blk'];
  for(let i=0;i<3;i++){const k=ks[i],r=Math.random(),df=k==='blk'?1+(r<.5?0:r<.85?1:2):r<.3?0:r<.65?1:r<.9?2:3;
    L.push({id:newId(),k,df,rew:Math.round(WK[k].b*JM[df]*(.85+Math.random()*.3)/50000)*50000,days:WK[k].d,cl:pick(CLIENTS)});}
  S.wjobs={sys:S.loc,day:S.day,list:L};
}
function wsJobsEnsure(){if(!S.wjobs||S.wjobs.sys!==S.loc||S.day-S.wjobs.day>=14){wsJobGen();save();}return S.wjobs.list;}
function wsDesc(j){const sy=esc(SYS[S.loc].n);
  switch(j.k){
    case 'esc':return `Una caravana de ${esc(j.cl)} debe atravesar el espacio de ${sy}. Protege a los mercantes mientras salen del mapa; los asaltantes los perseguirán.`;
    case 'int':return `Una flotilla hostil acecha las rutas de ${sy}. Destrúyela: no te lo pondrán fácil.`;
    default:return `Una flotilla Clan bloquea ${sy}. Destruye sus naves o rómpela con tu WarShip.`;}
}
const wsIntel=j=>WENEMY[j.k][j.df].map(c=>wsShipName(c)).join(', ');
function wsCard(){
  if(!wsAvail())return '';
  const L=S.ws?wsJobsEnsure():[],best=L.reduce((a,j)=>Math.max(a,j.rew),0);
  return `<div class="card"><div class="rowh"><div><h3>Operaciones navales · WarShips</h3><div class="sub">${S.ws?`${L.length} oferta(s) en ${esc(SYS[S.loc].n)} · hasta ${fmt(best)} C · tu ${esc(WSH[S.ws.k].n)} al ${Math.round(wsCond()*100)} %`:'Necesitas un WarShip: cómpralo o rescata un casco en el Astillero (Mercado).'}</div></div></div>
  <div class="btns"><button class="btn pri" data-act="wsv" ${S.ws?'':'disabled'}>Ver misiones</button></div></div>`;
}
function wsJobsModal(){
  const L=wsJobsEnsure();
  modal(`<h2>Operaciones navales en ${esc(SYS[S.loc].n)}</h2><p class="sub">Cobras al cumplir. Si tu WarShip es destruido, lo pierdes. Puedes retirarte saliendo del mapa.</p>
  ${L.map(j=>`<div class="card"><div class="rowh"><div><h3>${WK[j.k].n}</h3><div class="sub">Cliente: ${esc(j.cl)} · ${j.days} días</div></div><div style="text-align:right"><span class="chip">${JDIFF[j.df]}</span><div><b>${fmt(j.rew)} C</b></div></div></div><p class="sub" style="margin:6px 0">${wsDesc(j)}</p><div class="sub">Inteligencia: ${wsIntel(j)}</div><div class="btns"><button class="btn sm pri" data-act="wsacc" data-id="${j.id}" ${wsCond()<.4?'disabled':''}>Aceptar</button></div></div>`).join('')}
  ${wsCond()<.4?'<div class="sub bad">Tu WarShip está demasiado dañado: repáralo en el Astillero.</div>':''}
  <div class="btns last"><button class="btn" data-act="wsnew">Buscar más (1 día)</button><button class="btn pri" data-act="close">Cerrar</button></div>`);
}
/* ---- batalla ---- */
function wsAlias(n){return WNAMES.concat(['Sable','Garra','Hiena','Víbora','Cuervo']).sort(()=>Math.random()-.5).slice(0,n);}
function wsShipName(c){return (SPACE[c].n||c);}
function wsStart(jid){
  const j=S.wjobs.list.find(x=>x.id===jid),w=S.ws;if(!j||!w)return;
  SB={uid:0,ships:[],turn:0,phase:'move',decl:[],log:[],ev:[],over:null,ui:{sel:null,tgt:null,asg:new Set()},v:{x:0,y:0,s:1},maxT:14,ws:{job:j}};
  const me=sbMake('p',w.k,`${WSH[w.k].n} «${w.name}»`,3,9,1,clamp(5-expLevel()-(roleLvl('nav','spc')>=3?1:0),2,5));me.f=1;
  if(w.d){me.ar={...w.d.ar};me.si=w.d.si;}SB.ships.push(me);
  const cls=WENEMY[j.k][j.df],al=wsAlias(cls.length+3),clan=j.k==='blk';
  cls.forEach((c,i)=>{const e=sbMake('e',c,`${clan?'':'Pirata '}${wsShipName(c)} «${al[i]}»`,19+rnd(3),cls.length===1?9:5+i*8,4,5);SB.ships.push(e);});
  if(j.k==='esc'){const n=2+(j.df>=2?1:0);for(let i=0;i<n;i++){const m=sbMake('p','MRC',`Mercante «${al[cls.length+i]}»`,7+i,5+i*4,0,5);m.ai=true;m.conv=true;m.runs=true;m.f=3;SB.ships.push(m);}}
  SB.ships.filter(x=>x.side==='e').forEach(e=>{const rel=relAng(e,0,me);e.f=Math.round(rel/60+6)%6;});
  SB.ui.sel=me.id;sbNewTurn();sbBuildView();
}
HOOK.on('sb:check',()=>{
  const j=SB&&SB.ws&&SB.ws.job;if(!j||SB.over||j.k!=='esc')return;
  const cv=SB.ships.filter(x=>x.conv);if(cv.some(sbAlive))return;
  SB.over=cv.some(x=>x.fled)?'win':'fail';
});
/* Escolta en emboscadas piratas: tu WarShip entra como aliado controlado por la IA. */
HOOK.on('sb:start',()=>{
  if(!S.ws||SB.ws)return;
  const w=S.ws,a=sbMake('p',w.k,`${WSH[w.k].n} «${w.name}»`,3,13,1,4);a.ai=true;a.f=1;a.esc=true;
  if(w.d){a.ar={...w.d.ar};a.si=w.d.si;}SB.ships.push(a);
});
HOOK.on('sb:pre-end',()=>{
  const a=SB&&SB.ships.find(x=>x.esc);if(!a||!S.ws)return;
  S.ws.d={ar:{...a.ar},si:Math.max(a.si,Math.round(a.siMax*.15))};
});
HOOK.on('sb:end',res=>{
  if(!SB||!SB.ws)return false;
  const j=SB.ws.job,w=S.ws,me=sbPlayer(),lines=[];
  const total=SB.ships.filter(x=>x.conv).length,deliv=SB.ships.filter(x=>x.conv&&(x.fled||x.si>0)).length;
  const dead=SB.ships.filter(x=>x.side==='e'&&x.si<=0);
  w.m=(w.m||0)+1;w.k0=(w.k0||0)+dead.length;
  let rew=0;
  if(me.si>0)w.d={ar:{...me.ar},si:me.si};
  if(res==='win'){
    rew=j.k==='esc'?Math.round(j.rew*(.4+.6*deliv/Math.max(1,total))/1000)*1000:j.rew;S.cb+=rew;S.rep=Math.min(100,S.rep+3);
    lines.push(`<b class="ok">Misión cumplida.</b> Cobras ${fmt(rew)} C.`+(j.k==='esc'?` Mercantes a salvo: ${deliv}/${total}.`:''));
    const cap=dead.find(x=>WSH[x.cls]);
    if(cap&&Math.random()<.5){S.wsalv={k:cap.cls,sys:S.loc,day:S.day};lines.push(`Recuperas el casco de un ${WSH[cap.cls].n}: queda a la venta en el Astillero durante 30 días.`);}
  }else if(res==='lose'){
    S.ws=null;S.rep=Math.max(0,S.rep-5);
    lines.push(`<b class="bad">Tu WarShip ha sido destruido.</b> La nave y buena parte de su tripulación se pierden.`);
  }else if(res==='fail'){S.rep=Math.max(0,S.rep-4);lines.push(`<b class="bad">Misión fallida:</b> los mercantes han sido destruidos.`);}
  else if(res==='surrender'){S.rep=Math.max(0,S.rep-2);lines.push('Ordenas la retirada. No cobras nada.');}
  else lines.push(res==='escape'?'Sales del mapa y abandonas la misión. No cobras nada.':'El combate termina sin un vencedor. No cobras nada.');
  if(S.ws&&wsRepairCost()>0)lines.push(`Daños del WarShip: ${fmt(wsRepairCost())} C de reparación (Astillero).`);
  SB=null;S.wjobs=null;
  addDays(res==='lose'?2:j.days);save();
  modal(`<h2>Informe naval</h2><div class="lg">${lines.map(l=>`<div>${l}</div>`).join('')}</div><div class="btns last"><button class="btn pri" data-act="close">Cerrar</button></div>`,true);
  hubView();
  return true;
});
/* ---- acciones y enganches ---- */
Object.assign(ACT,{
  wsb(d){const m=WSH[d.k];if(!m||!m.buy||S.ws||S.cb<m.c||!wsAvail())return toast('No puedes comprarlo: ya tienes un WarShip o faltan fondos.');
    S.cb-=m.c;S.ws={k:d.k,name:wsAlias(1)[0],d:null,m:0,k0:0};jlog(`Compras un WarShip clase ${m.n} («${S.ws.name}») por ${fmt(m.c)} C.`);save();hubView();},
  wsbs(){const sv=S.wsalv;if(!sv||S.ws)return;const m=WSH[sv.k],p=Math.round(m.c*.35/1000)*1000;if(S.cb<p)return toast('Fondos insuficientes.');
    S.cb-=p;S.ws={k:sv.k,name:wsAlias(1)[0],d:{ar:Object.fromEntries(Object.entries(SPACE[sv.k].ar).map(([a,v])=>[a,Math.round(v*.3)])),si:Math.round(SPACE[sv.k].si*.5)},m:0,k0:0};S.wsalv=null;
    jlog(`Rehabilitas un casco capturado: WarShip clase ${m.n} («${S.ws.name}»).`);save();hubView();},
  wsr(){const c=wsRepairCost();if(!S.ws||c<=0||S.cb<c)return;const days=Math.max(1,Math.ceil((1-wsCond())*12));S.cb-=c;S.ws.d=null;addDays(days);jlog(`Reparas tu WarShip (${fmt(c)} C, ${days} días).`);save();hubView();},
  wss(){if(!S.ws)return;const m=WSH[S.ws.k],p=Math.round(m.c*.5*Math.max(.4,wsCond()));S.cb+=p;jlog(`Vendes tu WarShip «${S.ws.name}» por ${fmt(p)} C.`);S.ws=null;save();hubView();},
  wsv(){if(S.ws)wsJobsModal();},
  wsnew(){closeModal();addDays(1);S.wjobs=null;wsJobsEnsure();hubView();wsJobsModal();},
  wsacc(d){if(!S.ws||wsCond()<.4)return;const j=(S.wjobs.list||[]).find(x=>x.id==d.id);if(!j)return;closeModal();wsStart(j.id);}
});
HOOK.on('view:market',h=>h+wsMarket());
HOOK.on('view:contracts',h=>h.replace('<h2>Contratos</h2>','<h2>Contratos</h2>'+wsCard()));
