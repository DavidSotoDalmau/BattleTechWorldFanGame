/* ====== BASES DEFENDIDAS: torretas, generadores, torres y depósitos (inspirado en BattleTech HBS, MechWarrior 4 «Industry Raid», MechCommander «Night Ops» y los raids de MW5) ====== */
(()=>{
  const F=(f,i,r)=>({F:f,L:f,R:f,B:f,T:f}),IS=n=>({F:n,L:n,R:n,B:n,T:n});
  Object.assign(VEHS,{
   TMG:{n:'Torreta de ametralladoras',v:'Emplazamiento fijo',t:10,mv:'tu',fix:'tur',w:0,hs:0,j:0,ar:F(12),is:IS(3),wp:[['MG','T'],['MG','T']],am:[['MG','T',2]],c:0},
   TAC5:{n:'Torreta AC/5',v:'Emplazamiento fijo',t:15,mv:'tu',fix:'tur',w:0,hs:0,j:0,ar:F(22),is:IS(4),wp:[['AC5','T']],am:[['AC5','T',4]],c:0},
   TSRM:{n:'Torreta de SRM',v:'Emplazamiento fijo',t:15,mv:'tu',fix:'tur',w:0,hs:0,j:0,ar:F(20),is:IS(4),wp:[['SRM6','T'],['SRM6','T']],am:[['SRM6','T',4]],c:0},
   TLL:{n:'Torreta de láser grande',v:'Emplazamiento fijo',t:20,mv:'tu',fix:'tur',w:0,hs:0,j:0,ar:F(26),is:IS(5),wp:[['LL','T'],['ML','T']],am:[],c:0},
   TLRM:{n:'Torreta de LRM',v:'Emplazamiento fijo',t:20,mv:'tu',fix:'tur',w:0,hs:0,j:0,ar:F(24),is:IS(5),wp:[['LRM15','T'],['LRM15','T']],am:[['LRM15','T',3]],c:0},
   TPPC:{n:'Torreta de PPC',v:'Emplazamiento fijo',t:25,mv:'tu',fix:'tur',w:0,hs:0,j:0,ar:F(32),is:IS(6),wp:[['PPC','T'],['PPC','T']],am:[],c:0},
   DSH:{n:'DropShip hostil (en tierra)',v:'Nave de descenso',t:3000,mv:'tu',fix:'ds',w:0,hs:0,j:0,ar:F(70),is:IS(30),wp:[['LL','T'],['PPC','T'],['ML','T'],['MG','T']],am:[['MG','T',2]],c:0},
   CRG:{n:'Contenedores de carga',v:'Suministros',t:40,mv:'tu',fix:'crg',w:0,hs:0,j:0,ar:F(16),is:IS(6),wp:[],am:[],c:0},
   GEN:{n:'Generador de fusión',v:'Instalación',t:40,mv:'tu',fix:'gen',w:0,hs:0,j:0,ar:F(30),is:IS(10),wp:[],am:[],c:0},
   TWR:{n:'Torre de mando',v:'Instalación',t:30,mv:'tu',fix:'twr',w:0,hs:0,j:0,ar:F(28),is:IS(9),wp:[],am:[],c:0},
   COM:{n:'Torre de comunicaciones',v:'Instalación',t:20,mv:'tu',fix:'com',w:0,hs:0,j:0,ar:F(22),is:IS(7),wp:[],am:[],c:0},
   DEP:{n:'Depósito de munición',v:'Instalación',t:30,mv:'tu',fix:'dep',w:0,hs:0,j:0,ar:F(18),is:IS(6),wp:[],am:[],c:0}});
  const BD={sab:'Destruye el generador que alimenta las torretas de la instalación y limpia a los defensores. Sin energía, las torretas se apagan.',
   rcm:'Destruye las torres de comunicaciones antes de que la milicia local coordine su defensa. Hay torretas autónomas.',
   dep:'Destruye los depósitos de munición y el generador. Cuidado: las explosiones dañan a quien esté cerca.',
   dsa:'Un DropShip enemigo está en tierra, a punto de despegar. Solo una lanza muy pesada puede destruirlo: blindaje de nave de descenso y un tiempo limitado.',
   dsb:'Un DropShip enemigo carga suministros. No puedes derribarlo, pero sí destruir los contenedores de carga antes de que despegue.',
   asl:'Destruye la torre de mando que controla las torretas y elimina a los defensores.'};
  MTYPES.push({id:'sab',n:'Sabotaje industrial',obj:'base',big:1,base:'sab',turns:30,d:BD.sab},{id:'rcm',n:'Incursión de comunicaciones',obj:'base',big:1,base:'rcm',turns:30,d:BD.rcm},
   {id:'dep',n:'Voladura de depósitos',obj:'base',big:1,base:'dep',turns:30,d:BD.dep},{id:'dsa',n:'Ataque a nave de descenso',obj:'base',big:1,base:'dsa',turns:18,d:BD.dsa,req:()=>heavyLance()},{id:'dsb',n:'Impedir la carga del DropShip',obj:'base',big:1,base:'dsb',turns:18,d:BD.dsb},{id:'asl',n:'Asalto a base fortificada',obj:'base',big:1,base:'asl',turns:32,d:BD.asl});
})();
function heavyLance(){const t=(S.mechs||[]).map(m=>MECHS[m.key]&&MECHS[m.key].t||0).sort((a,b)=>b-a).slice(0,4);return t.length>=4&&t[3]>=70;}
const BRIEF={
 sab:[L3('Planta de la competencia: inteligencia dice que una compañía mercenaria contratada vigila el perímetro. Destruye el generador y las torretas quedarán fuera de servicio.','Rival plant: intel says a hired mercenary company watches the perimeter. Destroy the generator and the turrets go offline.','Konkurrenzwerk: Aufklärung meldet eine angeheuerte Söldnerkompanie am Perimeter. Zerstöre den Generator und die Türme fallen aus.')],
 rcm:[L3('La milicia local coordina su defensa desde estas torres. Derríbalas antes de que lleguen refuerzos: cada minuto cuenta.','The local militia coordinates its defence from these towers. Bring them down before reinforcements arrive.','Die lokale Miliz koordiniert ihre Verteidigung von diesen Türmen aus. Reiße sie nieder, bevor Verstärkung eintrifft.')],
 dep:[L3('Un depósito de munición y su generador abastecen a la guarnición. Vuélalo todo, pero no te acerques a las explosiones.','An ammunition depot and its generator supply the garrison. Blow it all up, but keep clear of the blasts.','Ein Munitionsdepot und sein Generator versorgen die Garnison. Sprenge alles, aber halte Abstand von den Explosionen.')],
 dsa:[L3('Un DropShip enemigo carga suministros y se prepara para despegar. Cuando se vaya, la oportunidad se habrá perdido: cae sobre él antes de que acabe la cuenta atrás.','An enemy DropShip is loading cargo and preparing to lift off. Once it is gone the chance is lost: hit it before the countdown ends.','Ein feindliches Landungsschiff lädt Fracht und macht sich startklar. Ist es fort, ist die Chance vertan: schlage zu, bevor der Countdown abläuft.')],
 dsb:[L3('Un DropShip se carga con suministros que alimentarán al enemigo. No podrás abatir la nave, pero sí destruir los contenedores antes de que despegue.','A DropShip is being loaded with supplies for the enemy. You cannot bring the ship down, but you can destroy the cargo containers before liftoff.','Ein Landungsschiff wird mit Nachschub für den Feind beladen. Du kannst es nicht abschießen, aber die Frachtcontainer vor dem Start zerstören.')],
 asl:[L3('Una torre de mando gobierna un cinturón de torretas y protege a la guarnición. Rómpela y acaba con el mech de cabeza.','A command tower runs a belt of turrets and shields the garrison. Break it and finish off the lead mech.','Ein Kommandoturm steuert einen Gürtel von Türmen und schützt die Garnison. Brich ihn und erledige den Führungsmech.')]};
function baseHexes(c,rmin,rmax){const out=[];for(let x=0;x<B.map.W;x++)for(let y=0;y<B.map.H;y++){const h=fromOff(x,y),d=hdist(h,c),ty=B.map.t[hk(h.q,h.r)]||'c';if(d>=rmin&&d<=rmax&&!BLD[ty]&&!['wa','dp','la'].includes(ty)&&!B.units.some(u=>!u.dead&&u.q===h.q&&u.r===h.r))out.push(h);}return out;}
function baseWalls(ctr,R,df,nowall){
  const M=B.map;
  // despeja el recinto y su explanada
  for(const k of Object.keys(M.t)){const [q,r]=k.split(',').map(Number);if(hdist({q,r},ctr)<=R+3){M.t[k]='c';delete M.bd[k];}}
  if(nowall)return;
  const ring=[];for(let q=-R;q<=R;q++)for(let r=-R;r<=R;r++){const h={q:ctr.q+q,r:ctr.r+r};if(hdist(h,ctr)===R&&inMap(M,h.q,h.r))ring.push(h);}
  ring.sort((a,b)=>Math.atan2(a.r-ctr.r+(a.q-ctr.q)/2,(a.q-ctr.q)*.87)-Math.atan2(b.r-ctr.r+(b.q-ctr.q)/2,(b.q-ctr.q)*.87));
  const wt=[['bl','bl','bm'],['bl','bm','bm','bh'],['bm','bh','bh','bx'],['bh','bx','bx','bh']][df];
  const gates=[Math.floor(ring.length*.5),0,Math.floor(ring.length*.25)];const gset=new Set();
  gates.slice(0,df>=2?2:3).forEach(g=>{for(let d=-1;d<=0;d++)gset.add((g+d+ring.length)%ring.length);});
  let cur='bm';
  ring.forEach((h,i)=>{if(gset.has(i))return;if(i%4===0)cur=pick(wt);const k=hk(h.q,h.r);M.t[k]=cur;M.bd[k]={cf:BLD[cur].cf,max:BLD[cur].cf,wall:1};});
  B.mission.walls=ring.length-gset.size;
}
function baseSetup(){
  const mt=B.mission,c=S.contracts.find(x=>x.id===mt.contract)||{df:1},df=Math.min(3,Math.max(0,c.df||0)),k=mt.base;
  const ctr=fromOff(Math.floor(B.map.W/2)+rnd(7)-3,/^ds/.test(k)?Math.floor(B.map.H/2)-3:7);
  const isDs=k==='dsa'||k==='dsb',DSC=df>=3?'OVL':df>=2?'UNI':'LEO',FPR={LEO:2,UNI:3,OVL:4},WR=k==='rcm'?5:isDs?FPR[DSC]+4:4;baseWalls(ctr,WR,df,isDs);
  let uid=B.uid;const crew=()=>({name:'Sistema',g:clamp(4-Math.floor(df/2)+rnd(2),2,6),p:5,w:0});
  const mk=(key,rmin,rmax,obj)=>{const cells=baseHexes(ctr,rmin,rmax);if(!cells.length)return null;const h=cells.splice(rnd(cells.length),1)[0];const u=mkVeh(++uid,'e',key,crew());u.q=h.q;u.r=h.r;u.f=3;if(VEHS[key].fix!=='tur'||true)u.off=VEHS[key].fix!=='tur'?true:false;if(obj)u.obj=true;B.units.push(u);return u;};
  const mkOut=(key,a,b)=>{const cells=baseHexes(ctr,a,b);if(!cells.length)return null;const h=cells.splice(rnd(cells.length),1)[0];const u=mkVeh(++uid,'e',key,crew());u.q=h.q;u.r=h.r;u.f=3;B.units.push(u);return u;};
  const objs=[];
  const place=(key,n,rmin,rmax)=>{for(let i=0;i<n;i++){const u=mk(key,rmin,rmax,true);if(u)objs.push({uid:u.id,t:VEHS[key].fix});}};
  if(k==='sab')place('GEN',1,0,1);else if(k==='rcm')place('COM',2+(df>=2?1:0),1,WR-1);else if(k==='dep'){place('DEP',3,1,WR-1);place('GEN',1,0,2);}else if(isDs){const u=mk('DSH',0,0,k==='dsa');if(u){u.off=false;u.dsc=DSC;u.fp=FPR[DSC];B.dsf=new Set();for(let x=0;x<B.map.W;x++)for(let y=0;y<B.map.H;y++){const h=fromOff(x,y);if(hdist(h,u)<=u.fp){const hh=hk(h.q,h.r);B.dsf.add(hh);if(B.map.t[hh]&&!['c','lw','hl'].includes(B.map.t[hh])&&!BLD[B.map.t[hh]])B.map.t[hh]='c';else if(BLD[B.map.t[hh]]){B.map.t[hh]='c';delete B.map.bd[hh];}}}u.name2=({LEO:'Leopard',UNI:'Union',OVL:'Overlord'})[u.dsc];const A=k==='dsa'?260+40*df:600,I=k==='dsa'?110+15*df:300;u.ar={F:A,L:A,R:A,B:A,T:0};u.is={F:I,L:I,R:I,B:I,T:0};u.fresh={ar:{...u.ar},is:{...u.is}};if(k==='dsa')objs.push({uid:u.id,t:'ds'});}if(k==='dsb')place('CRG',3+(df>=2?1:0)+(df>=3?1:0),1,WR);mt.turns=[16,14,13,12][df];}else place('TWR',1,0,1);
  const pool=['TMG','TAC5','TSRM'].concat(df>=1?['TLL','TLRM']:[]).concat(df>=2?['TPPC']:[]),nt=isDs?[2,3,4,6][df]:[4,6,8,10][df];
  for(let i=0;i<nt;i++){const out=i%3===2,u=out?mkOut(pick(pool),WR+1,WR+3):mk(pick(pool),isDs?FPR[DSC]+1:1,WR-1,false);if(u){u.pw=k!=='rcm'&&!isDs;if(!out&&!isDs)baseEmplace(u,df);}}
  // la guarnición móvil se reduce y se coloca junto a la base
  const mob=B.units.filter(u=>u.side==='e'&&!u.d.fix);mob.sort((a,b)=>uRating(b)-uRating(a));
  let tot=mob.reduce((a,u)=>a+uRating(u),0),keep=tot*(isDs?.85:.6),acc=0;
  for(const u of mob){if(acc>=keep){B.units=B.units.filter(x=>x!==u);continue;}acc+=uRating(u);const cells=baseHexes(ctr,isDs?FPR[DSC]+1:1,WR+4);if(cells.length){const h=cells.splice(rnd(cells.length),1)[0];u.q=h.q;u.r=h.r;u.f=3;}}
  B.uid=uid;mt.objs=objs;mt.clear=k==='sab'||k==='asl';if(isDs)mt.t0=mt.turns;mt.fired={};
  const nT=B.units.filter(u=>u.d&&u.d.fix==='tur').length,nM=B.units.filter(u=>u.side==='e'&&!u.d.fix).length;
  B.log=[];B.ev=[];
  if(isDs){const dsu=B.units.find(x=>x.dsc);if(dsu)blog(LT(L3('La nave es un '+dsu.name2+' ('+({LEO:'65 m',UNI:'81 m',OVL:'99 m de ancho y 131 m de alto'})[dsu.dsc]+'): ocupa '+B.dsf.size+' hexágonos, no se puede atravesar y se mide el alcance desde su borde.','The ship is a '+dsu.name2+' ('+({LEO:'65 m',UNI:'81 m',OVL:'99 m wide, 131 m tall'})[dsu.dsc]+'): it covers '+B.dsf.size+' hexes, cannot be crossed, and range is measured from its edge.','Das Schiff ist ein '+dsu.name2+': es belegt '+B.dsf.size+' Hexfelder, ist nicht passierbar und die Reichweite wird von seinem Rand gemessen.')));}
  blog(`<b>${esc(mt.n)}:</b> ${LT(pick(BRIEF[k]))}`);
  if(isDs){blog(LT(L3('Cuenta atrás: '+mt.turns+' turnos hasta el despegue. '+nT+' torretas y '+nM+' unidades protegen la nave (★). '+(k==='dsa'?'Destrúyela antes de que se vaya.':'Destruye los contenedores antes de que despegue.')+'','Countdown: '+mt.turns+' turns to liftoff. '+nT+' turrets and '+nM+' units guard the ship (★). Destroy it before it leaves.','Countdown: '+mt.turns+' Runden bis zum Start. '+nT+' Türme und '+nM+' Einheiten schützen das Schiff (★). Zerstöre es vor dem Abflug.')));return;}
  blog(LT(L3('Defensas: '+nT+' torretas'+(k==='rcm'?' autónomas':' alimentadas por la instalación')+' y '+nM+' unidades móviles. Hay muros de distinta resistencia con accesos y los objetivos están marcados con ★.','Defences: '+nT+' turrets'+(k==='rcm'?' (autonomous)':' powered by the facility')+' and '+nM+' mobile units. Walls of varying strength surround the compound, with gaps; objectives are marked ★.','Verteidigung: '+nT+' Türme'+(k==='rcm'?' (autonom)':' vom Werk gespeist')+' und '+nM+' mobile Einheiten. Mauern unterschiedlicher Stärke umgeben die Anlage, mit Durchlässen; Ziele sind mit ★ markiert.')));
}
/* Emplazamiento (CityTech p.39): una de cada tres torretas se construye dentro de un edificio (ligero/medio/pesado/reforzado según dificultad):
   el edificio absorbe FC/10 del daño que iba a la torreta y si se derrumba la sepulta. */
function baseEmplace(u,df){
  if(Math.random()>.4||!B.map.bd)return;const h=hk(u.q,u.r),t0=B.map.t[h];if(t0!=='c')return;
  const ty=['bl','bm','bh','bx'][Math.min(3,Math.floor(df/1.2)+(Math.random()<.3?1:0))];if(!BLD[ty])return;
  B.map.t[h]=ty;B.map.bd[h]={cf:BLD[ty].cf,max:BLD[ty].cf};u.emp=true;
}
function baseShut(why){const ts=B.units.filter(u=>u.pw&&!u.dead);ts.forEach(u=>{u.off=true;u.pw=false;});if(ts.length)blog(`<b class="ok">${LT(L3(why+' '+ts.length+' torreta(s) quedan fuera de servicio.',why+' '+ts.length+' turret(s) go offline.',why+' '+ts.length+' Turm/Türme fallen aus.'))}</b>`);}
function baseBlast(u){
  const hit=B.units.filter(x=>x!==u&&!x.dead&&hdist(x,u)<=1);
  hit.forEach(x=>{hitAt(x,'F',12,true);});
  blog(`<b class="bad">${LT(L3('¡Explosión del depósito! '+hit.length+' unidad(es) alcanzadas por la onda expansiva.','Depot explosion! '+hit.length+' unit(s) caught in the blast.','Depot-Explosion! '+hit.length+' Einheit(en) von der Druckwelle erfasst.'))}</b>`);
}
function baseUpdate(){
  const mt=B.mission;if(!mt.objs)return;
  for(const o of mt.objs){const u=B.units.find(x=>x.id===o.uid);if(!u||!u.dead||mt.fired[o.uid])continue;mt.fired[o.uid]=1;
    const left=mt.objs.filter(q=>!mt.fired[q.uid]).length;
    if(o.t==='gen')baseShut(LT(L3('Generador destruido.','Generator destroyed.','Generator zerstört.')));
    else if(o.t==='twr')baseShut(LT(L3('Torre de mando destruida.','Command tower destroyed.','Kommandoturm zerstört.')));
    else if(o.t==='com')blog(`<b class="ok">${LT(L3('Torre de comunicaciones destruida ('+left+' restante(s)).','Comms tower destroyed ('+left+' left).','Funkturm zerstört ('+left+' übrig).'))}</b>`);
    else if(o.t==='crg')blog(`<b class="ok">${LT(L3('Contenedores destruidos ('+left+' restante(s)).','Cargo containers destroyed ('+left+' left).','Frachtcontainer zerstört ('+left+' übrig).'))}</b>`);
    else if(o.t==='dep')baseBlast(u);
    else if(o.t==='ds')blog(`<b class="ok">${LT(L3('¡La nave de descenso queda destruida antes de despegar!','The DropShip is destroyed before liftoff!','Das Landungsschiff wird vor dem Start zerstört!'))}</b>`);}
}
function baseCheck(){
  baseUpdate();const mt=B.mission;
  if(!mt.objs.every(o=>{const u=B.units.find(x=>x.id===o.uid);return !u||u.dead;}))return null;
  if(mt.clear&&B.units.some(u=>u.side==='e'&&isAlive(u)&&!(u.d&&u.d.fix)))return null;
  return 'win';
}
{const _sb=startBattle;startBattle=function(ids,quick){
  const r=_sb(ids,quick);if(!B||!B.mission||B.mission.obj!=='base')return r;
  baseSetup();updUI&&updUI();return r;};}
{const _nt=newTurn;newTurn=function(){_nt();const m=B&&B.mission;if(m&&/^ds/.test(m.base)){const left=m.turns-B.turn;
  if(left===0)blog(`<b class="bad">${LT(L3('¡La nave de descenso despega! Se ha perdido la oportunidad.','The DropShip lifts off! The chance is lost.','Das Landungsschiff hebt ab! Die Chance ist vertan.'))}</b>`);
  else if([8,5,3,2,1].includes(left))blog(`<b class="bad">${LT(L3('⏱ Despegue en '+left+' turno(s).','⏱ Liftoff in '+left+' turn(s).','⏱ Start in '+left+' Runde(n).'))}</b>`);}};}
{const _u=updUI;updUI=function(){_u();if(B&&B.mission&&B.mission.objs){const e=$('#h2');if(e){const n=B.mission.objs.filter(o=>{const u=B.units.find(x=>x.id===o.uid);return u&&!u.dead;}).length;e.textContent+=` · ★ ${n}`+(/^ds/.test(B.mission.base)&&!B.over?` · ⏱ ${Math.max(0,B.mission.turns-B.turn)}`:'');}}};}
/* --- sprites 2D --- */
function fixSprite(cx,u,base,tang){
  const k=u.d.fix==='crg'?'dep':u.d.fix,s=SZ,line='#070b12',col=k==='tur'?base:'#8a93a3',dk=mshade(col,-.5),md=mshade(col,-.2),lt=mshade(col,.3);
  const circ=(x,y,r,f)=>{cx.beginPath();cx.arc(x*s,y*s,r*s,0,7);if(f){cx.fillStyle=f;cx.fill();}cx.strokeStyle=line;cx.lineWidth=1.2;cx.stroke();};
  const rc=(x,y,w,h,f)=>{cx.fillStyle=f;cx.fillRect(x*s,y*s,w*s,h*s);cx.strokeStyle=line;cx.lineWidth=1.1;cx.strokeRect(x*s,y*s,w*s,h*s);};
  cx.fillStyle='rgba(0,0,0,.3)';cx.beginPath();cx.ellipse(s*.08,s*.14,s*.6,s*.46,0,0,7);cx.fill();
  if(k==='tur'){for(let i=0;i<9;i++){const a=i/9*6.283;circ(Math.cos(a)*.5,Math.sin(a)*.5,.12,'#8a7a55');}circ(0,0,.36,dk);circ(0,0,.28,md);
    cx.save();cx.rotate(tang);const n=u.d.wp.length;u.d.wp.forEach(([w],i)=>{const W=WPN[w],L=.3+Math.min(.5,W.dmg*.025+(W.cl?.18:0)),ox=(i-(n-1)/2)*.12;cx.fillStyle='#2b303a';cx.fillRect((ox-.04)*s,-(L+.2)*s,.08*s,L*s);cx.strokeStyle=line;cx.lineWidth=1;cx.strokeRect((ox-.04)*s,-(L+.2)*s,.08*s,L*s);});cx.restore();circ(0,0,.14,lt);}
  else if(k==='ds'){cx.save();cx.scale(2.4,2.4);cx.fillStyle=dk;cx.beginPath();cx.ellipse(0,0,s*.95,s*.7,0,0,7);cx.fill();cx.strokeStyle=line;cx.lineWidth=1.4;cx.stroke();cx.fillStyle=md;cx.beginPath();cx.ellipse(0,0,s*.72,s*.5,0,0,7);cx.fill();cx.stroke();for(const a of [0,2.1,4.2]){cx.fillStyle=lt;cx.beginPath();cx.arc(Math.cos(a+.5)*s*.85,Math.sin(a+.5)*s*.62,s*.1,0,7);cx.fill();cx.stroke();}circ(0,0,.2,'#2b303a');circ(0,0,.1,'#ffae3a');cx.restore();}
  else if(k==='gen'){rc(-.46,-.34,.92,.68,md);rc(-.36,-.24,.72,.48,dk);circ(-.28,-.38,.1,lt);circ(.28,-.38,.1,lt);cx.fillStyle='#ffd24d';cx.beginPath();[[.04,-.2],[-.12,.04],[0,.04],[-.06,.22],[.14,-.04],[.02,-.04]].forEach(([x,y],i)=>cx[i?'lineTo':'moveTo'](x*s,y*s));cx.closePath();cx.fill();}
  else if(k==='twr'){circ(0,0,.4,dk);circ(0,0,.3,md);rc(-.06,-.06,.12,.12,lt);cx.strokeStyle='#cfd6e2';cx.lineWidth=2;for(const a of [0,2.1,4.2]){cx.beginPath();cx.moveTo(0,0);cx.lineTo(Math.cos(a)*.5*s,Math.sin(a)*.5*s);cx.stroke();}circ(.0,0,.1,'#ff5a5a');}
  else if(k==='com'){circ(0,0,.34,dk);cx.strokeStyle='#cfd6e2';cx.lineWidth=2;cx.beginPath();cx.moveTo(-.28*s,.28*s);cx.lineTo(0,-.32*s);cx.lineTo(.28*s,.28*s);cx.moveTo(-.16*s,.04*s);cx.lineTo(.16*s,.04*s);cx.stroke();circ(0,-.34,.09,'#ff5a5a');cx.beginPath();cx.arc(.12*s,-.12*s,.2*s,-1,.6);cx.stroke();}
  else if(k==='dep'){rc(-.4,-.3,.34,.3,'#6b5a3a');rc(.02,-.3,.34,.3,'#7a6844');rc(-.2,.02,.34,.3,'#6b5a3a');cx.fillStyle='#ffd24d';cx.beginPath();cx.moveTo(0,-.12*s);cx.lineTo(.12*s,.08*s);cx.lineTo(-.12*s,.08*s);cx.closePath();cx.fill();cx.strokeStyle=line;cx.stroke();}
  if(u.obj&&!u.dead){cx.font='bold 20px sans-serif';cx.textAlign='center';cx.strokeStyle='#000';cx.lineWidth=3;cx.strokeText('★',0,-s*.52);cx.fillStyle='#ff4a3a';cx.fillText('★',0,-s*.52);cx.textAlign='left';}
  if(u.off&&u.d.fix==='tur'){cx.font='bold 12px sans-serif';cx.textAlign='center';cx.fillStyle='#ffd24d';cx.fillText('⏻',0,s*.6);cx.textAlign='left';}
}
{const _vs=vehSprite;vehSprite=function(cx,u,base,tang){if(u.d.fix&&u.d.fix!=='auto')return fixSprite(cx,u,base,tang);return _vs(cx,u,base,tang);};}
/* --- modelos 3D --- */
function fix3(u,base,wreck){
  const k=u.d.fix==='crg'?'dep':u.d.fix,g=new THREE.Group(),c0=k==='tur'?base:'#8a93a3',M=m3(wreck?'#26231f':c0),Md=m3(wreck?'#1c1a17':shadeC(c0,-.4)),Ml=m3(wreck?'#33302b':shadeC(c0,.2)),Mk=m3('#15181e'),Y=m3('#ffd24d'),Rd=m3('#d94a3a'),Sd=m3('#8a7a55');
  const cy=(r,h,m,x,y,z)=>{const o=new THREE.Mesh(CYLG,m);o.scale.set(r,h,r);o.position.set(x,y,z);return o;};
  let tor=null,H=1;
  if(k==='tur'){for(let i=0;i<10;i++){const a=i/10*6.283,b=bx(.26,.18,.16,Sd,Math.cos(a)*.66,.09,Math.sin(a)*.66);b.rotation.y=-a+Math.PI/2;g.add(b);}
    g.add(cy(.4,.3,Md,0,.15,0));tor=new THREE.Group();tor.position.set(0,.42,0);tor.add(bx(.55,.26,.5,Ml,0,0,0));
    const n=u.d.wp.length;u.d.wp.forEach(([w],i)=>{const W=WPN[w],L=.6+Math.min(.7,W.dmg*.04+(W.cl?.25:0));tor.add(mBar(.05+W.dmg*.002,L,Mk,.25,.02,(i-(n-1)/2)*.2));});g.add(tor);H=1;}
  else if(k==='ds'){g.add(cy(1.1,1.2,M,0,1.7,0));g.add(cy(.8,.5,Ml,0,2.5,0));g.add(sph(.55,m3(wreck?'#26231f':'#9fb6c8'),0,3,0,1,.7,1));for(const a of [0.5,2.6,4.7]){g.add(cy(.07,1.2,Md,Math.cos(a)*.95,.6,Math.sin(a)*.95));g.add(cy(.22,.08,Md,Math.cos(a)*.95,.04,Math.sin(a)*.95));}g.add(cy(.45,.3,m3(wreck?'#1c1a17':'#ffae3a'),0,1,0));g.scale.setScalar(1.7);H=6;}
  else if(k==='gen'){g.add(bx(1.4,.8,1.1,M,0,.4,0));g.add(bx(1.2,.12,.9,Ml,0,.86,0));g.add(cy(.17,1.1,Md,-.45,1.2,-.3));g.add(cy(.17,1.1,Md,.45,1.2,-.3));g.add(bx(.5,.35,.04,Y,0,.5,.56));g.add(sph(.12,m3('#ff7a2a'),-.45,1.8,-.3));H=2;}
  else if(k==='twr'){g.add(bx(1,.5,1,M,0,.25,0));g.add(cy(.12,2.6,Md,0,1.8,0));g.add(bx(.9,.1,.9,Ml,0,2.9,0));for(const a of [0,2.1,4.2]){g.add(mBar(.03,.7,Mk,0,3.05,0));g.children[g.children.length-1].rotation.y=a;}g.add(sph(.1,Rd,0,3.2,0));H=3.4;}
  else if(k==='com'){g.add(bx(.7,.3,.7,M,0,.15,0));for(const [x,z] of [[-.25,-.25],[.25,-.25],[-.25,.25],[.25,.25]]){const l=cy(.04,2.4,Md,x*.6,1.4,z*.6);g.add(l);}g.add(bx(.5,.06,.5,Ml,0,1.4,0));g.add(bx(.35,.06,.35,Ml,0,2.2,0));const dish=sph(.4,m3('#cfd6e2'),.2,2.6,0,1,.25,1);dish.rotation.z=.6;g.add(dish);g.add(sph(.1,Rd,0,2.75,0));H=3;}
  else{g.add(bx(.7,.5,.7,m3(wreck?'#26231f':'#6b5a3a'),-.4,.25,-.2));g.add(bx(.7,.5,.7,m3(wreck?'#26231f':'#7a6844'),.4,.25,-.1));g.add(bx(.7,.5,.7,m3(wreck?'#26231f':'#6b5a3a'),0,.25,.55));g.add(bx(.7,.5,.7,m3(wreck?'#26231f':'#7a6844'),0,.75,0));g.add(bx(.3,.3,.04,Y,0,.75,.37));H=1.2;}
  if(u.obj&&!wreck){g.add(cy(.03,1.6,Rd,0,H+.8,0));g.add(sph(.14,Rd,0,H+1.6,0));}
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});g.userData={s:1,h:H+1,torso:tor};return g;
}
{const _v3=veh3;veh3=function(u,base,wreck){return u.d.fix&&u.d.fix!=='auto'?fix3(u,base,wreck):_v3(u,base,wreck);};}
