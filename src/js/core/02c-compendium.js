/* ================= Compendium: correcciones de datos y tabla de equipo =================
   Fuente: BattleTech Compendium: The Rules of Warfare (tablas de armas y equipo, pp. 104-106, y capítulo Equipment).
   Fase 0 del plan de reglas (docs/GAP-REGLAS.md): valores oficiales + tabla EQ + base para CASE, sondas, TC, AMS, etc. */
/* tecnología: 'is' Esfera Interior, 'clan' Clan, 'both' ambas */
const CLANWPN=['CERSL','CERML','CERLL','CERPPC','CMPL','CLRM10','CLRM15','CLRM20','CSSRM2','CSSRM4','CSSRM6','CUAC10','CGAUSS','CLB10X'];
for(const k in WPN){if(WPN[k].inf)continue;WPN[k].tech=CLANWPN.includes(k)?'clan':(['MG','SRM2','SRM4','SRM6'].includes(k)?'both':'is');}
/* correcciones frente a las tablas del Compendium */
WPN.SL.dmg=3;                                        // láser pequeño: 3 de daño (antes 1)
WPN.CMPL.r=[4,8,12];                                 // láser de pulsos medio Clan: 1-4 / 5-8 / 9-12
for(const k of ['CSSRM2','CSSRM4','CSSRM6'])WPN[k].r=[4,8,12];   // Streak SRM Clan: 1-4 / 5-8 / 9-12
/* misiles que puede llevar cada arma, para Artemis / Narc / AMS */
for(const k of ['LRM5','LRM10','LRM15','LRM20','CLRM10','CLRM15','CLRM20'])WPN[k].fam='lrm';
for(const k of ['SRM2','SRM4','SRM6'])WPN[k].fam='srm';
for(const k of ['CSSRM2','CSSRM4','CSSRM6'])WPN[k].fam='ssrm';
/* armas de fuego directo (las que mejora la computadora de adquisición de blancos): láseres, PPC, Gauss, cañones automáticos */
for(const k in WPN){const w=WPN[k];if(w.inf)continue;if(/^(SL|ML|LL|PPC|AC\d+|CERSL|CERML|CERLL|CERPPC|CMPL|CUAC10|CGAUSS|CLB10X)$/.test(k))w.direct=1;}
/* ---- tabla de equipo (no armas) ----
   t toneladas (o función del tonelaje del mech), sl ranuras, c coste, tech, ev: efecto ya implementado en el juego (el taller solo ofrece lo implementado),
   loc: restricción de ubicación ('torso' = solo torsos para IS), nocrit: los críticos sobre sus ranuras se vuelven a tirar */
const EQ={
 CASE:{n:'CASE',t:{is:.5,clan:0},sl:{is:1,clan:0},c:50000,tech:'both',ev:1,loc:{is:'torso'},nocrit:1,
   d:'Almacenamiento celular de munición: una explosión de munición en esa ubicación no se transmite al resto del mech.'},
 BAPI:{n:'Sonda activa Beagle',t:{is:1.5,clan:1},sl:{is:2,clan:1},c:200000,tech:'both',ev:1,rad:{is:4,clan:5}},
 ECM:{n:'ECM Guardian',t:{is:1.5,clan:1},sl:{is:2,clan:1},c:200000,tech:'both',ev:1},
 TAG:{n:'TAG',t:{is:1,clan:1},sl:{is:1,clan:1},c:50000,tech:'both',ev:1,r:[5,9,15]},
 ART:{n:'Artemis IV FCS',t:{is:1,clan:1},sl:{is:1,clan:1},c:100000,tech:'both',ev:1},
 AMS:{n:'Sistema antimisiles',t:{is:.5,clan:.5},sl:{is:1,clan:1},c:100000,tech:'both',ev:1,heat:1,am:{is:12,clan:24},at:2000},
 TC:{n:'Computadora de adquisición de blancos',t:'tc',sl:'tc',c:'tc',tech:'both',ev:1},
 C3M:{n:'C3 (maestro)',t:{is:5},sl:{is:5},c:1500000,tech:'is',ev:1},
 C3S:{n:'C3 (esclavo)',t:{is:1},sl:{is:1},c:250000,tech:'is',ev:1},
 MASC:{n:'MASC',t:'masc',sl:'masc',c:'masc',tech:'both',ev:1},
 TSM:{n:'Miómero de triple fuerza',t:{is:0},sl:{is:6},c:0,tech:'is',ev:1},
 JB:{n:'Impulsor de salto (+2 PM de salto)',t:'jb',sl:{is:2,clan:2},c:'jb',tech:'both',ev:1,loc:'legs'},
 HATCH:{n:'Hacha',t:'hatch',sl:'hatch',c:'hatch',tech:'both',ev:1}
};
/* valor de EQ[k].f para la tecnología (clan o no) y el tonelaje t del mech */
/* toneladas de armas de fuego directo de un diseño (para la computadora de adquisición de blancos: 1 t por cada 4 t IS / 5 t Clan, redondeando hacia arriba) */
const dfTons=d=>d.wp.reduce((a,[k])=>a+(WPN[k].direct?WPN[k].tn:0),0);
function eqVal(k,f,clan,tons,rating,dft){const e=EQ[k],v=e[f];
  if(v==='tc'){const n=Math.max(1,Math.ceil((dft||0)/(clan?5:4)-1e-9));return f==='c'?n*10000:n;}
  if(v==='masc'){const n=Math.max(1,Math.round(tons/(clan?25:20)+1e-9));return f==='c'?(rating||0)*n*1000:n;}
  if(v==='jb'){const n=Math.max(.5,Math.ceil(tons*.1*2-1e-9)/2);return f==='c'?Math.round(tons*400):n;}
  if(v==='hatch'){const n=Math.ceil(tons/15);return f==='c'?n*5000:n;}
  if(v&&typeof v==='object')return v[clan?'clan':'is']||0;return v||0;}
const eqAvail=(k,clan)=>{const e=EQ[k];return e.tech==='both'||(clan?e.tech==='clan':e.tech==='is');};
const eqOn=k=>!!EQ[k].ev;
/* ranuras fijas de estructura/blindaje especial/disipadores dobles (Compendium: Endo Steel y Ferro-Fibrous 14 IS / 7 Clan; disipador doble 3 IS / 2 Clan) */
const slEndo=clan=>clan?7:14,slFerro=clan=>clan?7:14,slDHS=clan=>clan?2:3;
/* CASE: ¿protege esta ubicación? Los Clan llevan CASE gratis en todas las ubicaciones; en la Esfera Interior debe montarse (solo torsos) */
function hasCase(u,loc){const d=u.d||u;if(d.clan)return true;return (d.eq||[]).some(([k,l])=>k==='CASE'&&l===loc);}
/* ¿sigue funcionando el equipo i del mech u? */
function eqOK(u,key,i){const d=u.d,eq=d.eq||[];for(let j=0;j<eq.length;j++){if(eq[j][0]!==key)continue;if(i!=null&&i!==j)continue;const loc=eq[j][1];if(u.gone[loc])continue;if(critItems(u,loc,'q').some(x=>x.i===j))continue;return true;}return false;}
