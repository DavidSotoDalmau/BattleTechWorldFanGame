/* ================= visibilidad y puntería ================= */
function losInfo(a,b){if(typeof arLos==='function'){const x=arLos(a,b);if(x)return x;}let c=0,m=0,bl=false;const low=!!(a.kind||b.kind),top=Math.max(lvlAt(B.map,a.q,a.r),lvlAt(B.map,b.q,b.r));for(const h of hexLine(a,b)){const t=B.map.t[hk(h.q,h.r)];if(lvlAt(B.map,h.q,h.r)>top)bl=true;if(t==='lw'){c++;m+=1;}else if(t==='hw'){c++;m+=2;}else if(BLD[t]){if(BLD[t].h>=(low?1:2))bl=true;else m+=1;}}return {block:c>=3||bl,mod:m};}
const immobile=u=>u.shut||u.unc||(legsGone(u)===2)||gyroDead(u)||(u.kind==='veh'&&u.mot>=3);
function moveMods(a,t){
  const parts=[],am={stand:0,walk:1,run:2,jump:3}[a.moved||'stand']||0;
  if(am)parts.push(['Atacante '+({walk:'caminó',run:'corrió',jump:'saltó'}[a.moved]),am]);
  if(immobile(t))parts.push(['Objetivo inmóvil',-4]);
  else{const tm=tmm(t.hexes||0)+(t.moved==='jump'?1:0);if(tm)parts.push(['Movimiento del objetivo',tm]);}
  if(t.prone){const d=hdist(a,t);parts.push([d===1?'Objetivo caído (cuerpo a cuerpo)':'Objetivo caído',d===1?-2:1]);}
  const hm=heatMod(a.heat);if(hm)parts.push(['Calor',hm]);
  return parts;
}
function sideOf(att,tgt){return arcOf(relAng(tgt,torso(tgt),att));}
/* distancia efectiva: las unidades grandes (DropShip en tierra) miden desde el borde de su huella */
function hdistE(a,t){const d=hdist(a,t),f=(a.fp||0)+(t.fp||0);return f?Math.max(1,d-f):d;}
/* radar: un vehículo radar operativo detecta los mechs enemigos a su alrededor y reduce 2 casillas la distancia efectiva de los disparos aliados contra ellos */
const RADAR_R=14;
function radarMod(a,t){
  if(typeof B==='undefined'||!B||t.kind||a.side===t.side)return 0;
  for(const r of B.units)if(r.side===a.side&&r.d&&r.d.radar&&canAct(r)&&hdist(r,t)<=RADAR_R)return 2;
  return 0;
}
function toHitW(a,t,wi,los){
  const [k,loc]=a.d.wp[wi],R0=hdistE(a,t),w=wEff(k,R0),rb=radarMod(a,t),R=rb?Math.max(1,R0-rb):R0;
  if(!weaponOK(a,wi))return {ok:false,why:'Destruida'};
  if(!a.kind&&a.unc)return {ok:false,why:'Piloto inconsciente'};
  if(!a.kind&&a.prone&&loc!=='LA'&&loc!=='RA')return {ok:false,why:'Caído: solo brazos'};
  if(a.side==='p'&&!a.ai&&typeof vis==='function'&&!vis(t))return {ok:false,why:'No detectado'};
  if(w.am&&ammoIdx(a,k)<0)return {ok:false,why:'Sin munición'};
  if(typeof arBan==='function'&&arBan(a,w))return {ok:false,why:'Bajo la cascada'};
  if(R>w.r[2])return {ok:false,why:'Fuera de alcance'};
  const arc=arcOf(relAng(a,torso(a),t));
  const okArc=a.kind?(a.kind==='inf'||loc==='T'||(loc==='F'&&arc==='front')||(loc==='L'&&arc==='left')||(loc==='R'&&arc==='right')||(loc==='B'&&arc==='rear')):(arc==='front'||(arc==='left'&&loc==='LA')||(arc==='right'&&loc==='RA'));
  if(!okArc)return {ok:false,why:'Fuera de arco'};
  if(!a.kind&&(loc==='LL'||loc==='RL')&&wdepth(a.q,a.r)>=2)return {ok:false,why:'Bajo el agua'};
  if(!a.kind&&(loc==='LL'||loc==='RL')&&a.hd&&a.moved==='stand')return {ok:false,why:'Agachado'};
  if(t.kind==='inf'&&BLD[B.map.t[hk(t.q,t.r)]]&&(a.q!==t.q||a.r!==t.r))return {ok:false,why:'Infantería dentro de un edificio: dispara al edificio'};
  los=los||losInfo(a,t);let sp=null;if(los.block){sp=indirectOK(w)?spotterFor(a,t):null;if(!sp)return {ok:false,why:'Sin línea de visión'};}
  if(critAny(a,'sens')>=2)return {ok:false,why:'Sensores destruidos'};
  if(w.art){const ap=artParts(a,t,w,los,sp),need=ap.parts.reduce((x,y)=>x+y[1],0);return {ok:need<=12,need,parts:ap.parts,band:0,hom:ap.hom,why:need>12?'Imposible':''};}
  const parts=[['Artillero',a.pilot.g],...moveMods(a,t)];
  if(a.prone)parts.push(['Atacante caído',2]);
  {const c3=c3Dist(a,t),Rb=c3!=null?Math.min(R,Math.max(1,c3)):R;parts.push([c3!=null&&Rb<R?'Alcance (red C3)':'Alcance',Rb<=w.r[0]?0:Rb<=w.r[1]?2:4]);}
  if(rb)parts.push(['Radar aliado (distancia −'+rb+')',0]);
  {const dd=B.decl&&B.decl.find(x=>x.a===a.id);if(dd&&dd.t!==t.id)parts.push(['Objetivo secundario',arc==='front'?1:2]);}
  if(w.min&&R0<=w.min)parts.push(['Alcance mínimo',w.min-R0+1]);
  if(sp&&!w.art){const tg=t.tagTurn===B.turn;if(!tg)parts.push(['Fuego indirecto (observador)',1]);else parts.push(['Fuego indirecto guiado por TAG',0]);}
  else if(los.mod)parts.push(['Bosque / edificios',los.mod]);
  {const la=lvlAt(B.map,a.q,a.r),lt=lvlAt(B.map,t.q,t.r);if(lt>la)parts.push(['Objetivo en altura',1]);else if(la>lt)parts.push(['Atacante en altura',-1]);}
  if(typeof arHit==='function')arHit(a,t,parts,w);
  if(a.sens)parts.push(['Sensores dañados',1]);
  if(t.kind==='inf'){const tt=B.map.t[hk(t.q,t.r)];if(BLD[tt]||tt==='hw'||tt==='lw')parts.push(['Infantería a cubierto',1]);}
  if(typeof inSmoke==='function'&&(inSmoke(a)||inSmoke(t)))parts.push(['Humo',2]);
  if(t.kind==='bld'){parts.push(['Edificio',-4]);if(hdist(a,t)<=1)parts.push(['Hex adyacente: impacto automático',-20]);}
  if(w.pl)parts.push(['Láser de pulsos',-2]);
  if(w.tb)parts.push(['Misiles de media distancia',w.tb]);
  const aim=aimOf(a,t,w);
  if(aim)parts.push(['Disparo apuntado ('+aim+')',3]);
  else if(w.direct&&!lbxCl(w,t)&&hasEq(a)&&eqOK(a,'TC'))parts.push(['Computadora de adquisición de blancos',-1]);
  const pcov=coverOf(a,t);if(pcov)parts.push(['Cobertura parcial',1]);
  if(w.fam==='lrm'&&t.tagTurn===(typeof B!=='undefined'&&B?B.turn:-1)&&a.side!==t.side){const mp=parts.find(x=>x[0]==='Movimiento del objetivo');if(mp&&mp[1]>0){const r=Math.min(2,mp[1]);mp[1]-=r;parts.push(['LRM semiguiado (TAG)',0]);}}
  if(lbxCl(w,t))parts.push(['Munición de clúster',-1]);
  if(critAny(a,'sens')===1)parts.push(['Sensores',2]);
  if(loc==='LA'||loc==='RA'){const ac=critItems(a,loc,'act');const sh=ac.filter(x=>x.k==='shoulder').length;const o=ac.filter(x=>x.k==='upper'||x.k==='lower').length;if(sh)parts.push(['Hombro dañado',4]);if(o)parts.push(['Actuador de brazo',o]);}
  const need=parts.reduce((s,p)=>s+p[1],0);
  return {ok:need<=12,need,parts,band:R<=w.r[0]?0:R<=w.r[1]?1:2,aim,pcov,why:need>12?'Imposible':''};
}
const lbxCl=(w,t)=>!!(w.lbx&&t&&(t.kind==='inf'||t.kind==='veh'));   // LB-X: cajas de clúster contra infantería y vehículos, proyectil sólido contra mechs
function toHitPhys(a,t,type){
  if(type==='leg'||type==='swarm')return toHitInf(a,t,type);
  if(a.kind||t.kind==='inf'||t.kind==='bld'||(t.kind&&type==='push'))return {ok:false,why:'No aplicable'};
  if(hdistE(a,t)!==1)return {ok:false,why:'No adyacente'};
  if(a.unc)return {ok:false,why:'Piloto inconsciente'};
  if(a.prone)return {ok:false,why:'Atacante caído'};
  if(type==='hatchet'&&a.moved==='jump')return {ok:false,why:'Ha saltado'};
  if((type==='punch'||type==='push')&&(a.gone.LA||a.gone.RA)&&(type==='push'||(a.gone.LA&&a.gone.RA)))return {ok:false,why:'Sin brazos'};
  if(type==='kick'&&(a.gone.LL||a.gone.RL))return {ok:false,why:'Pierna destruida'};
  if(type==='hatchet'&&!(typeof hatchArm==='function'&&hatchArm(a)))return {ok:false,why:'No aplicable'};
  if(type==='charge'&&!(a.moved==='run'&&(a.hexes||0)>=1))return {ok:false,why:'Debe haber corrido'};
  if(type==='dfa'&&a.moved!=='jump')return {ok:false,why:'Debe haber saltado'};
  if(type==='dfa'&&(a.gone.LL||a.gone.RL))return {ok:false,why:'Pierna destruida'};
  if(type==='push'&&a.moved!=='stand')return {ok:false,why:'No debe haberse movido'};
  if(arcOf(relAng(a,type==='kick'?a.f:torso(a),t))!=='front')return {ok:false,why:'Fuera de arco'};
  if((type==='charge'||type==='dfa')&&t.prone)return {ok:false,why:'Objetivo caído'};
  const parts=[['Piloto',a.pilot.p],...moveMods(a,t)];
  if(type==='kick')parts.push(['Patada',-2]);
  if(type==='push')parts.push(['Empujón',-1]);
  if(type==='hatchet')parts.push(['Hacha',-1]);
  const need=parts.reduce((s,p)=>s+p[1],0);
  return {ok:need<=12,need,parts,why:need>12?'Imposible':''};
}
function expDmg(k,p,u){const w=WPN[k];if(w.inf&&u)return p*Math.max(1,Math.ceil(u.n*u.d.pd));if(w.cl){const e=w.st?w.cl:CL[w.cl].reduce((s,x,i)=>s+x*[1,2,3,4,5,6,5,4,3,2,1][i],0)/36;return p*e*w.dmg;}return p*w.dmg*(w.ultra?1.8:1);}

