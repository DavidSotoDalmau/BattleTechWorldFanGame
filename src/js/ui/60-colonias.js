/* ================= Colonias: gestión integral de los mundos conquistados =================
   S.col[sys]={tax,loy,popf,ow,bases:[{n,biome,t:{hk:terreno},bld:{hk:{t:id}}}],garr:{i:[idLanza]},prod,m,imm,fail,last}
   - nº de bases según la población · editor hexagonal con el terreno real de cada base
   - impuestos / lealtad / población · construcciones civiles · producción · guarniciones
   - ataques periódicos: se defienden en una batalla con la base diseñada (muros, torretas, edificios) */
const COLB={
  muroL:{g:'def',n:'Muro ligero',c:5000,bd:'bl',wall:1},muroM:{g:'def',n:'Muro medio',c:10000,bd:'bm',wall:1},muroH:{g:'def',n:'Muro pesado',c:20000,bd:'bh',wall:1},muroX:{g:'def',n:'Muro reforzado',c:35000,bd:'bx',wall:1},
  tMG:{g:'def',n:'Torreta de ametralladoras',c:30000,u:'TMG'},tAC5:{g:'def',n:'Torreta AC/5',c:60000,u:'TAC5'},tSRM:{g:'def',n:'Torreta de SRM',c:70000,u:'TSRM'},tLRM:{g:'def',n:'Torreta de LRM',c:110000,u:'TLRM'},tLL:{g:'def',n:'Torreta de láser grande',c:120000,u:'TLL'},tPPC:{g:'def',n:'Torreta de PPC',c:200000,u:'TPPC'},
  dep:{g:'def',n:'Depósito de munición',c:40000,u:'DEP'},gen:{g:'def',n:'Generador de fusión',c:80000,u:'GEN'},rad:{g:'def',n:'Torre de comunicaciones',c:50000,u:'COM'},mando:{g:'def',n:'Torre de mando',c:100000,u:'TWR'},
  viv:{g:'civ',n:'Viviendas',c:40000,bd:'bl',pop:.04,tax:.07,d:'+población y +7 % de base imponible'},
  tienda:{g:'civ',n:'Comercio',c:80000,bd:'bm',inc:6000,d:'+6.000 C al mes'},
  ocio:{g:'civ',n:'Ocio',c:90000,bd:'bm',loy:1.4,up:1500,d:'+1,4 de lealtad al mes (rinde menos a partir del tercero)'},
  taller:{g:'civ',n:'Taller',c:120000,bd:'bm',tal:1,d:'+20 % de producción (máx. 3)'},
  fab:{g:'civ',n:'Fábrica',c:400000,bd:'bh',fab:1,d:'300.000 C de producción al mes'},
  puerto:{g:'civ',n:'Puerto espacial',c:600000,bd:'bh',inc:9000,d:'+9.000 C al mes'},
  cuartel:{g:'civ',n:'Cuartel',c:150000,bd:'bm',loy:.6,d:'+0,6 de lealtad y aloja una guarnición'}
};
const COLG={def:['muroL','muroM','muroH','muroX','tMG','tAC5','tSRM','tLRM','tLL','tPPC','dep','gen','rad','mando'],civ:['viv','tienda','ocio','taller','fab','puerto','cuartel']};
const COLT={c:['Llano',1,'#a9b97a'],lw:['Bosque ligero',1.25,'#7fa75e'],hw:['Bosque denso',1.5,'#4d7d46'],ro:['Terreno abrupto',1.3,'#9b9078'],hl:['Colina',1.5,'#b4a56e'],rd:['Camino',.9,'#8b857b'],sw:['Pantano',2,'#5d7a58'],dp:['Nieve/arena profunda',1.6,'#d7dde0'],wa:['Agua',0,'#4b87b3'],mt:['Montaña',0,'#847b72'],ic:['Hielo',0,'#a9d4e8'],ru:['Escombros',1.1,'#7b7468']};
const COLMAXU=10;   // máximo de estructuras con unidad propia (torretas, depósitos…) por base
const colCost=(id,t)=>Math.round(COLB[id].c*(COLT[t]?COLT[t][1]:1)/500)*500;
const colList=()=>S&&S.pol&&S.pol.realm?S.pol.realm.planets.filter(k=>SYS[k]):[];
const colNBases=id=>clamp(1+Math.floor(Math.log10(Math.max(1,POP(id))/30000)*1.4),1,6);
const BASENAMES=['Principal','Norte','Sur','Este','Oeste','Orbital'];
function colNewBase(id,i){
  const M=genMap(15,17,bioFor(id)),t={};
  for(const k in M.t){const v=M.t[k];if(v!=='c'&&COLT[v])t[k]=v;else if(v!=='c')t[k]='c';}
  return {n:(i?BASENAMES[i%6]:BASENAMES[0])+' · '+SYS[id].n,biome:M.biome,t,bld:{}};
}
function colGet(id){
  S.col=S.col||{};let c=S.col[id];
  if(!c){c=S.col[id]={tax:15,loy:65,popf:1,ow:'IS',bases:[],garr:{},prod:null,m:Math.floor(S.day/30),imm:0,fail:0,last:null};for(let i=0;i<colNBases(id);i++)c.bases.push(colNewBase(id,i));}
  return c;
}
const colPop=id=>Math.round(POP(id)*colGet(id).popf);
function colAll(c){const L=[];c.bases.forEach(b=>{for(const k in b.bld)L.push(b.bld[k].t);});return L;}
function colFx(id){
  const c=colGet(id),L=colAll(c),n=t=>L.filter(x=>x===t).length;
  const ocio=n('ocio'),fx={viv:n('viv'),fab:n('fab'),tal:Math.min(3,n('taller')),inc:n('tienda')*6000+n('puerto')*9000};
  fx.up=Math.round(L.reduce((a,t)=>a+COLB[t].c*.006+(COLB[t].up||0),0));
  const gar=Object.values(c.garr).reduce((a,v)=>a+v.length,0);
  fx.gar=gar;
  fx.loyB=Math.min(3,ocio)*1.4+Math.max(0,ocio-3)*.4+n('cuartel')*.6+Math.min(3,gar)*.8;
  fx.comfort=(18-c.tax)*.18;fx.drift=(60-c.loy)*.03;
  fx.loyD=fx.comfort+fx.drift+fx.loyB;
  const loyMul=c.loy<15?.25:clamp(.35+c.loy/100*.8,.2,1.15);
  fx.loyMul=loyMul;fx.gross=Math.round((polTaxBase(id)*(c.tax/15)*(1+fx.viv*.07)*loyMul+fx.inc*(c.loy<15?.4:1))/100)*100;
  fx.net=fx.gross-fx.up;fx.cap=fx.fab?fx.fab*300000*(1+.2*fx.tal):0;
  return fx;
}
polTaxInc=function(k){if(!(S&&S.pol&&S.pol.realm&&S.pol.realm.planets.includes(k)))return polTaxBase(k);return colFx(k).net;};
/* ---- mapa de batalla de una base ---- */
function colMapOf(id,i){
  const b=colGet(id).bases[i],M={W:15,H:17,t:{},bd:{},biome:b.biome};
  for(let x=0;x<15;x++)for(let y=0;y<17;y++){const {q,r}=fromOff(x,y);M.t[hk(q,r)]='c';}
  for(const k in b.t)if(M.t[k]!==undefined)M.t[k]=b.t[k];
  for(const k in b.bld){const e=b.bld[k],d=COLB[e.t];if(d.bd&&BLD[d.bd]){M.t[k]=d.bd;M.bd[k]={cf:BLD[d.bd].cf,max:BLD[d.bd].cf,civ:e.t,...(d.wall?{wall:1}:{})};}}
  return M;
}
/* ---- al perder un mundo, sus guarniciones quedan libres o destruidas ---- */
function colAbandon(id){
  const c=S.col&&S.col[id];if(!c)return '';
  const ids=new Set(Object.values(c.garr).flat()),ms=[];
  lcGet().filter(l=>ids.has(l.id)).forEach(l=>lcMechs(l).forEach(m=>ms.push(m)));
  S.mechs.filter(m=>m.gar===id&&!ms.includes(m)).forEach(m=>ms.push(m));
  let free=0,lost=0,dead=0;
  for(const m of ms){
    if(m.gar!==id&&m.sys!==id)continue;
    const pc=typeof pcMech==='function'?pcMech():null;
    if(m!==pc&&Math.random()<.4){lost++;const w=S.warriors.find(x=>x.id===m.pilot);
      if(w&&!w.pc){if(Math.random()<.3){S.warriors=S.warriors.filter(x=>x!==w);dead++;}else w.w=Math.min(5,(w.w||0)+1);}
      S.mechs=S.mechs.filter(x=>x!==m);}
    else{delete m.gar;m.sys=S.loc;free++;}
  }
  try{oSync();}catch(e){}
  return ms.length?TX(` La guarnición ${free?'logra replegarse ('+free+' mech(s) vuelven a estar disponibles)':''}${free&&lost?' y':''}${lost?' pierde '+lost+' mech(s)'+(dead?' y '+dead+' piloto(s) muertos':''):''}.`,` The garrison ${free?'falls back ('+free+' mech(s) available again)':''}${free&&lost?' and':''}${lost?' loses '+lost+' mech(s)'+(dead?' and '+dead+' pilot(s) killed':''):''}.`,` Die Garnison: ${free} gerettet, ${lost} verloren.`):'';
}
/* ---- ataques ---- */
function colAttack(id){
  const c=colGet(id);if(c.atk||c.imm>S.day||!c.bases.length)return;
  const i=rnd(c.bases.length),ow=c.ow&&FAC[c.ow]?c.ow:'IS',cln=typeof isClan==='function'&&isClan(ow);
  c.atk={i,due:S.day+25,df:Math.min(3,1+rnd(3)),ef:ow,cln};
  jlog(`¡${polName?polName(ow):ow} ataca ${SYS[id].n} (${c.bases[i].n})! Tienes 25 días para acudir a defenderla.`);
}
function colDefStrength(id,i){
  const c=colGet(id),b=c.bases[i];let s=0;
  for(const k in b.bld){const d=COLB[b.bld[k].t];if(d.u&&VEHS[d.u]&&VEHS[d.u].wp.length)s+=kRating(VEHS[d.u],'veh');}
  for(const ln of c.garr[i]||[]){const l=lcGet().find(x=>x.id===ln);if(l)s+=lcMechs(l).filter(m=>m.pilot).reduce((a,m)=>a+rating(m.key),0);}
  return s;
}
function colResolve(id,win,auto){
  const c=colGet(id),a=c.atk;if(!a)return;const b=c.bases[a.i],keys=Object.keys(b.bld);
  const dmg=(f)=>{const ks=keys.filter(k=>b.bld[k]).sort(()=>Math.random()-.5).slice(0,Math.round(keys.length*f));ks.forEach(k=>{delete b.bld[k];});return ks.length;};
  let txt;
  if(win){const n=dmg(auto?.12:0);c.fail=0;c.loy=Math.min(100,c.loy+6);c.imm=S.day+60;txt=`Defiendes ${SYS[id].n}${auto?' (resuelto por la guarnición)':''}${n?': se pierden '+n+' estructuras':''}.`;S.rep=Math.min(100,S.rep+2);}
  else{const n=dmg(.35);c.fail++;c.loy=Math.max(0,c.loy-20);c.imm=S.day+30;txt=`${SYS[id].n} cae ante el ataque: se pierden ${n} estructuras y la lealtad se desploma.`;
    if(c.fail>=2){txt+=` Sin defensa suficiente, el planeta se pierde definitivamente.`+colAbandon(id);const R=S.pol.realm;R.planets=R.planets.filter(k=>k!==id);if(S.conq)delete S.conq[id];delete S.col[id];}}
  c.atk=null;c.last={day:S.day,win,txt};if(S.col[id])S.col[id].last=c.last;jlog(txt);
}
function colAutoResolve(id){
  const c=colGet(id),a=c.atk;if(!a)return;
  const ms=S.mechs.filter(m=>m.pilot),avg=ms.length?ms.reduce((x,m)=>x+rating(m.key),0)/ms.length:100,att=avg*6*DIFF[a.df].f,def=colDefStrength(id,a.i);
  colResolve(id,Math.random()<clamp(def/(def+att),.08,.9),true);
}
/* ---- producción ---- */
function colItems(){
  const L=[];
  Object.keys(MECHS).filter(k=>!MECHS[k].clan&&!MECHS[k].custom&&mechAvail(k)).sort((a,b)=>MECHS[a].c-MECHS[b].c).forEach(k=>L.push({t:'m',k,n:MECHS[k].n,c:MECHS[k].c}));
  Object.entries(VEHS).filter(([k,d])=>!d.fix&&d.c>0).forEach(([k,d])=>L.push({t:'s',k,n:d.n,c:d.c,kind:'veh'}));
  Object.entries(INFS).filter(([k,d])=>!d.clan&&d.c>0).forEach(([k,d])=>L.push({t:'s',k,n:d.n,c:d.c,kind:'inf'}));
  const yr=typeof aeroYear==='function'?aeroYear():9999;Object.entries(AFT).filter(([k,d])=>d.y<=yr).forEach(([k,d])=>L.push({t:'a',k,n:d.n,c:d.c}));
  return L;
}
function colDeliver(id,p){
  if(p.t==='m'){const m=mkMech(p.k,false);m.sys=id;S.mechs.push(m);return true;}
  if(p.t==='s'){if((S.sup||[]).length>=supCap())return false;S.sup.push({id:newId(),key:p.k,kind:p.kind,sys:id,st:null,m:0});return true;}
  if((S.aero||[]).length>=aeroCap())return false;S.apool=S.apool||[];S.aero.push({id:newId(),key:p.k,pil:S.apool.length?S.apool.shift():aeroPilotNew(),st:null,m:0});return true;
}
/* ---- paso mensual ---- */
function colTick(){
  if(!S||!S.col)return;const m=Math.floor(S.day/30);
  for(const id of colList()){const c=colGet(id);
    while(c.m<m){c.m++;const fx=colFx(id);
      c.loy=clamp(c.loy+fx.loyD,0,100);c.popf=clamp(c.popf*(1+(c.loy-45)/100*.004+fx.viv*.0015),.6,3);
      if(c.loy<15&&c.m%3===0)jlog(`Disturbios en ${SYS[id].n}: la lealtad es muy baja y los ingresos se desploman.`);
      if(c.prod){const p=c.prod;if(fx.fab){p.left-=fx.cap;if(p.left<=0){if(colDeliver(id,p)){jlog(`Producción terminada en ${SYS[id].n}: ${p.n}.`);c.prod=null;}else{p.left=0;if(!p.warned){jlog(`${p.n} está terminado en ${SYS[id].n} pero no hay hangar libre.`);p.warned=1;}}}}}
      if(!c.atk&&c.imm<S.day&&Math.random()<.14)colAttack(id);}
    if(c.atk&&S.day>c.atk.due)colAutoResolve(id);}
}
HOOK.on('days',()=>colTick());
/* ---- defensa jugable ---- */
function colDefend(id){
  const c=colGet(id),a=c.atk;if(!a)return;
  if(S.loc!==id){const P=typeof planTrip==='function'?planTrip(S.loc,id):null;if(!P)return toast(TX('No hay ruta de salto hasta la colonia.','No jump route to the colony.','Keine Sprungroute zur Kolonie.'));
    if(P.cost>S.cb)return toast(TX('Fondos insuficientes para el viaje ('+fmt(P.cost)+' C).','Not enough funds for the trip ('+fmt(P.cost)+' C).','Nicht genug Geld für die Reise.'));
    S.cb-=P.cost;S.loc=id;S.mechs.filter(m=>!m.gar).forEach(m=>{m.sys=id;});addDays(Math.min(P.days,Math.max(0,a.due-S.day)));}
  if(!S.colUI)S.colUI={};
  const ct={id:newId(),sys:id,emp:S.pol.realm.n,df:a.df,types:['def'],done:0,salv:40,foe:a.cln?'clan':'is',cl:a.cln?a.ef:null,ef:a.ef,ctx:TX('Defensa de '+SYS[id].n,'Defence of '+SYS[id].n,'Verteidigung von '+SYS[id].n),trans:0,tcost:0,est:0,due:S.day+60,cdf:{sys:id,i:a.i},fx:1,tv2:1};
  S.contracts.push(ct);S.active=ct.id;save();closeModal();ACT.deploy({},{});
}
{const _sb=startBattle;startBattle=function(ids,quick){
  const c=S.contracts.find(x=>x.id===S.active);if(!c||!c.cdf)return _sb.apply(this,arguments);
  const {sys,i}=c.cdf,_gm=genMap;genMap=()=>colMapOf(sys,i);
  try{_sb.apply(this,arguments);}finally{genMap=_gm;}
  colBattleSetup(c);
};}
function colBattleSetup(c){
  const {sys,i}=c.cdf,b=colGet(sys).bases[i],M=B.map;let uid=B.uid;
  B.mission.col={sys,i};
  for(const k in b.bld){const e=b.bld[k],d=COLB[e.t];if(!d.u)continue;const [q,r]=k.split(',').map(Number);
    const u=mkVeh(++uid,'p',d.u,{name:'Guarnición',g:4,p:5,w:0});u.q=q;u.r=r;u.f=0;u.tmp=true;u.colk=k;B.units.push(u);}
  B.uid=uid;
  /* el enemigo entra por el norte */
  const taken=new Set(B.units.filter(u=>u.side==='p').map(u=>u.q+','+u.r));let n=0;
  for(const u of B.units.filter(x=>x.side==='e')){let h,t=0;do{const x=1+rnd(M.W-2),y=rnd(2);h=fromOff(x,y);t++;}while((taken.has(h.q+','+h.r)||BLD[M.t[hk(h.q,h.r)]]||M.t[hk(h.q,h.r)]==='wa'||M.t[hk(h.q,h.r)]==='mt')&&t<60);taken.add(h.q+','+h.r);u.q=h.q;u.r=h.r;u.f=3;n++;}
  blog(`<b>Defensa de ${esc(b.n)}</b>: tus estructuras (muros, torretas, edificios) forman parte del campo de batalla. Si caen, se pierden.`);
}
HOOK.on('battle:result',res=>{
  if(!B||!B.mission||!B.mission.col)return;
  const {sys,i}=B.mission.col,col=S.col&&S.col[sys];if(!col||!col.atk)return;const b=col.bases[i];
  for(const u of B.units.filter(x=>x.colk&&x.dead))delete b.bld[u.colk];
  for(const k in b.bld){const bd=B.map.bd[k];if(bd&&bd.cf<=0)delete b.bld[k];}
  colResolve(sys,res==='win',false);
});
/* ---- base estándar: trazado automático sobre el terreno libre ---- */
const COLSTD=['cuartel','viv','viv','tienda','ocio','taller','fab','tAC5','tSRM','tLRM','tMG','dep','gen','rad','mando'];
function colStd(id,i,budget){
  const c=colGet(id),b=c.bases[i],hd=(a,z)=>(Math.abs(a.q-z.q)+Math.abs(a.r-z.r)+Math.abs(a.q+a.r-z.q-z.r))/2,mid=fromOff(7,8),cells=[];
  for(let x=0;x<15;x++)for(let y=0;y<17;y++){const h=fromOff(x,y),k=hk(h.q,h.r),t=b.t[k]||'c';if(COLT[t]&&COLT[t][1]&&!b.bld[k])cells.push({k,h,t,d:hd(h,mid)});}
  cells.sort((a,z)=>a.d-z.d);let spent=0,n=0;const left=()=>(budget===undefined?S.cb:Math.min(S.cb,budget-spent));
  const put=(cl,tp)=>{if(!cl||b.bld[cl.k])return false;const d=COLB[tp],cost=colCost(tp,cl.t);if(cost>left())return false;
    if(d.u&&Object.values(b.bld).filter(e=>COLB[e.t].u).length>=COLMAXU)return false;S.cb-=cost;spent+=cost;b.bld[cl.k]={t:tp};n++;return true;};
  const have=t=>Object.values(b.bld).filter(e=>e.t===t).length;
  /* núcleo civil y de apoyo en el centro; las torretas en un anillo a distancia 3; muros alternos a distancia 5 */
  const core=COLSTD.filter(t=>!COLB[t].u||t==='dep'||t==='gen'||t==='rad'||t==='mando'),tur=COLSTD.filter(t=>COLB[t].u&&!core.includes(t));
  const want={};COLSTD.forEach(t=>want[t]=(want[t]||0)+1);
  const inner=cells.filter(x=>x.d<=2);
  core.forEach(t=>{if(have(t)>=want[t])return;const cl=inner.find(x=>!b.bld[x.k])||cells.find(x=>x.d<=4&&!b.bld[x.k]);put(cl,t);});
  const ring3=cells.filter(x=>x.d===3&&!b.bld[x.k]);
  tur.forEach((t,j)=>{if(have(t)>=want[t])return;put(ring3[Math.floor(j*ring3.length/Math.max(1,tur.length))]||ring3.find(x=>!b.bld[x.k]),t);});
  if(!have('muroM'))cells.filter(x=>x.d===5&&!b.bld[x.k]).forEach((x,j)=>{if(j%2===0)put(x,'muroM');});
  save();return {n,spent};
}
function colStdMsg(r,k){const t=TX('Base estándar','Standard base','Standardbasis');toast(r.n?t+': '+r.n+' '+TX('estructuras','structures','Strukturen')+' · '+fmt(r.spent)+' C':TX('No hay fondos o espacio libre.','No funds or free space.','Keine Mittel oder Platz.'));}
/* ---- guarnición automática: reparte las lanzas libres entre las bases, las más débiles primero ---- */
function colAutoGarr(ids){
  const lances=lcGet(),taken=new Set();
  colList().forEach(k=>{const c=colGet(k);Object.values(c.garr).forEach(a=>a.forEach(x=>taken.add(x)));});
  const pcl=typeof pcMech==='function'?pcMech():null,free=lances.filter(l=>!taken.has(l.id)&&lcMechs(l).length&&!lcMechs(l).includes(typeof pcMech==='function'?pcMech():null)).sort((a,b)=>lcMechs(b).length-lcMechs(a).length);
  const slots=[];(ids||colList()).forEach(k=>colGet(k).bases.forEach((b,i)=>slots.push({k,i})));
  let n=0;
  while(free.length&&slots.length){
    slots.sort((a,z)=>(colGet(a.k).garr[a.i]||[]).length-(colGet(z.k).garr[z.i]||[]).length||colDefStrength(a.k,a.i)-colDefStrength(z.k,z.i));
    const sl=slots[0],c=colGet(sl.k);if((c.garr[sl.i]||[]).length>=2)break;
    const l=free.shift();c.garr[sl.i]=(c.garr[sl.i]||[]).concat([l.id]);lcMechs(l).forEach(m=>{m.sys=sl.k;m.gar=sl.k;});n++;
  }
  if(n)jlog(TX('Guarniciones asignadas automáticamente: '+n+' lanza(s).','Garrisons assigned automatically: '+n+' lance(s).','Garnisonen automatisch zugewiesen: '+n+' Lanze(n).'));
  save();toast(n?TX('Guarniciones asignadas: '+n+' lanza(s).','Garrisons assigned: '+n+' lance(s).','Garnisonen: '+n):TX('No hay lanzas libres para asignar.','No free lances to assign.','Keine freien Lanzen.'));return n;
}
/* ---- interfaz ---- */
const colOpen=id=>{const o=(S.colUI=S.colUI||{}).open=S.colUI.open||{};return o[id]!==undefined?o[id]:colList().length<=1;};
function colCard(){
  const L=colList();if(!L.length)return '';
  return `<div class="card"><div class="rowh"><h3>${TX('Colonias','Colonies','Kolonien')}</h3><span class="sub">${L.length} ${TX('mundo(s)','world(s)','Welt(en)')} · ${fmt(L.reduce((a,k)=>a+colFx(k).net,0))} C/${TX('mes','mo','Mon')}</span></div>
  <div class="btns" style="margin:2px 0 6px"><button class="btn sm" data-act="colfoldall" data-v="0">${TX('Colapsar todas','Collapse all','Alle einklappen')}</button><button class="btn sm" data-act="colfoldall" data-v="1">${TX('Expandir todas','Expand all','Alle ausklappen')}</button><button class="btn sm pri" data-act="colstdworld">${TX('Base estándar en todas','Standard base everywhere','Standardbasis überall')}</button><button class="btn sm pri" data-act="colgarworld">${TX('Guarniciones automáticas','Auto garrisons','Auto-Garnisonen')}</button><button class="btn sm" data-act="colgarclear">${TX('Retirar guarniciones','Clear garrisons','Garnisonen abziehen')}</button></div>
  ${L.map(id=>{const c=colGet(id),fx=colFx(id),op=colOpen(id);
    return `<div style="padding:4px 0;border-top:1px solid rgba(128,128,128,.25)"><div class="rowh"><div><button class="btn sm" data-act="colfold" data-id="${id}" style="padding:0 6px">${op?'▾':'▸'}</button> <b>${esc(SYS[id].n)}</b> <span class="sub">${fmt(fx.net)} C/${TX('mes','mo','Mon')}</span>${c.atk?` <b class="bad">⚔ ${TX('¡ataque!','under attack!','Angriff!')}</b>`:''}</div><button class="btn sm ${c.atk?'pri':''}" data-act="colopen" data-id="${id}">${TX('Gestionar','Manage','Verwalten')}</button></div>${op?`<div class="sub" style="margin-left:26px">${fmt(colPop(id))} ${TX('hab.','pop.','Einw.')} · ${c.bases.length} ${TX('bases','bases','Basen')} · ${TX('lealtad','loyalty','Loyalität')} ${Math.round(c.loy)} · ${TX('impuestos','tax','Steuern')} ${c.tax} % · ${colAll(c).length} ${TX('estructuras','structures','Strukturen')}</div>`:''}</div>`;}).join('')}</div>`;
}
{const _vu2=viewUnit;viewUnit=function(){const h=_vu2.apply(this,arguments),i=h.indexOf('<div id="un-org">');return i<0?h:h.slice(0,i)+colCard()+h.slice(i);};}
function colModal(id,tab){
  const c=colGet(id),fx=colFx(id);S.colUI=S.colUI||{};S.colUI.id=id;S.colUI.tab=tab||S.colUI.tab||'res';tab=S.colUI.tab;
  const tabs=[['res',TX('Resumen','Summary','Übersicht')],['bas',TX('Bases','Bases','Basen')],['pro',TX('Producción','Production','Produktion')]].map(([k,n])=>`<button class="btn sm ${tab===k?'pri':''}" data-act="coltab" data-k="${k}">${n}</button>`).join('');
  let h=`<h2>${esc(SYS[id].n)} <span class="sub">${esc(polName?polName(S.pol.realm.n)||S.pol.realm.n:'')}</span></h2><div class="btns" style="margin:0 0 6px">${tabs}</div>`;
  if(c.atk)h+=`<div class="card"><b class="bad">⚔ ${TX('Ataque a','Attack on','Angriff auf')} ${esc(c.bases[c.atk.i].n)}</b> <span class="sub">${DIFF[c.atk.df].n} · ${TX('plazo','deadline','Frist')} ${Math.max(0,c.atk.due-S.day)} ${TX('días','days','Tage')} · ${TX('defensa estimada','estimated defence','geschätzte Verteidigung')} ${Math.round(colDefStrength(id,c.atk.i))}</span><div class="sub">${TX('Si no acudes, tu guarnición y tus defensas resolverán el combate solas.','If you do not go, your garrison and defences will resolve it on their own.','Wenn du nicht hingehst, entscheiden Garnison und Verteidigung allein.')}</div><div class="btns"><button class="btn pri" data-act="coldef" data-id="${id}">${TX('Defender en persona','Defend in person','Persönlich verteidigen')}</button></div></div>`;
  if(tab==='res'){
    h+=`<div class="card"><div class="rowh"><span>${TX('Población','Population','Bevölkerung')}</span><b>${fmt(colPop(id))}</b></div>
    <div class="rowh"><span>${TX('Lealtad','Loyalty','Loyalität')}</span><span style="flex:1;margin:0 8px">${bar(c.loy/100)}</span><b>${Math.round(c.loy)} <span class="sub">(${fx.loyD>=0?'+':''}${fx.loyD.toFixed(1)}/${TX('mes','mo','Mon')})</span></b></div>
    <label class="l">${TX('Tasa de impuestos','Tax rate','Steuersatz')} <select data-act="coltax" data-chg="1" data-id="${id}">${[0,5,10,15,20,25,30,40].map(t=>`<option value="${t}"${c.tax===t?' selected':''}>${t} %${t===15?' ('+TX('media','average','mittel')+')':''}</option>`).join('')}</select></label>
    <div class="sub">${TX('Por encima del 18 % la lealtad baja cada mes; por debajo sube. Con lealtad menor de 15 hay disturbios y los ingresos se hunden.','Above 18 % loyalty drops every month; below it rises. Under 15 loyalty there are riots and income collapses.','Über 18 % sinkt die Loyalität jeden Monat; darunter steigt sie. Unter 15 gibt es Unruhen.')}</div></div>
    <div class="card"><div class="rowh"><b>${TX('Ingresos mensuales','Monthly income','Monatliche Einnahmen')}</b><b class="${fx.net>=0?'ok':'bad'}">${fmt(fx.net)} C</b></div>
    <div class="sub">${TX('Impuestos y comercio','Taxes and trade','Steuern und Handel')}: ${fmt(fx.gross)} C · ${TX('mantenimiento','upkeep','Unterhalt')}: −${fmt(fx.up)} C · ${TX('guarnición','garrison','Garnison')}: ${fx.gar} ${TX('lanza(s)','lance(s)','Lanze(n)')}</div></div>
    ${c.last?`<div class="sub ${c.last.win?'ok':'bad'}">${esc(c.last.txt)}</div>`:''}`;
  }else if(tab==='bas'){
    const lances=lcGet();
    h+=`<div class="btns" style="margin:0 0 6px"><button class="btn pri" data-act="colstdall" data-id="${id}">${TX('Base estándar en todas las bases','Standard base in all bases','Standardbasis in allen Basen')}</button><button class="btn pri" data-act="colgarall" data-id="${id}">${TX('Guarniciones automáticas','Auto garrisons','Auto-Garnisonen')}</button></div>`;
    h+=c.bases.map((b,i)=>{const n=Object.keys(b.bld).length,du=Object.values(b.bld).filter(e=>COLB[e.t].u).length,gs=(c.garr[i]||[]).map(ln=>{const l=lances.find(x=>x.id===ln);return l?`<button class="btn sm" data-act="colgun" data-i="${i}" data-id="${ln}">${esc(l.n)} ✕</button>`:'';}).join('');
      const taken=new Set(Object.values(c.garr).flat());
      return `<div class="card"><div class="rowh"><b>${esc(b.n)}</b><span class="sub">${BIOMES[b.biome]?BIOMES[b.biome].n:''} · ${n} ${TX('estructuras','structures','Strukturen')} (${du} ${TX('defensas','defences','Verteidigungen')}) · ${TX('defensa','defence','Verteidigung')} ${Math.round(colDefStrength(id,i))}</span></div>
      <div class="btns" style="margin:4px 0"><button class="btn pri" data-act="coled" data-i="${i}">${TX('Diseñar base','Design base','Basis entwerfen')}</button><button class="btn" data-act="colstd" data-i="${i}">${TX('Base estándar','Standard base','Standardbasis')}</button></div>
      <div class="sub">${TX('Guarnición','Garrison','Garnison')}: ${gs||'—'}</div><label class="l">${TX('Asignar lanza','Assign lance','Lanze zuweisen')} <select data-act="colgar" data-chg="1" data-i="${i}"><option value="">—</option>${lances.filter(l=>!taken.has(l.id)).map(l=>`<option value="${l.id}">${esc(l.n)} (${lcMechs(l).length} mechs)</option>`).join('')}</select></label></div>`;}).join('');
  }else{
    const p=c.prod,its=colItems();
    h+=`<div class="card"><div class="rowh"><b>${TX('Fábricas','Factories','Fabriken')}: ${fx.fab}</b><span class="sub">${TX('Capacidad','Capacity','Kapazität')} ${fmt(fx.cap)} C/${TX('mes','mo','Mon')} · ${TX('talleres','workshops','Werkstätten')} ${fx.tal}</span></div>
    ${p?`<div class="rowh"><span>${TX('En producción','In production','In Produktion')}: <b>${esc(p.n)}</b></span><span class="sub">${fx.cap?TX('quedan ~','~','noch ~')+Math.ceil(Math.max(0,p.left)/fx.cap)+' '+TX('meses','months','Monate'):TX('sin fábricas','no factories','keine Fabriken')}</span></div><div>${bar(1-p.left/p.total)}</div><div class="btns"><button class="btn sm dan" data-act="colpcancel">${TX('Cancelar (se pierde el 50 %)','Cancel (50 % lost)','Abbrechen (50 % verloren)')}</button></div>`
    :`${fx.fab?`<label class="l">${TX('Encargar (coste del 70 % del valor)','Order (70 % of value)','Bestellen (70 % des Werts)')} <select id="colitem"><option value="">—</option>${['m','s','a'].map(t=>`<optgroup label="${t==='m'?'Mechs':t==='s'?TX('Vehículos e infantería','Vehicles and infantry','Fahrzeuge und Infanterie'):TX('Cazas','Fighters','Jäger')}">${its.filter(x=>x.t===t).map(x=>`<option value="${x.t}:${x.k}">${esc(x.n)} · ${fmt(Math.round(x.c*.7))} C</option>`).join('')}</optgroup>`).join('')}</select></label><div class="btns"><button class="btn pri" data-act="colpord">${TX('Iniciar producción','Start production','Produktion starten')}</button></div>`:`<div class="sub">${TX('Construye una fábrica en alguna base para producir.','Build a factory in a base to produce.','Baue eine Fabrik in einer Basis.')}</div>`}`}</div>`;
  }
  modal(h+`<div class="btns last"><button class="btn" data-act="close">${TX('Cerrar','Close','Schließen')}</button></div>`,true);
}
/* editor hexagonal */
function colEditor(id,i){
  const c=colGet(id),b=c.bases[i];S.colUI=S.colUI||{};S.colUI.id=id;S.colUI.base=i;const tool=S.colUI.tool||null,sz=14,hs=Math.sqrt(3)*sz;
  const px=(x,y)=>[sz*1.5*x+sz+2,hs*(y+(x&1)/2)+hs/2+2],W=sz*1.5*15+sz+4,H=hs*17.5+4;
  const pts=(X,Y)=>[0,1,2,3,4,5].map(k=>{const a=Math.PI/3*k;return (X+sz*Math.cos(a)).toFixed(1)+','+(Y+sz*Math.sin(a)).toFixed(1);}).join(' ');
  let cells='';
  for(let x=0;x<15;x++)for(let y=0;y<17;y++){const {q,r}=fromOff(x,y),k=hk(q,r),t=b.t[k]||'c',e=b.bld[k],[X,Y]=px(x,y),col=COLT[t]?COLT[t][2]:'#a9b97a';
    const g=e?(COLB[e.t].g==='def'?(COLB[e.t].wall?'▬':'✚'):'■'):'';
    cells+=`<g data-act="colhex" data-x="${x}" data-y="${y}" style="cursor:pointer"><polygon points="${pts(X,Y)}" fill="${e?(COLB[e.t].g==='def'?'#6b3a34':'#3a5f8a'):col}" stroke="#2c3338" stroke-width=".7"/>${e?`<text x="${X}" y="${Y+3.5}" text-anchor="middle" font-size="10" fill="#fff" style="pointer-events:none">${COLB[e.t].wall?'▬':COLB[e.t].u?'✚':COLB[e.t].fab?'⚙':COLB[e.t].inc?'$':COLB[e.t].loy?'♥':COLB[e.t].pop?'⌂':'■'}</text>`:''}</g>`;}
  const btn=k=>{const d=COLB[k];return `<button class="btn sm ${tool===k?'pri':''}" data-act="coltool" data-k="${k}" title="${esc(d.d||'')}">${esc(d.n)} · ${fmt(d.c)}</button>`;};
  const nb=Object.keys(b.bld).length,du=Object.values(b.bld).filter(e=>COLB[e.t].u).length;
  modal(`<h2>${esc(b.n)} <span class="sub">${BIOMES[b.biome]?BIOMES[b.biome].n:''}</span></h2>
  <div class="sub">${TX('Fondos','Funds','Mittel')}: <b>${fmt(S.cb)} C</b> · ${nb} ${TX('estructuras','structures','Strukturen')} · ${du}/${COLMAXU} ${TX('defensas con unidad (torretas, depósitos…)','unit defences (turrets, depots…)','Einheiten-Verteidigung')} · ${tool==='erase'?TX('Demoler (devuelve el 50 %)','Demolish (50 % back)','Abriss (50 % zurück)'):tool?TX('Construir','Build','Bauen')+': '+esc(COLB[tool].n):TX('Elige una herramienta','Pick a tool','Werkzeug wählen')}</div>
  <svg viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" style="width:100%;max-width:480px;background:#1a2026;border-radius:8px">${cells}</svg>
  <div class="sub">${Object.entries(COLT).filter(([k])=>Object.values(b.t).includes(k)||k==='c').map(([k,v])=>`<span style="display:inline-block;width:10px;height:10px;background:${v[2]};margin:0 3px 0 8px"></span>${v[0]}${v[1]?' ×'+v[1]:' ✕'}`).join('')}</div>
  <b>${TX('Defensas','Defences','Verteidigung')}</b><div style="display:flex;flex-wrap:wrap;gap:4px;margin:4px 0">${COLG.def.map(btn).join('')}</div>
  <b>${TX('Construcciones civiles','Civil buildings','Zivile Gebäude')}</b><div style="display:flex;flex-wrap:wrap;gap:4px;margin:4px 0">${COLG.civ.map(btn).join('')}<button class="btn sm ${tool==='erase'?'pri':''}" data-act="coltool" data-k="erase">${TX('Demoler','Demolish','Abreißen')}</button></div>
  <div class="btns last"><button class="btn" data-act="colopen" data-id="${id}" data-t="bas">${TX('Volver','Back','Zurück')}</button></div>`,true);
}
function colBuild(id,i,x,y){
  const c=colGet(id),b=c.bases[i],tool=(S.colUI||{}).tool;if(!tool)return toast(TX('Elige primero una herramienta.','Pick a tool first.','Wähle zuerst ein Werkzeug.'));
  const {q,r}=fromOff(x,y),k=hk(q,r),t=b.t[k]||'c';
  if(tool==='erase'){const e=b.bld[k];if(!e)return;S.cb+=Math.round(colCost(e.t,t)*.5);delete b.bld[k];save();return colEditor(id,i);}
  if(b.bld[k])return toast(TX('Ahí ya hay una construcción.','There is already a structure there.','Dort steht bereits ein Gebäude.'));
  if(!COLT[t]||!COLT[t][1])return toast(TX('No se puede construir sobre '+(COLT[t]?COLT[t][0].toLowerCase():t)+'.','Cannot build on '+t+'.','Hier kann nicht gebaut werden.'));
  const d=COLB[tool],cost=colCost(tool,t);
  if(d.u&&Object.values(b.bld).filter(e=>COLB[e.t].u).length>=COLMAXU)return toast(TX('Máximo '+COLMAXU+' defensas con unidad por base.','At most '+COLMAXU+' unit defences per base.','Höchstens '+COLMAXU+' Einheiten-Verteidigungen pro Basis.'));
  if(cost>S.cb)return toast(TX('Fondos insuficientes ('+fmt(cost)+' C).','Not enough funds ('+fmt(cost)+' C).','Nicht genug Geld ('+fmt(cost)+' C).'));
  S.cb-=cost;b.bld[k]={t:tool};save();colEditor(id,i);
}
Object.assign(ACT,{
  colfold(d){const o=S.colUI.open=S.colUI.open||{};o[d.id]=!colOpen(d.id);hubView();},
  colfoldall(d){S.colUI.open={};colList().forEach(k=>S.colUI.open[k]=d.v==='1');hubView();},
  colstd(d){const id=S.colUI.id;colStdMsg(colStd(id,+d.i));colModal(id,'bas');},
  colstdall(d){const id=d.id;let t={n:0,spent:0};colGet(id).bases.forEach((b,i)=>{const r=colStd(id,i);t.n+=r.n;t.spent+=r.spent;});colStdMsg(t);colModal(id,'bas');},
  colstdworld(){let t={n:0,spent:0};colList().forEach(id=>colGet(id).bases.forEach((b,i)=>{const r=colStd(id,i);t.n+=r.n;t.spent+=r.spent;}));colStdMsg(t);hubView();},
  colgarall(d){colAutoGarr([d.id]);colModal(d.id,'bas');},
  colgarworld(){colAutoGarr();hubView();},
  colgarclear(){colList().forEach(k=>{const c=colGet(k);Object.values(c.garr).flat().forEach(ln=>{const l=lcGet().find(x=>x.id===ln);if(l)lcMechs(l).forEach(m=>{delete m.gar;});});c.garr={};});save();hubView();},
  colopen(d){colModal(d.id,d.t||null);},
  coltab(d){colModal(S.colUI.id,d.k);},
  coltax(d,el){const c=colGet(d.id);c.tax=+el.value;save();colModal(d.id);},
  coled(d){colEditor(S.colUI.id,+d.i);},
  coltool(d){S.colUI.tool=d.k;colEditor(S.colUI.id,S.colUI.base);},
  colhex(d){colBuild(S.colUI.id,S.colUI.base,+d.x,+d.y);},
  colgar(d,el){if(!el.value)return;const c=colGet(S.colUI.id),i=+d.i,ln=+el.value;c.garr[i]=(c.garr[i]||[]).concat([ln]);const l=lcGet().find(x=>x.id===ln);if(l)lcMechs(l).forEach(m=>{m.sys=S.colUI.id;m.gar=S.colUI.id;});jlog(`${l?l.n:'Una lanza'} queda de guarnición en ${SYS[S.colUI.id].n}.`);save();colModal(S.colUI.id);},
  colgun(d){const c=colGet(S.colUI.id),i=+d.i;c.garr[i]=(c.garr[i]||[]).filter(x=>x!==+d.id);const l=lcGet().find(x=>x.id===+d.id);if(l)lcMechs(l).forEach(m=>{delete m.gar;});save();colModal(S.colUI.id);},
  coldef(d){colDefend(d.id);},
  colpord(){const id=S.colUI.id,c=colGet(id),v=document.getElementById('colitem').value;if(!v||c.prod)return;const [t,k]=v.split(':'),it=colItems().find(x=>x.t===t&&x.k===k),fx=colFx(id);if(!it||!fx.fab)return;const cost=Math.round(it.c*.7);if(cost>S.cb)return toast(TX('Fondos insuficientes.','Not enough funds.','Nicht genug Geld.'));S.cb-=cost;c.prod={t:it.t,k:it.k,kind:it.kind,n:it.n,total:cost,left:cost,cost};jlog(`Empieza la producción de ${it.n} en ${SYS[id].n}.`);save();colModal(id);},
  colpcancel(){const c=colGet(S.colUI.id);if(c.prod){S.cb+=Math.round(c.prod.cost*.5);c.prod=null;}save();colModal(S.colUI.id);}
});
/* conquistas: el planeta nace como colonia, con la facción vencida como posible atacante */
{const _cw=conqWin;conqWin=function(c){const r=_cw.apply(this,arguments);try{const k=colGet(c.sys);k.ow=c.ef||'IS';k.imm=S.day+60;}catch(e){}return r;};}
