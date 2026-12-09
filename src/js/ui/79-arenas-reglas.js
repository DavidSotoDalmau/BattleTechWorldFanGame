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
SOLMAPS.ishiyama={n:["Ishiyama (arena Kurita)","Ishiyama (Kurita Arena)","Ishiyama (Kurita-Arena)"],bio:'vol',base:'mt',sub:'ro',W:22,H:18,gen:1,cells:{}};
function arGenMap(id){
  const W=22,H=18,M={W,H,t:{},bd:{},lv:{},biome:'vol',arena:id,wall:{},logo:[]};
  const all=[];for(let x=0;x<W;x++)for(let y=0;y<H;y++){const k=arHx(x,y);M.t[k]='mt';M.lv[k]=2;M.wall[k]=1;all.push([x,y,k]);}
  const open=k=>{M.t[k]='c';M.lv[k]=0;delete M.wall[k];};
  const nodes=[];for(let i=0;i<4;i++)for(let j=0;j<3;j++)nodes.push({i,j,x:2+i*6-(i===0?0:1)+(Math.random()*2|0),y:2+j*6+(Math.random()*2|0)});
  const nid=(i,j)=>nodes[i*3+j];
  const carve=(a,b)=>{const A=fromOff(Math.min(W-1,a.x),Math.min(H-1,a.y)),Bq=fromOff(Math.min(W-1,b.x),Math.min(H-1,b.y));open(hk(A.q,A.r));open(hk(Bq.q,Bq.r));let cur={q:A.q,r:A.r},g=0;
    while((cur.q!==Bq.q||cur.r!==Bq.r)&&g++<80){const nb=DIRS.map(d=>({q:cur.q+d[0],r:cur.r+d[1]})).filter(h=>{const o=toOff(h.q,h.r);return o.x>=0&&o.y>=0&&o.x<W&&o.y<H;});
      nb.sort((p,q2)=>hdist(p,Bq)-hdist(q2,Bq)+(Math.random()-.5)*1.4);cur=nb[0];open(hk(cur.q,cur.r));}};
  const edges=[],seen=new Set(['0,0']),fr=[[0,0]];
  while(fr.length){const [i,j]=fr.splice(Math.random()*fr.length|0,1)[0];const nb=[[i+1,j],[i-1,j],[i,j+1],[i,j-1]].filter(([a,b])=>a>=0&&b>=0&&a<4&&b<3);
    for(const [a,b] of nb)if(!seen.has(a+','+b)){seen.add(a+','+b);edges.push([nid(i,j),nid(a,b)]);fr.push([a,b]);break;}
    if(fr.length===0&&seen.size<12){for(let a=0;a<4;a++)for(let b=0;b<3;b++)if(!seen.has(a+','+b)){const n2=[[a+1,b],[a-1,b],[a,b+1],[a,b-1]].find(([c,d])=>seen.has(c+','+d));if(n2){seen.add(a+','+b);edges.push([nid(...n2),nid(a,b)]);fr.push([a,b]);}}}}
  for(let n=0;n<5;n++){const a=nodes[Math.random()*12|0],b=nodes[Math.random()*12|0];if(a!==b&&Math.abs(a.i-b.i)+Math.abs(a.j-b.j)===1)edges.push([a,b]);}
  edges.forEach(([a,b])=>carve(a,b));
  /* dos túneles de salida en lados opuestos del mapa total */
  const lj=Math.random()*3|0,rj=Math.random()*3|0;carve(nid(0,lj),{x:0,y:nid(0,lj).y});carve(nid(3,rj),{x:W-1,y:nid(3,rj).y});
  M.exits=[[0,nid(0,lj).y],[W-1,nid(3,rj).y]];
  /* casillas con el logo Kurita: sólo en suelo, lejos de las salidas */
  const floor=all.filter(([x,y,k])=>!M.wall[k]&&x>2&&x<W-3);
  for(let n=0;n<Math.min(14,floor.length);n++){const [x,y,k]=floor.splice(Math.random()*floor.length|0,1)[0];M.logo.push(k);}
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
  else if(id==='scrapyard'){A=near(M.W-2,M.H-3,1);Z=near(M.W-2,2,1);}
  else if(id==='jungle'){const x=2+Math.random()*(M.W-4)|0,x2=2+Math.random()*(M.W-4)|0;A=near(x,M.H-2,3);Z=near(x2,1,3);}
  if(!A||!Z||!A.length||!Z.length)return null;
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
  pool:{pool:1},
  boreal:{}
};
function arInit(){
  const M=B.map,id=M.arena;if(!id){B.ar=null;return;}
  const cf=AR_CFG[id]||{},y=arYear();B.ar={id,y,cf,t:{},obs:{},nom:new Set(),turrets:[],bog:{},vb:{},dyn:{}};
  const A=B.ar,free=[];
  for(const [k,t] of Object.entries(M.t)){if(/^b/.test(t)||t==='mt'||t==='wa'||t==='la'||(M.wall&&M.wall[k])||(M.lv[k]||0)<0||t==='sw'&&id!=='jungle')continue;
    const o=arOff(k);if(o.y<1||o.y>M.H-2||o.x<1||o.x>M.W-2)continue;free.push(k);}
  const taken=new Set(B.units.map(u=>hk(u.q,u.r)));
  const nom=n=>{const f=free.filter(k=>!taken.has(k)&&!B.units.some(u=>hdist(u,arCell(k))<=3));for(let i=0;i<n&&f.length;i++)A.nom.add(f.splice(Math.random()*f.length|0,1)[0]);};
  if(id==='ishiyama'){M.logo.forEach(k=>A.nom.add(k));blog('<i>Ishiyama: los hexágonos con el logo Kurita pueden estar obstruidos, minados o tener foso. No se puede saltar en los túneles.</i>');}
  else if(id==='jungle'){nom(arD(2));blog(`<i>Jungla: ${A.nom.size} hexágonos con posibles minas o fosos ocultos.${y>=3082?' Ruinas del techo derrumbado esparcidas.':''}</i>`);
    A.falls=[arHx(4,9),arHx(4,12)];
    if(y>=3082){const n=arD(2)+arD(2);for(let i=0;i<n&&free.length;i++){const k=free.splice(Math.random()*free.length|0,1)[0];if(A.nom.has(k)||taken.has(k))continue;const o=arOff(k);if(o.x<3||o.y<3||o.x>M.W-4||o.y>M.H-4)continue;const h=Math.ceil(d6()/2);M.lv[k]=(M.lv[k]||0)+h;M.t[k]='ru';M.bd[k]={cf:arD(3)*10,max:0};M.bd[k].max=M.bd[k].cf;A.dyn[k]={wreck:h};}}}
  else if(id==='hartford'){nom(arD(2));blog(`<i>Hartford Gardens: ${A.nom.size} hexágonos con posibles minas, torretas o arenas movedizas.</i>`);}
  else if(id==='scrapyard'){nom(arD(2));blog(`<i>Scrapyard: ${A.nom.size} hexágonos con posibles escombros o pozos de ácido.</i>`);}
  else if(id==='kingmt'){const n=d6();for(let i=0;i<n&&free.length;i++){const k=free.splice(Math.random()*free.length|0,1)[0];if((M.lv[k]||0)>0)A.vb[k]=d6()*10;}blog(`<i>King of the Mountain: ${Object.keys(A.vb).length} campos de vibrobombas.</i>`);}
  else if(id==='coliseum')arColiseumInit();
  else if(id==='mudpit'){A.dry=false;const a=d6()-2,b=d6()-2,m=Math.max(a,b);if(m>=1){A.water=m;blog(`<i>Mud Pit: inundado, agua hasta ${m} niveles sobre el fondo.</i>`);}else blog('<i>Mud Pit: hoy está seco; las pozas son sólo barro.</i>');}
  else if(id==='pool')blog('<i>The Pool: combate totalmente sumergido. Cada hexágono cuesta 5 PM y exige tirada de pilotaje.</i>');
  A.stand=!!(B.units.every(u=>!(u.d&&u.d.j)));
  arSee();
}
const arNoJump=()=>!!(B&&B.ar&&B.ar.cf.nojump);
const arBlocked=(q,r)=>{if(!B||!B.ar)return false;const k=hk(q,r),M=B.map;return !!(M.wall&&M.wall[k])||(M.arena&&isBld(M.t[k])&&!(B.ar.dyn[k]&&B.ar.dyn[k].cw));};
function arCost(u,s,nq,nr,cost){
  const A=B.ar;if(!A||cost>=99)return cost;const M=B.map,k=hk(nq,nr);
  if(arBlocked(nq,nr))return 99;
  if(A.bog[u.id]&&!(nq===u.q&&nr===u.r))return 99;
  if(A.id==='kingmt'){if(lvlAt(M,nq,nr)!==lvlAt(M,s.q,s.r))cost+=1;}
  else if(A.id==='mudpit'){cost+=1;}
  else if(A.id==='pool')cost=5;
  else if(A.dyn[k]&&A.dyn[k].wreck)cost+=2;
  else if(A.t[k]==='quick')cost=Math.max(cost,4);
  return cost;
}
/* tirada de pilotaje: el barro suma +1 */
const arPsr=u=>{const A=B&&B.ar;if(!A)return 0;let m=0;if(A.id==='mudpit')m+=1;if(A.id==='pool')m+=0;const k=hk(u.q,u.r);if(A.falls&&A.falls.includes(k))m+=0;if(A.id==='ishiyama'&&A.tun&&A.tun===u.id)m+=0;return m;};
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
  if(A.id==='mudpit'&&isAlive(u)&&!u.prone&&!A.bog[u.id]){const need=u.pilot.p+psrMod(u),roll=r2();blogl(`${arNm(u)}: tirada contra hundirse en el barro ${roll} (necesita ${need}).`);if(roll<need){A.bog[u.id]=1;stop=true;blog(`${arNm(u)} se queda atascado en el barro.`);}}
  if(A.id==='pool'&&isAlive(u)&&!u.prone){if(!psr(u,0,'fondo de escombros'))stop=true;}
  if(A.id==='kingmt'&&A.vb[k]!=null&&u.d.t>=A.vb[k]){blog(`<b class="bad">¡Vibrobomba!</b> ${arNm(u)} (${u.d.t} t) supera su umbral de ${A.vb[k]} t.`);arMine(u,10);delete A.vb[k];}
  if(A.id==='kingmt'&&A.y>=3097&&isAlive(u)&&!u.prone&&lvlAt(M,u.q,u.r)>=5&&(u.moved==='run'||u.moved==='jump'||u.mpUsed>walkMP(u)))arRock(u);
  if(A.dyn[k]&&A.dyn[k].wreck&&isAlive(u)&&!u.prone){if(!psr(u,1,'ruinas'))stop=true;}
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
}
const arBan=(a,w)=>{const A=B&&B.ar;if(!A||!A.falls||!A.falls.includes(hk(a.q,a.r)))return false;return !!(w&&w.am);};
/* ---------- torretas de Hartford: disparan primero en la fase de fuego ---------- */
function arFire(){
  const A=B.ar;if(!A)return;const M=B.map;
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
