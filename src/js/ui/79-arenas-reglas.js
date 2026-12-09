/* ================= reglas propias de cada arena de Solaris (XTRO Royal Fantasy, pp. 27-40) =================
   B.ar guarda el estado de la arena en juego. Ganchos en el motor: arInit (startArena), arCost/arBlocked/arNoJump (movimiento),
   arEnter (al entrar en una casilla), arPsr/arFallX (tiradas y caídas), arHit/arBan (puntería), arFire (inicio de fuego) y arEndPhase (fin de turno). */
const arYear=()=>(+S.era||3025)+Math.floor((S.day||0)/360);
const arId=()=>B&&B.ar&&B.ar.id;
const arD=n=>{let s=0;for(let i=0;i<n;i++)s+=d6();return s;};
const arHx=(x,y)=>{const {q,r}=fromOff(x,y);return hk(q,r);};
const arOff=k=>{const [q,r]=k.split(',').map(Number);return toOff(q,r);};
const arNm=u=>typeof ln==='function'?ln(u):'';
const arCell=(k)=>{const [q,r]=k.split(',').map(Number);return {q,r};};
function arNb(q,r){return DIRS.map(d=>({q:q+d[0],r:r+d[1]})).filter(h=>inMap(B.map,h.q,h.r));}
/* ---------- Ishiyama: el mapa no está en el PDF como casillas, así que se genera un laberinto de túneles (2×2 sub-mapas) ---------- */
SOLMAPS.ishiyama={n:["Ishiyama (arena Kurita)","Ishiyama (Kurita Arena)","Ishiyama (Kurita-Arena)"],bio:'vol',base:'mt',sub:'ro',W:28,H:16,gen:1,cells:{}};
/* Cada partida combina 4 de los 8 sub-mapas del PDF en una rejilla 2×2 (14×8 casillas cada uno). Los túneles deben conectar toda la zona
   y dejar al menos una salida en lados opuestos. Se prueban combinaciones al azar y se queda la mejor conectada. */
function arIshiTok(t){const o={t:'c',lv:0,wall:false,logo:/\*$/.test(t)};t=t.replace('*','');
  if(t==='#'){o.t='mt';o.lv=2;o.wall=true;}else if(t[0]==='w'){o.t='wa';}else if(t[0]==='-'){o.t='ro';o.lv=-(+t.slice(1));}
  else if(t[0]==='r'){o.t='ro';o.lv=+t.slice(1)||0;}else if(t[0]==='.'){o.lv=+t.slice(1)||0;}return o;}
function arIshiBuild(pick4){
  const W=28,H=16,g=[];for(let y=0;y<H;y++)g.push(new Array(W).fill(null));
  pick4.forEach((pi,i)=>{const ox=(i%2)*14,oy=(i>>1)*8;ISHI[pi].forEach((row,y)=>row.split(' ').forEach((t,x)=>{g[oy+y][ox+x]=arIshiTok(t);}));});
  return g;
}
function arIshiScore(g){
  const W=28,H=16,seen=new Set(),comps=[];
  for(let y0=0;y0<H;y0++)for(let x0=0;x0<W;x0++){const k0=x0+','+y0;if(g[y0][x0].wall||seen.has(k0))continue;
    const comp=[[x0,y0]];seen.add(k0);for(let i=0;i<comp.length;i++){const [x,y]=comp[i],c=fromOff(x,y);
      for(const d of DIRS){const n=toOff(c.q+d[0],c.r+d[1]);if(n.x<0||n.y<0||n.x>=W||n.y>=H)continue;const k=n.x+','+n.y;if(seen.has(k)||g[n.y][n.x].wall)continue;if(Math.abs(g[n.y][n.x].lv-g[y][x].lv)>1)continue;seen.add(k);comp.push([n.x,n.y]);}}
    comps.push(comp);}
  comps.sort((a,b)=>b.length-a.length);const main=comps[0]||[],ms=new Set(main.map(c=>c[0]+','+c[1]));
  const per=[0,0,0,0];main.forEach(([x,y])=>{per[(x>=14?1:0)+(y>=8?2:0)]++;});
  const L=main.filter(c=>c[0]<=1&&!g[c[1]][c[0]].wall&&g[c[1]][c[0]].lv>=0&&g[c[1]][c[0]].t!=='wa'),R=main.filter(c=>c[0]>=26&&g[c[1]][c[0]].lv>=0&&g[c[1]][c[0]].t!=='wa');
  return {size:main.length,min:Math.min(...per),L,R,ok:per.every(n=>n>=14)&&L.length&&R.length};
}
function arGenMap(id){
  if(id==='factory')return arFactoryMap(id);
  let best=null;
  for(let i=0;i<400;i++){const idx=[0,1,2,3,4,5,6,7].sort(()=>Math.random()-.5).slice(0,4),g=arIshiBuild(idx),sc=arIshiScore(g);
    if(sc.ok&&(!best||sc.size>best.sc.size||(i>40&&sc.size>=best.sc.size*.9)&&Math.random()<.3)){best={g,sc,idx};if(i>200)break;}}
  if(!best){const idx=[0,1,2,3],g=arIshiBuild(idx);best={g,sc:arIshiScore(g),idx};}
  const W=28,H=16,M={W,H,t:{},bd:{},lv:{},biome:'vol',arena:id,wall:{},logo:[],sub:best.idx.slice()};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=arHx(x,y),c=best.g[y][x];M.t[k]=c.t;if(c.lv)M.lv[k]=c.lv;if(c.wall)M.wall[k]=1;else if(c.logo)M.logo.push(k);}
  const L=best.sc.L,R=best.sc.R;
  M.exits=[L.length?L[Math.random()*L.length|0]:[0,8],R.length?R[Math.random()*R.length|0]:[27,8]];
  return M;
}
/* ---------- salidas: esquinas, alcobas o bordes según la arena ---------- */
function arReach(M,sx,sy){
  const s=fromOff(sx,sy),seen=new Set([hk(s.q,s.r)]),qq=[s];
  while(qq.length){const c=qq.pop();for(const d of DIRS){const n={q:c.q+d[0],r:c.r+d[1]},o=toOff(n.q,n.r),k=hk(n.q,n.r);
    if(o.x<0||o.y<0||o.x>=M.W||o.y>=M.H||seen.has(k))continue;const t=M.t[k]||'c';if(/^b/.test(t)||M.wall&&M.wall[k]||t==='mt')continue;
    if(Math.abs((M.lv[k]||0)-(M.lv[hk(c.q,c.r)]||0))>1)continue;seen.add(k);qq.push(n);}}
  return seen;
}
function arStarts(M){
  const id=M.arena,pass=(x,y)=>{const k=arHx(x,y),t=M.t[k];return !/^b/.test(t||'')&&t!=='la'&&t!=='mt'&&t!=='wa'&&(M.lv[k]||0)>=0&&!(M.wall&&M.wall[k]);};
  const near=(cx,cy,R)=>{const c=fromOff(cx,cy),o=[];for(let x=0;x<M.W;x++)for(let y=0;y<M.H;y++){const h=fromOff(x,y),d=hdist(c,h);if(d<=R&&pass(x,y))o.push([x,y,d]);}return o.sort((a,b)=>a[2]-b[2]||Math.random()-.5).map(a=>[a[0],a[1]]);};
  let A=null,Z=null;
  if(id==='ishiyama'){A=near(M.exits[0][0],M.exits[0][1],2);Z=near(M.exits[1][0],M.exits[1][1],2);}
  else if(['boreal','hartford','kingmt','mudpit','pool'].includes(id)){const d=Math.random()<.5;const c=[[0,0],[M.W-1,0],[0,M.H-1],[M.W-1,M.H-1]];A=near(...(d?c[2]:c[3]),2);Z=near(...(d?c[1]:c[0]),2);}
  else if(id==='factory'){const pr=pick(arYear()>=3085?M.pairs.filter(p=>p[2]==='B'):M.pairs);A=near(pr[0][0],pr[0][1],0);Z=near(pr[1][0],pr[1][1],0);M.pairName=pr[2];}
  else if(id==='scrapyard'){A=near(M.W-2,M.H-3,1);Z=near(M.W-2,2,1);}
  else if(id==='jungle'){const x=2+Math.random()*(M.W-4)|0,x2=2+Math.random()*(M.W-4)|0;A=near(x,M.H-2,3);Z=near(x2,1,3);}
  if(!A||!Z||!A.length||!Z.length)return null;
  if(id==='factory')return [A[0],Z[0]];
  for(const a of A.slice(0,10)){const rs=arReach(M,a[0],a[1]);for(const z of Z.slice(0,10)){if(rs.has(arHx(z[0],z[1])))return [a,z];}}
  return null;
}
/* ---------- estado y preparación ---------- */
const AR_CFG={
  ishiyama:{nom:'logo',nojump:1,obs:1},
  jungle:{nom:'free',falls:1},
  hartford:{nom:'free'},
  scrapyard:{nom:'free',obs:1},
  kingmt:{vb:1},
  coliseum:{walls:1},
  mudpit:{mud:1},
  factory:{},
  pool:{pool:1},
  boreal:{}
};
function arInit(){
  const M=B.map,id=M.arena;if(!id){B.ar=null;return;}
  const cf=AR_CFG[id]||{},y=arYear();B.ar={id,y,cf,t:{},obs:{},nom:new Set(),turrets:[],bog:{},vb:{},dyn:{}};
  const A=B.ar,free=[];const c0=S.contracts.find(x=>x.id===S.active);A.op=(c0&&c0.arena&&c0.arena.op)||{};
  for(const [k,t] of Object.entries(M.t)){if(/^b/.test(t)||t==='mt'||t==='wa'||t==='la'||(M.wall&&M.wall[k])||(M.lv[k]||0)<0||t==='sw'&&id!=='jungle')continue;
    const o=arOff(k);if(o.y<1||o.y>M.H-2||o.x<1||o.x>M.W-2)continue;free.push(k);}
  const taken=new Set(B.units.map(u=>hk(u.q,u.r)));
  const nom=n=>{const f=free.filter(k=>!taken.has(k)&&!B.units.some(u=>hdist(u,arCell(k))<=3));for(let i=0;i<n&&f.length;i++)A.nom.add(f.splice(Math.random()*f.length|0,1)[0]);};
  if(id==='ishiyama'){M.logo.forEach(k=>A.nom.add(k));blog(`<i>Ishiyama: sub-mapas ${M.sub.map(i=>i+1).join('-')} del PDF combinados al azar. Los hexágonos con el logo Kurita pueden estar obstruidos, minados o tener foso. No se puede saltar en los túneles.</i>`);}
  else if(id==='jungle'){nom(arD(2));blog(`<i>Jungla: ${A.nom.size} hexágonos con posibles minas o fosos ocultos.${y>=3082?' Ruinas del techo derrumbado esparcidas.':''}</i>`);
    A.falls=[arHx(4,9),arHx(4,12)];
    if(y>=3082){const n=arD(2)+arD(2);for(let i=0;i<n&&free.length;i++){const k=free.splice(Math.random()*free.length|0,1)[0];if(A.nom.has(k)||taken.has(k))continue;const o=arOff(k);if(o.x<3||o.y<3||o.x>M.W-4||o.y>M.H-4)continue;const h=Math.ceil(d6()/2);M.lv[k]=(M.lv[k]||0)+h;M.t[k]='ru';M.bd[k]={cf:arD(3)*10,max:0};M.bd[k].max=M.bd[k].cf;A.dyn[k]={wreck:h};}}}
  else if(id==='hartford'){nom(arD(2));blog(`<i>Hartford Gardens: ${A.nom.size} hexágonos con posibles minas, torretas o arenas movedizas.</i>`);}
  else if(id==='scrapyard'){nom(arD(2));blog(`<i>Scrapyard: ${A.nom.size} hexágonos con posibles escombros o pozos de ácido.</i>`);}
  else if(id==='kingmt'){const n=d6();for(let i=0;i<n&&free.length;i++){const k=free.splice(Math.random()*free.length|0,1)[0];if((M.lv[k]||0)>0)A.vb[k]=d6()*10;}blog(`<i>King of the Mountain: ${Object.keys(A.vb).length} campos de vibrobombas.</i>`);}
  else if(id==='coliseum')arColiseumInit();
  else if(id==='mudpit'){A.flood=new Set();if(A.op.flood){const a=d6()-2,b=d6()-2,m=Math.max(a,b);if(m>=1){const lv=Object.values(M.lv),mn=Math.min(0,...lv);for(const k of Object.keys(M.t)){if((M.lv[k]||0)<mn+m&&!/^b/.test(M.t[k])){A.flood.add(k);M.t[k]='wa';}}A.water=m;blog(`<i>Mud Pit inundado: los ${m} niveles más bajos están bajo el agua (sin barro ahí).</i>`);}else blog('<i>Mud Pit: hoy el fondo está seco.</i>');}}
  else if(id==='pool'){A.water=y>=3089?(A.op.water||6):5;A.jets=!!A.op.jets&&A.water>=3&&y>=3089;blog(`<i>The Pool: ${y>=3089?'rehecha tras la Yihad, ':''}${A.water} niveles de agua${A.jets?' con corrientes (+1 PM, +2 al pilotaje)':''}. ${y>=3089?'Suelo estable.':'Cada hexágono cuesta 5 PM y exige tirada de pilotaje.'}</i>`);}
  else if(id==='factory'){arFactoryInit();}
  if(A.op.shrink&&id==='jungle'){A.bnd={l:0,r:M.W-1};A.warn=0;blog('<i>Jungla: campo de batalla reducible; si suena la alarma tienes 2 turnos para meterte en los nuevos límites.</i>');}
  if(A.op.crowd){A.lose={p:0,e:0};A.cw={p:{ini:0,tg:0},e:{ini:0,tg:0}};blog('<i>Participación del público activada: sus reacciones modifican la iniciativa y la puntería.</i>');}
  if(A.op.paul&&id==='ishiyama'&&y>=3080)arPaul();
  A.stand=!!(B.units.every(u=>!(u.d&&u.d.j)));
  arSee();
}
const arNoJump=()=>!!(B&&B.ar&&B.ar.cf.nojump);
const arBlocked=(q,r)=>{if(!B||!B.ar)return false;const k=hk(q,r),M=B.map;if(M.t[k]==='vd')return true;if(M.elevAt&&M.elevAt[k]&&!arElevHere(k))return true;return !!(M.wall&&M.wall[k])||(M.arena&&isBld(M.t[k])&&!(B.ar.dyn[k]&&B.ar.dyn[k].cw));};
function arCost(u,s,nq,nr,cost){
  const A=B.ar;if(!A||cost>=99)return cost;const M=B.map,k=hk(nq,nr);
  if(arBlocked(nq,nr))return 99;
  if(A.bog[u.id]&&!(nq===u.q&&nr===u.r))return 99;
  if(A.id==='kingmt'){if(lvlAt(M,nq,nr)!==lvlAt(M,s.q,s.r))cost+=1;}
  else if(A.id==='mudpit'){if(!(A.flood&&A.flood.has(k)))cost+=1;}
  else if(A.id==='pool'){cost=A.y<3089?5:(A.water>0?2+(A.jets?1:0):1);}
  else if(A.dyn[k]&&A.dyn[k].wreck)cost+=2;
  else if(A.t[k]==='quick')cost=Math.max(cost,4);
  return cost;
}
/* tirada de pilotaje: el barro suma +1 */
const arPsr=u=>{const A=B&&B.ar;if(!A)return 0;let m=0;if(A.id==='mudpit'&&!(A.flood&&A.flood.has(hk(u.q,u.r))))m+=1;if(A.jets)m+=2;if(A.cw&&A.cw[u.side])m+=A.cw[u.side].tg;return m;};
const arTunnel=(u)=>{if(!B||!B.ar||B.ar.id!=='ishiyama')return false;const M=B.map;let n=0;for(const d of DIRS){const q=u.q+d[0],r=u.r+d[1];if(!inMap(M,q,r)||(M.wall&&M.wall[hk(q,r)]))n++;}return n>=4;};
const arFallX=u=>{const A=B&&B.ar;if(!A)return 0;if(A.id==='ishiyama'&&arTunnel(u)){blog(`${arNm(u)} cae contra la pared del túnel: +${Math.ceil(u.d.t/10)} de daño.`);return Math.ceil(u.d.t/10);}return 0;};
/* daño en grupos de 5 a las piernas (ácido, minas) */
function arLegs(u,dmg,why){let n=dmg;blog(`${arNm(u)}: ${dmg} de daño por ${why} en las piernas.`);while(n>0&&isAlive(u)){const g=Math.min(5,n);applyDmgTracked(u,pick(['LL','RL']),false,g);n-=g;}}
function arMine(u,pts){blog(`<b class="bad">¡Campo de minas!</b> ${arNm(u)} recibe ${pts} puntos.`);let n=pts;while(n>0&&isAlive(u)){const g=Math.min(5,n);applyDmgTracked(u,pick(['LL','RL']),false,g);n-=g;}}
/* ---------- visibilidad: obstrucciones (Ishiyama, Scrapyard) ---------- */
function arSee(){
  const A=B.ar;if(!A||!A.cf.obs)return;const M=B.map;
  for(const k of A.nom){if(A.obs[k]!==undefined)continue;const c=arCell(k);
    if(!B.units.some(u=>isAlive(u)&&hdist(u,c)<=14&&!losInfo(u,{q:c.q,r:c.r,kind:1}).block))continue;
    const r=d6();A.obs[k]=(r===1||r===6)?1:0;
    if(A.obs[k]){const deb=A.id==='scrapyard';M.t[k]=deb?'bx':'mt';M.lv[k]=2;if(deb){M.bd[k]={cf:65,max:65};A.dyn[k]={deb:1};}else M.wall[k]=1;blog(`<b class="bad">${deb?'Escombros caídos bloquean':'Derrumbe: queda obstruido'}</b> un hexágono a la vista.`);}
  }
}
/* ---------- al entrar en una casilla ---------- */
function arEnter(u,final){
  const A=B.ar;if(!A||u.dead)return false;const M=B.map,k=hk(u.q,u.r);let stop=false;
  arSee();
  /* hexágono nominado: tirada de 1D6 la primera vez que alguien entra */
  if(A.nom.has(k)&&A.t[k]===undefined&&!(A.obs[k]===1)){
    const r=d6(),y=A.y;
    if(A.id==='ishiyama'){
      const mine=y>=3071?r<=2:r===1,pit=y>=3071?r>=5:r===6,rock=y>=3071&&r===3;
      if(mine){A.t[k]='mine';arMine(u,10);}else if(pit){A.t[k]='pit';blog(`<b class="bad">¡Foso de 2 niveles!</b> ${arNm(u)} tira pilotaje +3.`);u.fm=2;if(!psr(u,3,'foso')){stop=true;}else u.fm=1;}
      else if(rock){A.t[k]='rock';blog(`<b class="bad">¡Desprendimiento!</b> 15 puntos sobre ${arNm(u)}.`);for(let i=0;i<3&&isAlive(u);i++)hitAt(u,'front',5,true);}
      else{A.t[k]='clear';}
    }else if(A.id==='jungle'){
      if(r===1||r===6){A.t[k]='mine';arMine(u,10);}else if(r===2||r===5){A.t[k]='pit';blog(`<b class="bad">¡Foso de 2 niveles!</b> ${arNm(u)} tira pilotaje +3.`);u.fm=2;if(!psr(u,3,'foso'))stop=true;else u.fm=1;}else A.t[k]='clear';
    }else if(A.id==='hartford'){
      const post=y>=3086;
      if(r<=2){A.t[k]='mine';arMine(u,post?10:7);}
      else if(r<=4){A.t[k]='clear';const adj=arNb(u.q,u.r).filter(h=>!unitAt(h.q,h.r)&&!isBld(M.t[hk(h.q,h.r)])&&M.t[hk(h.q,h.r)]!=='wa');
        if(adj.length){const h=pick(adj),hh=hk(h.q,h.r),laser=r===3;M.t[hh]='bl';M.bd[hh]={cf:post?16:8,max:post?16:8};A.dyn[hh]={turret:laser?'laser':'srm',ammo:laser?99:(post?15:1),post};A.turrets.push(hh);
          blog(`<b class="bad">¡Torreta ${laser?(post?'de láser ER':'de láser pequeño'):(post?'Streak SRM 6':'de SRM-4 de un solo uso')} descubierta!</b>`);}}
      else if(r===5){A.t[k]='quick';blog(`<b class="bad">¡Arenas movedizas!</b> ${arNm(u)} tira pilotaje +3.`);if(!psr(u,3,'arenas movedizas')){A.bog[u.id]=1;u.quick=1;stop=true;blog(`${arNm(u)} queda atrapado.`);}}
      else A.t[k]='clear';
    }else if(A.id==='scrapyard'){
      if(r===1||r===6){A.t[k]='acid';blog(`<b class="bad">¡Pozo de ácido!</b> ${arNm(u)} tira pilotaje +3 para no caer dentro.`);const ok=psr(u,3,'ácido');arAcid(u,!ok);}else A.t[k]='clear';
    }
  }
  /* efectos permanentes del terreno */
  if(A.id==='scrapyard'&&M.t[k]==='la'&&u.__acidK!==k){u.__acidK=k;arAcid(u,false);}
  if(A.id==='jungle'&&A.falls&&A.falls.includes(k)){blog(`${arNm(u)} atraviesa la cascada: tirada de pilotaje.`);u.fm=.5;if(!psr(u,0,'cascada'))stop=true;u.fm=1;}
  if(A.id==='mudpit'&&isAlive(u)&&!u.prone&&!A.bog[u.id]&&!(A.flood&&A.flood.has(k))){const need=u.pilot.p+psrMod(u),roll=r2();blogl(`${arNm(u)}: tirada contra hundirse en el barro ${roll} (necesita ${need}).`);if(roll<need){A.bog[u.id]=1;stop=true;blog(`${arNm(u)} se queda atascado en el barro.`);}}
  if(A.id==='pool'&&isAlive(u)&&!u.prone&&(A.y<3089||A.jets)){if(!psr(u,0,A.jets?'corriente':'fondo de escombros'))stop=true;}
  if(A.id==='kingmt'&&A.vb[k]!=null&&u.d.t>=A.vb[k]){blog(`<b class="bad">¡Vibrobomba!</b> ${arNm(u)} (${u.d.t} t) supera su umbral de ${A.vb[k]} t.`);arMine(u,10);delete A.vb[k];}
  if(A.id==='kingmt'&&A.y>=3097&&isAlive(u)&&!u.prone&&lvlAt(M,u.q,u.r)>=5&&(u.moved==='run'||u.moved==='jump'||u.mpUsed>walkMP(u)))arRock(u);
  if(A.dyn[k]&&A.dyn[k].wreck&&isAlive(u)&&!u.prone){if(!psr(u,1,'ruinas'))stop=true;}
  if(B.map.pit&&B.map.pit[k]&&isAlive(u)){if(u.moved==='jump'&&!final){}arDrop(u,B.map.pit[k],'foso');stop=true;}
  { const e=arElevOf(k);if(e&&!e.el.off&&isAlive(u))e.el.at=e.i; }
  if(A.bridge&&A.bridge.has(k)&&A.y>=3086&&isAlive(u)&&!u.prone&&(u.moved==='run'||u.moved==='jump'||(u.mpUsed||0)>walkMP(u))){const need=u.pilot.p+psrMod(u)+1,roll=r2();blogl(`${arNm(u)}: el puente se agita (${roll} contra ${need}).`);if(roll<need){if(need-roll>3){const c=arCell(k),h=zproj(B.map,c.q,c.r),w=fromOff(0,0);arDrop(u,hk(h.q,h.r),'cae del puente');}else fall(u,'puente');stop=true;}}
  if(isAlive(u)&&u.prone)stop=true;
  if(A.id==='mudpit'&&u.prone&&B.map.lv[k]!=null)arSlide(u);
  return stop;
}
/* ácido: calor 3 por localización expuesta y 4D6 a las piernas; si cae, 4D6 más en cada localización expuesta */
function arAcid(u,fell){
  const exp=fell?8:2;u.turnHeat+=Math.min(15,exp*3);blog(`${arNm(u)} se baña en ácido: +${Math.min(15,exp*3)} de calor.`);
  arLegs(u,arD(4),'ácido');
  if(fell&&isAlive(u)){for(const l of ['LL','RL','LA','RA']){if(!isAlive(u))break;let n=arD(4);while(n>0&&isAlive(u)){const g=Math.min(5,n);applyDmgTracked(u,l,false,g);n-=g;}}blog(`${arNm(u)}: el ácido corroe las localizaciones expuestas.`);}
}
/* deslizamiento en la montaña: tirada +2 al acabar a nivel 5+ corriendo o saltando; si falla, cae y resbala por la pendiente */
function arRock(u){
  const M=B.map;blog(`<b class="bad">¡Desprendimientos!</b> ${arNm(u)} acaba su movimiento en lo alto: tirada de pilotaje +2.`);
  if(psr(u,2,'desprendimiento')||!isAlive(u))return;
  let cur={q:u.q,r:u.r},g=0;
  while(g++<8){const d=DIRS[u.f%6],n={q:cur.q+d[0],r:cur.r+d[1]};if(!inMap(M,n.q,n.r))break;
    const l0=lvlAt(M,cur.q,cur.r),l1=lvlAt(M,n.q,n.r);if(l1>=l0&&g>1)break;if(unitAt(n.q,n.r)&&unitAt(n.q,n.r)!==u)break;
    u.q=n.q;u.r=n.r;cur=n;const drop=Math.max(0,l0-l1);
    if(drop>0){const dm=Math.ceil(u.d.t/10)*(drop+1);blog(`${arNm(u)} resbala ${drop} nivel(es): ${dm} de daño.`);let x=dm;while(x>0&&isAlive(u)){const gg=Math.min(5,x);hitAt(u,'front',gg,true);x-=gg;}}
    if(M.t[hk(n.q,n.r)]==='wa'){blog(`${arNm(u)} cae al foso tóxico.`);break;}
    if(!isAlive(u)||psr(u,l1,'frenar el deslizamiento'))break;
  }
}
/* barro: al caer en una casilla con curva de nivel, segunda tirada; si falla resbala hacia el centro */
function arSlide(u){
  const M=B.map;if(psr(u,0,'resbalón en el barro')||!isAlive(u))return;
  const c=fromOff(M.W>>1,M.H>>1);let best=null,bd=99;for(const h of arNb(u.q,u.r)){const d=hdist(h,c);if(d<bd&&!unitAt(h.q,h.r)&&lvlAt(M,h.q,h.r)<=lvlAt(M,u.q,u.r)){bd=d;best=h;}}
  if(best){const drop=Math.max(0,lvlAt(M,u.q,u.r)-lvlAt(M,best.q,best.r));u.q=best.q;u.r=best.r;blog(`${arNm(u)} resbala una casilla hacia el centro${drop?` (${drop} nivel/es)`:''}.`);if(drop){let x=Math.ceil(u.d.t/10)*drop;while(x>0&&isAlive(u)){const g=Math.min(5,x);hitAt(u,'front',g,true);x-=g;}}B.ar.bog[u.id]=1;u.done=true;}
}
/* ---------- puntería: cascada y barro ---------- */
function arHit(a,t,parts,w){
  const A=B.ar;if(!A)return;
  if(A.falls){const fa=A.falls.includes(hk(a.q,a.r)),ft=A.falls.includes(hk(t.q,t.r));if(fa)parts.push(['Atacante bajo la cascada',3]);if(ft)parts.push(['Objetivo bajo la cascada',2]);}
  if(A.bog[t.id])parts.push(['Objetivo atascado',-2]);
  if(A.cw&&A.cw[a.side]&&A.cw[a.side].tg)parts.push(['Público',A.cw[a.side].tg]);
  if(A.dark)parts.push(['Luces apagadas (noche sin luna)',2]);
}
const arBan=(a,w)=>{const A=B&&B.ar;if(!A||!A.falls||!A.falls.includes(hk(a.q,a.r)))return false;return !!(w&&w.am);};
/* ---------- torretas de Hartford: disparan primero en la fase de fuego ---------- */
function arFire(){
  const A=B.ar;if(!A)return;const M=B.map;
  arWake();arAudience();if(A.fires)for(const k of A.fires)for(const u of B.units)if(isAlive(u)&&hk(u.q,u.r)===k&&!u.kind){u.turnHeat+=5;blog(`${arNm(u)} está en un hexágono en llamas: +5 de calor.`);}
  for(const hh of A.turrets.slice()){const bd=M.bd[hh],dy=A.dyn[hh];if(!bd||bd.cf<=0||!dy||dy.ammo<=0)continue;
    const c=arCell(hh),tg=B.units.filter(u=>isAlive(u)&&hdist(u,c)<=6).sort((x,y)=>hdist(x,c)-hdist(y,c)||Math.random()-.5)[0];if(!tg)continue;
    const g=dy.post?4:5,R=hdist(tg,c),need=g+(R>3?2:0)+(tmm(tg.hexes||0)),roll=r2();
    blog(`Torreta ${dy.turret==='laser'?'láser':'SRM'}: tira ${roll} contra ${need} sobre ${arNm(tg)}.`);dy.ammo--;
    if(roll<need)continue;
    if(dy.turret==='laser'){const dm=dy.post?7:3;blog(`<b class="bad">Impacto de la torreta: ${dm} puntos.</b>`);hitAt(tg,'front',dm,true);}
    else{const n=dy.post?6:[0,0,1,2,2,2,2,3,3,3,3,4,4][r2()];blog(`<b class="bad">Impacto de la torreta: ${n} misiles.</b>`);let x=n*2;while(x>0&&isAlive(tg)){const gg=Math.min(5,x);hitAt(tg,'front',gg,true);x-=gg;}}
  }
}
/* ---------- fin de turno ---------- */
function arEndPhase(){
  const A=B.ar;if(!A)return;const M=B.map;
  for(const u of B.units){if(!isAlive(u))continue;
    if(A.bog[u.id]){
      const need=u.quick?3:0;if(u.quick){blog(`${arNm(u)} intenta salir de las arenas movedizas (+${need+3}).`);}
      if(!u.prone&&psr(u,need+(u.quick?3:0),'liberarse')){delete A.bog[u.id];u.quick=0;blog(`${arNm(u)} se libera.`);}
    }
  }
  if(A.cf.walls)arWalls();
  if(A.id==='factory')arElevators();
  arCrowd();arShrink();
  arSee();
}
/* ---------- Coliseo de Steiner: muros y pilonas que suben y bajan ---------- */
function arColiseumInit(){
  const A=B.ar,M=B.map,W=M.W,H=M.H;A.grp={w:{1:[],2:[],3:[],4:[],5:[],6:[]},p:{1:[],2:[],3:[],4:[],5:[],6:[]}};
  const seg=(a,b,out)=>{const A1=fromOff(a[0],a[1]),B1=fromOff(b[0],b[1]),ln2=[A1,...hexLine(A1,B1),B1];for(const h of ln2){const k=hk(h.q,h.r),o=toOff(h.q,h.r);if(o.x>=1&&o.y>=1&&o.x<W-1&&o.y<H-1&&!out.includes(k))out.push(k);}};
  const mx=W>>1,my=H>>1,o=Math.max(2,W>>3);
  seg([2,2],[mx-2,my-1],A.grp.w[1]);seg([W-3,2],[mx+2,my-1],A.grp.w[2]);seg([2,H-3],[mx-2,my+1],A.grp.w[3]);seg([W-3,H-3],[mx+2,my+1],A.grp.w[4]);
  seg([mx-3,3],[mx+3,3],A.grp.w[5]);seg([mx-3,H-4],[mx+3,H-4],A.grp.w[6]);
  const pc=[[mx,my],[3,my],[W-4,my],[mx,2],[mx,H-3],[mx-4,my-4]];pc.forEach((c,i)=>{const h=fromOff(c[0],c[1]);A.grp.p[i+1].push(hk(h.q,h.r));for(const n of arNb(h.q,h.r).slice(0,2))A.grp.p[i+1].push(hk(n.q,n.r));});
  const st=B.units.map(u=>hk(u.q,u.r));for(const g of [A.grp.w,A.grp.p])for(const n in g)g[n]=g[n].filter(k=>!st.includes(k));
  A.h=B.units.some(u=>u.d&&u.d.j)?3:2;A.up={w:{},p:{}};
  const w1=d6(),w2=d6(),p1=d6(),p2=d6();A.chaos=Math.random()<.3;
  arSetWalls(w1!==w2?[w1,w2]:[],p1!==p2?[p1,p2]:[],true);
  blog(`<i>Coliseo de Steiner: ${A.chaos?'modo caos. ':''}muros y pilonas suben y bajan cada turno; los elevados bloquean el movimiento y la línea de visión (${A.h} niveles).</i>`);
}
function arRaise(k,h,cf){const M=B.map;if(h>0){M.lv[k]=h;if(M.t[k]!=='ru'){M.t[k]='bx';M.bd[k]={cf,max:cf};}B.ar.dyn[k]={cw:1,h,cf};}else{if(M.t[k]==='bx'||M.t[k]==='bl')M.t[k]='c';delete M.bd[k];M.lv[k]=0;delete B.ar.dyn[k];}}
function arSetWalls(wl,pl,init){
  const A=B.ar,M=B.map,rising=(set,kind,cf)=>{const want=new Set();
    for(const n of set){for(const k of (A.grp[kind][n]||[])){const h=A.chaos?Math.floor(d6()/2):A.h;want.add(k);if(M.t[k]==='ru')continue;if(h>0)arRaise(k,h,cf);else want.delete(k);}}
    return want;};
  const prev=[...Object.keys(A.dyn).filter(k=>A.dyn[k].cw)];
  const wset=rising(wl,'w',100),pset=rising(pl,'p',50),keep=new Set([...wset,...pset]);
  for(const k of prev){if(!keep.has(k)){const u=B.units.find(x=>isAlive(x)&&hk(x.q,x.r)===k);if(u&&!init){blog(`${arNm(u)} está sobre una sección que baja: tirada de pilotaje.`);psr(u,0,'muro que baja');}arRaise(k,0);}}
  if(!init)blog(`<i>Coliseo: suben los muros ${wl.join(', ')||'—'} y las pilonas ${pl.join(', ')||'—'}.</i>`);
  /* unidades encima de lo que sube */
  for(const k of keep){const u=B.units.find(x=>isAlive(x)&&hk(x.q,x.r)===k&&!init);if(!u)continue;const isP=pset.has(k);
    if(isP){blog(`${arNm(u)} estaba en una pilona que sube: cae a un hexágono adyacente.`);const adj=arNb(u.q,u.r).filter(h=>!unitAt(h.q,h.r)&&!A.dyn[hk(h.q,h.r)]);if(adj.length){const h=pick(adj);u.q=h.q;u.r=h.r;}fall(u,'pilona');}
    else{blog(`${arNm(u)} está sobre un muro que sube: tirada de pilotaje.`);if(!psr(u,0,'muro que sube')){const adj=arNb(u.q,u.r).filter(h=>!unitAt(h.q,h.r)&&!A.dyn[hk(h.q,h.r)]);if(adj.length&&(M.lv[k]||0)>1){const h=pick(adj);u.q=h.q;u.r=h.r;}}}}
}
function arWalls(){
  const A=B.ar,n=A.chaos?3:1,roll=k=>{const a=[];for(let i=0;i<n*2;i++)a.push(d6());const c={};a.forEach(v=>c[v]=(c[v]||0)+1);return Object.keys(c).filter(v=>c[v]===1).map(Number);};
  if(A.lock)return;
  arSetWalls(roll('w'),roll('p'),false);
}

/* ---------- opciones aceptadas antes del combate ---------- */
function arOp(mp){const r=Math.random,y=arYear();return {crowd:r()<.5,paul:mp==='ishiyama'&&y>=3080&&r()<.4,shrink:mp==='jungle'&&r()<.5,jets:mp==='pool'&&y>=3089&&r()<.5,water:mp==='pool'&&y>=3089?1+(r()*6|0):0,flood:mp==='mudpit'&&r()<.5};}
function arOpTxt(op){if(!op)return '';const a=[];if(op.crowd)a.push('público');if(op.paul)a.push('Paul el Minotauro');if(op.shrink)a.push('campo reducible');if(op.jets)a.push('corrientes');if(op.flood)a.push('inundación');return a.length?` · <span class="chip">${a.join(', ')}</span>`:'';}
/* ---------- participación del público (regla opcional, p. 22) ---------- */
const arInitMod=side=>{const A=B&&B.ar;return A&&A.cw&&A.cw[side]?A.cw[side].ini:0;};
function arCrowd(){
  const A=B.ar;if(!A||!A.cw)return;const pts={p:0,e:0},dm={p:0,e:0};
  for(const u of B.units)if(u.side in dm)dm[u.side]+=u.dmgPhase||0;
  pts.p+=Math.floor(dm.e/20)-Math.floor(dm.p/20);pts.e+=Math.floor(dm.p/20)-Math.floor(dm.e/20);
  for(const u of B.units)if(u.hdT===B.turn&&u.side in pts){pts[u.side]-=1;pts[u.side==='p'?'e':'p']+=1;}
  A.lose.p=B.first==='p'?A.lose.p+1:0;A.lose.e=B.first==='e'?A.lose.e+1:0;
  for(const s of ['p','e']){const o=s==='p'?'e':'p';if(A.lose[s]>=3)pts[s]-=1;if(A.lose[o]>=3)pts[s]+=1;}
  A.cr={};
  for(const s of ['p','e']){const r=r2()+pts[s];A.cr[s]=r;A.cw[s]=r>=12?{ini:2,tg:-1}:r>=9?{ini:1,tg:0}:r<=1?{ini:-2,tg:1}:r<=4?{ini:-1,tg:0}:{ini:0,tg:0};}
  const txt=s=>{const w=A.cw[s];return w.ini>0?'a favor':w.ini<0?'en contra':'indiferente';};
  blog(`<i>Público: ${pts.p>=0?'+':''}${pts.p} puntos para ti (${txt('p')}), ${pts.e>=0?'+':''}${pts.e} para el rival (${txt('e')}).</i>`);
}
/* torretas del techo del Coliseo («¿De qué lado están?», tras 3095): atacan a quien el público desprecia, desde el turno 3 */
function arAudience(){
  const A=B.ar;if(A.id!=='coliseum'||!A.cr||!A.cw||A.y<3095||B.turn<3)return;
  for(const s of ['p','e']){if(A.cr[s]>5)continue;const tg=B.units.filter(u=>u.side===s&&isAlive(u)).sort((a,b)=>b.d.t-a.d.t)[0];if(!tg)continue;
    const need=4+tmm(tg.hexes||0),roll=r2();blog(`<b class="bad">Torreta del público</b> contra ${arNm(tg)}: ${roll} (necesita ${need}).`);if(roll<need)continue;
    const n=[0,0,1,2,2,3,3,4,4,5,5,6,6][r2()];let x=n*2;blog(`Impactan ${n} misiles Narc.`);while(x>0&&isAlive(tg)){const g=Math.min(5,x);hitAt(tg,'front',g,true);x-=g;}}
}
/* ---------- Jungla: el campo se reduce ---------- */
function arShrink(){
  const A=B.ar;if(!A||!A.bnd)return;const W=B.map.W;
  if(A.warn>0){A.warn--;if(A.warn>0){blog(`<b class="bad">Alarma: los límites se cierran en ${A.warn} turno(s).</b>`);return;}
    const st=Math.max(1,Math.round(W/8));let l=A.bnd.l+st,r=A.bnd.r-st;if(r-l+1<W/4){const m=(A.bnd.l+A.bnd.r)/2;l=Math.round(m-W/8);r=Math.round(m+W/8);}
    A.bnd={l,r};blog(`<b class="bad">Los límites se cierran: sólo vale entre las columnas ${l+1} y ${r+1}.</b>`);
    for(const u of B.units){if(!isAlive(u)||u.side==='n')continue;const o=toOff(u.q,u.r);if(o.x<l||o.x>r){u.dead=true;blog(`${arNm(u)} queda fuera de los límites: pierde por incomparecencia.`);}}
    return;}
  if(A.bnd.r-A.bnd.l+1>W/4+1&&r2()>=9){A.warn=2;blog('<b class="bad">Suena la alarma: los límites se reducirán dentro de 2 turnos.</b>');}
}
/* ---------- Paul el Minotauro (Ishiyama, tras 3080): un mech hostil a todos, una clase más pesado ---------- */
function arPaul(){
  const A=B.ar,M=B.map,mx=Math.max(...B.units.map(u=>u.d.t)),rng=mx<=35?[40,55]:mx<=55?[60,75]:[80,100];
  const keys=Object.keys(MECHS).filter(k=>{const d=MECHS[k];return !d.clan&&d.t>=rng[0]&&d.t<=rng[1];});if(!keys.length)return;
  const key=pick(keys),u=mkUnit(3,'n',null,{name:'Paul',g:2,p:2,w:0},key,freshState(key));
  const st=B.units[0],rs=arReach(M,toOff(st.q,st.r).x,toOff(st.q,st.r).y);
  let cands=[...rs].map(arCell).filter(h=>B.units.every(o=>hdist(o,h)>=14)&&!isBld(M.t[hk(h.q,h.r)])&&M.t[hk(h.q,h.r)]!=='wa'&&(M.lv[hk(h.q,h.r)]||0)>=0);
  if(!cands.length)cands=[...rs].map(arCell).filter(h=>B.units.every(o=>hdist(o,h)>=8));
  if(!cands.length)return;const h=pick(cands);u.q=h.q;u.r=h.r;u.f=Math.random()*6|0;u.dormant=Math.random()<.5;u.ai=true;u.paul=true;
  B.units.push(u);blog(`<i>Paul el Samurai Minotauro merodea por los túneles: ${MECHS[key].n} ${MECHS[key].v} (${MECHS[key].t} t), piloto 2/2. Ataca a quien se cruce, sea de quien sea.${u.dormant?' Empieza escondido.':''}</i>`);
}
function arWake(){const A=B.ar;if(!A)return;for(const p of B.units)if(p.paul&&p.dormant&&isAlive(p)){if(B.units.some(o=>o!==p&&isAlive(o)&&(hdist(o,p)<=3||(hdist(o,p)<=12&&!losInfo(o,p).block)))){p.dormant=false;blog(`<b class="bad">¡Paul el Minotauro sale de las sombras!</b>`);}}}
function arMoveNeutral(){const A=B&&B.ar;if(!A)return;arWake();for(const u of B.units)if(u.side==='n'&&isAlive(u)&&!u.dormant&&!u.done)aiMoveUnit(u);}
/* ---------- mapas de varios pisos ----------
   M.floors = [{z,name,x0,x1,y0,y1,dx,dy,h}] regiones de la rejilla (en coordenadas de casilla) que se proyectan sobre el suelo restando (dx,dy);
   M.projOv[k] = {z,h,q,r} proyección explícita; M.pit[k] = casilla a la que se cae; M.links = [[ka,kb,coste]] (rampas, puentes);
   M.elev = [{stops:[k0,k1,…],at:piso,call:null}] ascensores (1 PM por nivel). Las unidades de pisos distintos sólo se ven a través de un foso. */
function zproj(M,q,r){
  const k=q+','+r;if(M.zc&&M.zc[k])return M.zc[k];M.zc=M.zc||{};let out;
  const ov=M.projOv&&M.projOv[k];
  if(ov)out=ov;else{const o=toOff(q,r);out={z:0,h:0,q,r};for(const f of M.floors){if(o.x>=f.x0&&o.x<=f.x1&&o.y>=f.y0&&o.y<=f.y1){const w=fromOff(o.x-f.dx,o.y-f.dy);out={z:f.z,h:f.h,q:w.q,r:w.r};break;}}}
  return M.zc[k]=out;
}
function arElevOf(k){const M=B.map;return M.elevAt&&M.elevAt[k];}
function arElevHere(k){const e=arElevOf(k);return !!e&&e.el.stops[e.at]===k;}
function arLinkNb(u,s){
  const M=B.map;if(!M.floors)return [];const k=hk(s.q,s.r),out=[];
  if(M.lk&&M.lk[k])for(const l of M.lk[k]){const c=arCell(l.k);out.push({q:c.q,r:c.r,c:l.c});}
  const e=arElevOf(k);
  if(e&&!e.el.off&&e.el.stops[e.el.at]===k&&u.d.t<=125){e.el.stops.forEach((sk,i)=>{if(i!==e.el.at){const c=arCell(sk);out.push({q:c.q,r:c.r,c:Math.abs(i-e.el.at)});}});}
  return out;
}
/* un salto entre pisos sólo es posible por un foso */
function arJumpOK(u,d){
  const M=B.map;if(!M.floors)return true;const a=zproj(M,u.q,u.r),b=zproj(M,d.q,d.r);if(a.z===b.z)return true;
  const up=a.h>b.h?u:d,lo=a.h>b.h?d:u,zu=zproj(M,up.q,up.r);
  for(const k of Object.keys(M.pit||{})){const c=arCell(k);if(zproj(M,c.q,c.r).z!==zu.z)continue;if(hdistP(up,c)<=1){const wp=zproj(M,c.q,c.r);if(hdistP(zproj(M,lo.q,lo.r),wp)<=1)return true;}}
  return false;
}
function arLos(a,b){
  const M=B&&B.map;if(!M||!M.floors)return null;const pa=zproj(M,a.q,a.r),pb=zproj(M,b.q,b.r);if(pa.z===pb.z)return null;
  if(pa.h===pb.h)return {block:true,mod:0};
  const up=pa.h>pb.h?a:b,lo=pa.h>pb.h?b:a,zu=zproj(M,up.q,up.r),wl=zproj(M,lo.q,lo.r);
  for(const k of Object.keys(M.pit||{})){const c=arCell(k),wp=zproj(M,c.q,c.r);if(wp.z!==zu.z)continue;if(hdistP(up,c)<=1&&hdistP(wl,wp)<=3)return {block:false,mod:0};}
  return {block:true,mod:0};
}
/* caída por un foso o un puente que cede: a la casilla indicada (o a una libre contigua) con daño por los niveles */
function arDrop(u,toK,why){
  const M=B.map;let c=arCell(toK);if(unitAt(c.q,c.r)&&unitAt(c.q,c.r)!==u){const adj=arNb(c.q,c.r).filter(h=>!unitAt(h.q,h.r)&&!arBlocked(h.q,h.r));if(adj.length)c=pick(adj);}
  const h0=zproj(M,u.q,u.r).h,h1=zproj(M,c.q,c.r).h,lv=Math.max(1,h0-h1);
  u.q=c.q;u.r=c.r;u.prone=true;blog(`<b class="bad">${arNm(u)} cae ${lv} nivel(es) (${why}).</b>`);
  let x=Math.ceil(u.d.t/10)*(lv+1);while(x>0&&isAlive(u)){const g=Math.min(5,x);hitAt(u,pick(['front','left','right','rear']),g,true);x-=g;}
  if(isAlive(u))pilotHit(u,1,'caída');
}
/* ---------- The Factory: planta baja, plantas superiores (nivel 2 y 3), puente, ascensores, rampa y fosos ---------- */
SOLMAPS.factory={n:["The Factory (arena Marik)","The Factory (Marik Arena)","The Factory (Marik-Arena)"],bio:'des',base:'c',W:34,H:16,gen:1,cells:{}};
function arFactoryMap(id){
  const W=34,H=16,M={W,H,t:{},bd:{},lv:{},biome:'des',arena:id,wall:{},fac:{tanks:[],bridge:[]},pit:{},links:[],lk:{},elevAt:{},elev:[],projOv:{}};
  const K=(x,y)=>arHx(x,y),inb=(x,y)=>x>=0&&y>=0&&x<W&&y<H;
  M.floors=[{z:1,name:'C',x0:21,x1:29,y0:1,y1:9,dx:12,dy:0,h:2},{z:2,name:'D',x0:21,x1:24,y0:11,y1:15,dx:20,dy:3,h:2},{z:3,name:'A',x0:25,x1:28,y0:11,y1:15,dx:24,dy:3,h:4}];
  for(let x=0;x<W;x++)for(let y=0;y<H;y++){const k=K(x,y);M.t[k]=x<20?'c':'vd';}
  for(const f of M.floors)for(let x=f.x0;x<=f.x1;x++)for(let y=f.y0;y<=f.y1;y++){const k=K(x,y);M.t[k]='c';M.lv[k]=f.h;}
  const wall=(x,y,h=0)=>{if(!inb(x,y)||M.t[K(x,y)]==='vd')return;const k=K(x,y);M.t[k]='bx';M.bd[k]={cf:160,max:160};M.lv[k]=h+2;};
  const ring=(x0,y0,x1,y1,doors)=>{for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){const edge=x===x0||x===x1||y===y0||y===y1;if(edge&&!doors.some(d=>d[0]===x&&d[1]===y))wall(x,y);}};
  ring(10,2,16,10,[[10,6],[10,7],[16,6],[16,7]]);   // gran nave (1003-1709): puertas oeste y este
  ring(2,8,4,13,[[4,8],[4,10],[4,11]]);              // nave pequeña del oeste
  for(const k of [K(2,11),K(3,11)])M.t[k]='ru';
  const tank=(x,y)=>{const k=K(x,y);M.t[k]='bl';M.bd[k]={cf:15,max:15};M.lv[k]=2;M.fac.tanks.push(k);};
  const c=fromOff(2,3);for(const h of [c,...DIRS.map(d=>({q:c.q+d[0],r:c.r+d[1]}))]){const o=toOff(h.q,h.r);if(o.x>=0&&o.y>=0&&o.x<20&&o.y<H)M.t[hk(h.q,h.r)]='lw';}
  tank(5,3);tank(5,5);
  for(let x=13;x<20;x++)for(let y=14;y<H;y++)M.lv[K(x,y)]=1;for(const y of [12,13])M.lv[K(19,y)]=1;
  /* nivel 2 de la gran nave (panel C): rampa de la planta baja, fosos, muros interiores y zona rugosa */
  const pit=(x,y,toX,toY)=>{M.pit[K(x,y)]=K(toX,toY);M.t[K(x,y)]='c';};
  for(const [x,y] of [[24,7],[24,8],[27,7],[27,8],[28,8]])pit(x,y,x-12,y);
  for(const [x,y] of [[26,12],[27,13],[27,14],[26,15]])pit(x,y,x-4,y);   // fosos del nivel 3 hacia el nivel 2 (panel D)
  for(const y of [3,4,5])wall(27,y,2);M.t[K(28,6)]='ro';
  /* rampa: 1204-1206 (planta baja) ↔ 2405-2407 (nivel 2) */
  const link=(a,b,c)=>{(M.lk[a]=M.lk[a]||[]).push({k:b,c});(M.lk[b]=M.lk[b]||[]).push({k:a,c});M.links.push([a,b,c]);};
  for(const y of [4,5,6])link(K(11,y),K(23,y),1);
  /* puente de nivel 2: 0610-0909 (CF 110) entre D y C */
  const br=[[30,9,5,9],[31,9,6,9],[32,9,7,8],[33,9,8,8]];
  for(const [x,y,wx,wy] of br){const k=K(x,y),w=fromOff(wx,wy);M.t[k]='bx';M.bd[k]={cf:110,max:110};M.lv[k]=2;M.projOv[k]={z:4,h:2,q:w.q,r:w.r};M.fac.bridge.push(k);}
  link(K(30,9),K(24,12),1);link(K(33,9),K(21,8),1);link(K(33,9),K(21,9),1);
  /* ascensores: E1 de la nave pequeña (0509 / 2512 / 2912) y E2 de la gran nave (1708 / 2908) */
  const elev=stops=>{const el={stops:stops.map(p=>K(p[0],p[1])),at:0,call:null};M.elev.push(el);el.stops.forEach((k,i)=>{M.elevAt[k]={el,i};M.t[k]='c';delete M.wall[k];delete M.bd[k];});M.lv[el.stops[0]]=0;};
  elev([[4,8],[24,11],[28,11]]);elev([[16,7],[28,7]]);
  M.lv[K(24,11)]=2;M.lv[K(28,11)]=4;M.lv[K(28,7)]=2;
  M.pairs=[[[1,3],[19,15],'B'],[[19,0],[27,11],'A'],[[2,10],[23,6],'C'],[[15,3],[23,11],'D']];
  return M;
}
function arFactoryInit(){
  const A=B.ar,M=B.map,y=A.y;A.fires=new Set();A.bridge=new Set(M.fac.bridge);
  if(y>=3085)for(const k of M.fac.tanks){M.t[k]='ru';delete M.bd[k];M.lv[k]=0;}
  else{for(const k of M.fac.tanks)A.dyn[k]={tank:1};}
  const cf=y>=3086?50:110;for(const k of M.fac.bridge){M.bd[k]={cf,max:cf};A.dyn[k]={cw:1,bridge:1};}
  if(y>=3085)M.elev.forEach(e=>{e.off=true;});
  blog(`<i>The Factory (3 pisos): muros FC 160 que se pueden derribar; puente de nivel 2 (CF ${cf}${y>=3086?', cede si acabas corriendo o saltando sobre él':''}); ${y>=3085?'ascensores fuera de servicio (sólo se sube saltando por los fosos) y depósitos en escombros':'ascensores de 125 t que se llaman automáticamente al acercarte'}${y>=3064&&y<3085?'; los depósitos pequeños pueden explotar (2D6 ≥ 6, 10 puntos)':''}. Salida emparejada «${M.pairName||'?'}».</i>`);
}
/* ascensores: se llaman solos cuando alguien se acerca (llegan tras tantos turnos como niveles); sin servicio tras 3084 */
function arElevators(){
  const A=B.ar,M=B.map;if(!M.elev)return;
  for(const el of M.elev){if(el.off)continue;
    if(el.call){el.call.eta--;if(el.call.eta<=0){el.at=el.call.to;blog(`<i>El ascensor llega al piso ${el.at}.</i>`);el.call=null;}continue;}
    const need=el.stops.findIndex((k,i)=>i!==el.at&&B.units.some(u=>isAlive(u)&&!u.kind&&hdistP(u,arCell(k))<=1&&zproj(M,u.q,u.r).z===zproj(M,arCell(k).q,arCell(k).r).z));
    if(need>=0){el.call={to:need,eta:Math.abs(need-el.at)};blog(`<i>Llaman al ascensor: llegará en ${el.call.eta} turno(s).</i>`);}
  }
}
function arBldGone(k){
  const A=B&&B.ar;if(A&&A.id==='factory'&&A.bridge&&A.bridge.has(k)){const gone=[...A.bridge].filter(x=>!B.map.bd[x]||B.map.bd[x].cf<=0||B.map.t[x]==='ru').length;if(gone>=2&&!A.bridgeDown){A.bridgeDown=true;blog('<b class="bad">¡El puente entero se derrumba!</b>');for(const x of A.bridge){const c=arCell(x),w=zproj(B.map,c.q,c.r);for(const u of B.units)if(isAlive(u)&&hk(u.q,u.r)===x)arDrop(u,hk(w.q,w.r),'puente derrumbado');B.map.t[x]='vd';delete B.map.bd[x];}}return;}
  if(!A||A.id!=='factory'||!A.dyn[k]||!A.dyn[k].tank)return;
  if(A.y<3064||B.phase!=='fire')return;const r=r2();blog(`El depósito se rompe: 2D6 = ${r}.`);
  if(r<6)return;const c=arCell(k);blog('<b class="bad">¡El depósito explota!</b> 10 puntos a todos en su hexágono y los contiguos; queda en llamas.');
  for(const u of B.units)if(isAlive(u)&&hdist(u,c)<=1){let x=10;while(x>0&&isAlive(u)){const g=Math.min(5,x);hitAt(u,'front',g,true);x-=g;}}
  A.fires.add(k);
}
