/* ================= batalla: montaje ================= */
function enemyList(target,clan,cl){
  let keys=Object.keys(MECHS).filter(k=>!MECHS[k].custom&&mechAvail(k)&&!!MECHS[k].clan===!!clan);if(clan&&cl&&CLANPREF[cl])keys=CLANPREF[cl].filter(k=>MECHS[k]);const list=[];let tot=0,g=0;
  while(g++<200&&list.length<8){const k=pick(keys),r=rating(k);if(tot>=target*.9&&list.length>=(clan?1:2))break;if(tot+r<=target*1.2||list.length<(clan?1:2)){list.push(k);tot+=r;}}
  return list;
}
function mkUnit(id,side,mech,pilot,key,st){
  const d=MECHS[key],s=JSON.parse(JSON.stringify(st));
  if(!pilot)pilot={name:'Piloto',g:4,p:5,w:0,m:0,xp:0,sk:{}};   // red de seguridad: nunca una unidad sin piloto
  return {id,side,mech,key,d,pilot,ar:s.ar,is:s.is,gone:s.gone,crit:s.crit,ammo:s.ammo,fresh:freshState(key),heat:0,turnHeat:0,q:0,r:0,f:0,tw:0,moved:'stand',hexes:0,mpLeft:0,prone:false,shut:false,unc:false,dead:false,retired:false,done:false,dmgPhase:0,k:0};
}
/* color de los enemigos: su facción si se conoce (c.ef o clan); si no, la del dueño del planeta que atacas; si no, bandas */
function efacOf(c,cln){if(c.ef)return c.ef;if(cln&&c.cl)return c.cl;try{const o=ownerAt(c.sys,dkey());if(o&&FAC[o]&&o!=='PIR'&&o!=='IND'&&(typeof balHolds!=='function'||balHolds(o)))return o;}catch(e){}return cln?c.cl:'IS';}
function startBattle(ids,quick){
  const badP=new Set(S.mechs.filter(m=>m.pilot&&!S.warriors.some(w=>w.id===m.pilot)).map(m=>m.id));fixPilots();
  const c=S.contracts.find(x=>x.id===S.active)||null;
  const mt=MTYPES.find(t=>t.id===c.types[c.done]);
  const map=mt.urban?genCity(15,17):/^ds/.test(mt.base||'')?genMap(31,35,bioFor(S.loc,mt)):mt.big?genMap(25,29,bioFor(S.loc,mt)):genMap(15,17,bioFor(S.loc,mt)),units=[];let uid=0;
  const mine=S.mechs.filter(m=>ids.includes(m.id)&&!m.wreck&&!badP.has(m.id));
  mine.forEach(m=>units.push(mkUnit(++uid,'p',m,S.warriors.find(w=>w.id===m.pilot),m.key,m.st)));
  const sup=supUnits();sup.forEach(u=>{u.id=++uid;units.push(u);});
  const target=(mine.reduce((a,m)=>a+rating(m.key),0)+sup.reduce((a,u)=>a+kRating(u.d,u.kind),0))*DIFF[c.df].f*(mt.obj==='survive'?2:1)*(c.foe==='clan'?.5*(window.ZELL===false?1:.8):1);
  const skill=[[5,6],[4,5],[4,5],[3,4]][Math.min(3,Math.max(0,c.df+rnd(2)-(c.df>1?0:0)))];
  const cln=c.foe==='clan';const crewOf=()=>({name:cln?'Guerrero Clan':'Enemigo',g:cln?3+(c.df>=2?0:rnd(2)):clamp(skill[0]+rnd(2),2,6),p:cln?4:clamp(skill[1]+rnd(2),3,6),w:0});
  (mt.urban&&!cln?urbanForce(target,c.ef||'IS'):bioForce(target,map.biome,cln,c.cl,c.ef||(cln?c.cl:'IS'))).forEach(e=>units.push(e.kind==='veh'?mkVeh(++uid,'e',e.k,crewOf()):e.kind==='inf'?mkInf(++uid,'e',e.k,crewOf()):mkUnit(++uid,'e',null,crewOf(),e.k,freshState(e.k))));
  const place=(list,rows,f)=>{const taken=new Set();for(const u of list){let tries=0,x,y,k;do{x=1+rnd(map.W-2);y=rows[rnd(rows.length)];k=x+','+y;tries++;}while((taken.has(k)||BLD[map.t[hk(fromOff(x,y).q,fromOff(x,y).r)]])&&tries<80);taken.add(k);const h=fromOff(x,y);u.q=h.q;u.r=h.r;u.f=f;}};
  const eRows=['amb','def','cdef','dem'].includes(mt.id)||mt.gar?[3,4,5]:[0,1];
  place(units.filter(u=>u.side==='p'),[map.H-1,map.H-2],0);
  place(units.filter(u=>u.side==='e'),eRows,3);
  B={efac:efacOf(c,cln),eseed:c.id,map,units,turn:0,phase:'move',first:'p',init:{p:0,e:0},decl:[],pdecl:[],log:[],ev:[],quick:!!quick,pendingAI:false,mission:{...mt,contract:c.id},ui:{sel:null,reach:null,mode:null,tgt:null,ws:new Set(),info:null,pt:'kick'},v:{x:0,y:0,s:1},uid};
  blog(`Misión: ${mt.n} para ${c.emp}. ${mt.d}`);
  if(map.biome&&BIOMES[map.biome]&&!mt.urban)blog(`<b>Escenario: ${BIOMES[map.biome].n}.</b> ${BIOMES[map.biome].d}`);
  {const fm=formOf(c.ef||(cln?c.cl:'IS'));blog(`Formación enemiga: ${fm.n} (${units.filter(x=>x.side==='e').length} de ${fm.size} unidades).`);}
  if(!mt.urban&&BIOFORCE[map.biome]&&!cln)blog('El enemigo adapta su fuerza al terreno.');
  if(mt.urban){blog('Combate urbano: los edificios (con su factor de construcción, FC) bloquean la línea de visión y pueden destruirse a disparos; un mech que entra en un edificio lo daña y, si pesa más que su FC, lo derrumba sobre sí mismo. Toca un edificio en la fase de fuego para dispararle.');
    if(mt.obj==='dem'){const ks=Object.keys(map.bd).filter(k=>{const [qq,rr]=k.split(',').map(Number),o=toOff(qq,rr);return o.y>=3&&o.y<=8&&o.x>=3&&o.x<=11;});const cand=(ks.length?ks:Object.keys(map.bd)).sort((a,b)=>map.bd[b].cf-map.bd[a].cf);const tk=cand[rnd(Math.min(4,cand.length))];if(tk){map.bd[tk].obj=true;B.mission.tgt=tk;blog('Objetivo: derriba el edificio marcado con ★.');}}}
  B.fog=window.FOG!==false;
  if(typeof genMines==='function')genMines(B.map,mt);
  if(typeof fireInit==='function')fireInit();
  if(typeof eartInit==='function')eartInit(c,mt,cln);
  if(mt.id==='amb'){for(const u of units)if(u.side==='e'&&!u.kind&&Math.random()<.5)u.hid=true;const nh=units.filter(u=>u.hid).length;if(nh)blog(`<b class="warn">Emboscada:</b> ${nh} unidad(es) enemiga(s) esperan ocultas. Se revelan al moverse, al abrir fuego, si terminas tu movimiento a su lado o si una sonda activa las detecta.`);}
  B.clanFoe=cln;B.zell=cln&&window.ZELL!==false;B.dezgra=false;B.clanCode=c.cl||null;
  if(cln){const ne=units.filter(u=>u.side==='e').length,st=Math.floor(ne/5),rest=ne%5;
    blog(`${FAC[c.cl]?FAC[c.cl].n:'Clan'}: ${st?st+' Estrella'+(st>1?'s':''):''}${st&&rest?' y ':''}${rest?rest+' punto'+(rest>1?'s':'')+' de refuerzo':''}${B.zell?'. Aceptas el zellbrigen: duelos uno a uno.':'. Sin honor: atacarán todos a la vez.'}`);}
  battlePrep(mt,map);
  newTurn();buildBattle();if(!quick){flushReport();if(B.prep&&B.prep.length)prepModal();}
}
function endBattle(res){B.over=res;B.phase='over';updUI();draw();if(B.quick)setTimeout(()=>{if(B&&!B.reported&&B.over===res){B.reported=true;showResult(res);}},400);}

