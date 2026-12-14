/* ================= Fase 3: fuego indirecto y artillería =================
   Observador: un aliado con línea de visión al objetivo permite a los LRM (no Streak) y a la artillería disparar sin LOS propia (+1).
   Artillería directa (Compendium): TN base 9; sin modificadores de alcance, movimiento del objetivo ni terreno del objetivo;
   modifica el movimiento del atacante y el bosque/edificios atravesados. Si falla, se dispersa: 1D6 dirección, 1D6 hexes. */
const OBS_R=30;
function spotterFor(a,t){
  if(typeof B==='undefined'||!B||a.side===t.side||t.kind==='bld')return null;
  let best=null;
  for(const s of B.units){if(s===a||s.side!==a.side||!isAlive(s)||s.kind==='bld'||s.dormant)continue;if(s.hexes==null&&false)continue;
    const d=hdist(s,t);if(d>OBS_R||(best&&d>=best.d))continue;if(losInfo(s,t).block)continue;best={s,d};}
  return best?best.s:null;
}
const indirectOK=w=>!!((w.fam==='lrm'&&!w.st)||w.art);
function artParts(a,t,w,los,sp){
  const g=a.pilot.g,am={stand:0,walk:1,run:2,jump:3}[a.moved||'stand']||0,parts=[['Artillero',g]];
  const hom=w.hom&&t&&t.tagTurn===B.turn&&a.side!==t.side&&!ecmCuts(a,t);
  if(hom){parts.length=0;parts.push(['Misil guiado (TAG)',4]);return {parts,hom:1};}
  parts.push(['Artillería: TN base 9',5]);
  if(am)parts.push(['Atacante '+({walk:'caminó',run:'corrió',jump:'saltó'}[a.moved]),am]);
  if(a.prone)parts.push(['Atacante caído',2]);
  if(sp){parts.push(['Fuego indirecto (observador)',1]);const sg=Math.floor(Math.max(0,sp.pilot?sp.pilot.g-4:0)/2);if(sg)parts.push(['Habilidad del observador',sg]);}
  else if(los&&los.mod)parts.push(['Bosque / edificios',los.mod]);
  const hm=heatMod(a.heat);if(hm)parts.push(['Calor',hm]);
  if(a.sens)parts.push(['Sensores dañados',1]);
  return {parts,hom:0};
}
/* impacto: scatter si falla; daño en el hex y adyacentes en paquetes de 5 */
function artImpact(a,t,w,hit,hom){
  for(const u of B.units){u.pcov=false;u.aimLoc=null;}
  const cq=t.q,cr=t.r;let q=cq,r=cr;
  if(hom){
    if(!hit){blog(`${ln(a)} ${w.n} guiado → ${ln(t)}: el misil explota sin causar daño.`);return;}
    const out={};const loc=hitAt(t,sideOf(a,t),w.dmg,false,w);blog(`${ln(a)} ${w.n} guiado → ${ln(t)}: impacto directo en ${loc} (${w.dmg}).`);return;
  }
  let msg='';
  if(!hit){const d=d6(),n=d6(),dd=DIRS[(d-1)%6];q=cq+dd[0]*n;r=cr+dd[1]*n;msg=` Falla y se dispersa ${n} hex.`;if(typeof B!=='undefined'&&B.map&&!inMap(B.map,q,r)){blog(`${ln(a)} ${w.n}: el proyectil cae fuera del mapa.${msg}`);return;}}
  const here={q,r},hit1=[],hit2=[];
  for(const u of B.units){if(!isAlive(u)||u.kind==='bld'||u.dormant&&false)continue;const d=hdistP(u,here);if(d===0)hit1.push(u);else if(d===1&&w.adj)hit2.push(u);}
  const pack=(u,tot)=>{let rem=tot;const out={};while(rem>0){const g=Math.min(5,rem);const l=hitAt(u,u===a?'front':sideOf(a,u),g,false,w);out[l]=(out[l]||0)+g;rem-=g;}return Object.entries(out).map(([l,d])=>l+' '+d).join(', ');};
  blog(`${ln(a)} ${w.n} → hex (${q},${r}).${msg}`);
  for(const u of hit1)if(isAlive(u))blog(`&nbsp;· ${ln(u)} (centro, ${w.dmg}): ${pack(u,w.dmg)}.`);
  for(const u of hit2)if(isAlive(u))blog(`&nbsp;· ${ln(u)} (adyacente, ${w.adj}): ${pack(u,w.adj)}.`);
  if(!hit1.length&&!hit2.length)blog('&nbsp;· Sin unidades en la zona de impacto.');
}
