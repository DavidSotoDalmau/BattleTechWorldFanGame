/* ================= campaña ================= */
/* ================= universo: sistemas (datos), naves y viaje ================= */
/* Sistemas estelares: MegaMek Data © The MegaMek Team, licencia CC BY-NC-SA 4.0 (datos adaptados: posición, estrella, afiliación a lo largo del tiempo, población y estaciones de recarga). */
const SDATA=JSON.parse(document.getElementById('sysdata').textContent);
const FCODE=SDATA.f;
const FNAME={LA:'Mancomunidad Lirana',FS:'Federación de Soles',FC:'Mancomunidad Federada',DC:'Condominio de Draconis',CC:'Confederación de Capela',FWL:'Liga de Mundos Libres',FRR:'República Libre de Rasalhague',CS:'ComStar',IND:'Independiente',MOC:'Magistratura de Canopus',TC:'Concordato Tauriano',OA:'Alianza de los Mundos Exteriores',HL:'Liga Hanseática',MH:'Hegemonía Mariana',ABN:'Abandonado',UND:'Sin explorar',ARC:'Coalición Auriga',SIC:'Compacto de St. Ives',TD:'Dominios de Tortuga',NC:'Nueva Castilla',CIR:'Federación de Circinus',MERC:'Mercenario',PIR:'Piratas',CW:'Clan Lobo',CJF:'Clan Halcón de Jade',CSJ:'Clan Jaguar de Humo',CGB:'Clan Oso Fantasma',CNC:'Clan Gato Nova',CSV:'Clan Víbora de Acero',CDS:'Clan Zorro Marino'};
const FAC={};FCODE.forEach(c=>{const f=SDATA.fc[c]||[c,'#888888'];let col=f[1];if(c==='ABN'||c==='UND')col='#6b7680';if(c==='CS')col='#cdd3d8';FAC[c]={n:FNAME[c]||f[0],c:col};});
const SYS={},SYSK=[];
SDATA.s.forEach(r=>{const [k,n,x,y,sp,a0,p1,p2,st,ev]=r;SYS[k]={k,n,x,y,sp,a0:a0<0?null:FCODE[a0],pop:[p1,p2],st,ev,i:SYSK.length};SYSK.push(k);});
const monthIdx=ym=>Math.floor(ym/100)*12+(ym%100);
const dkey=()=>S?((+S.era||3025)+Math.floor(S.day/360))*100+1+Math.floor((S.day%360)/30):302501;
/* año desde el que existe un mech (MECHS[k].y; los del juego original no lo llevan y siempre están disponibles) */
const mechAvail=k=>{const m=MECHS[k];return !!m&&(!m.y||m.y<=Math.floor(dkey()/100));};
const EI=()=>dkey()>=304000?1:0;
function ownerAt(id,key){const q=SYS[id];let o=q.a0;for(let i=0;i<q.ev.length;i+=2){if(q.ev[i]>key)break;const f=q.ev[i+1];o=f<0?null:FCODE[f];}return o;}
const OWN=id=>ownerAt(id,dkey());
const POP=id=>SYS[id].pop[EI()]||0;
const inhab=id=>{const o=OWN(id);return POP(id)>0&&!!o&&o!=='ABN'&&o!=='UND';};
const stBits=id=>(SYS[id].st>>(EI()*2))&3;
const hasStation=id=>stBits(id)>0;
const HUB=()=>dkey()>=303203?'outreach':'galatea';
const ALIAS={atreus:'atreusfwl',hesperus:'hesperusii'};
const sysKey=k=>SYS[k]?k:(ALIAS[k]&&SYS[ALIAS[k]]?ALIAS[k]:null);
const hyp=(a,b)=>Math.hypot(SYS[a].x-SYS[b].x,SYS[a].y-SYS[b].y);
const EMPN={LA:'Casa Steiner',FS:'Casa Davion',DC:'Casa Kurita',CC:'Casa Liao',FWL:'Casa Marik',FC:'Mancomunidad Federada',FRR:'República de Rasalhague',TC:'Concordato Tauriano',MOC:'Magistratura de Canopus',OA:'Alianza de los Mundos Exteriores',HL:'Liga Hanseática',MH:'Hegemonía Mariana'};
const empOf=f=>EMPN[f]||'Cliente independiente';
/* Clanes y guerras */
const CLANCODES=['CW','CJF','CSJ','CGB','CNC','CSV','CDS','CHH','CBS','CFM','CMG','CSR','CCO','CGS','CIH','CSA','CSL','CB','CP','CCC'];
const isClan=c=>CLANCODES.includes(c);
const NATION={FS:'FED',LA:'FED',FC:'FED',DC:'DC',FRR:'DC',CC:'CC',SIC:'CC',FWL:'FWL',DA:'FWL',CS:'CS',MOC:'MOC',TC:'TC',OA:'OA'};
/* Preferencias de OmniMech por Clan (aproximadas) */
const CLANPREF={CJF:['STCP','TWP','THRP','EBJP','VULP','NOVP'],CW:['TWP','TWA','VULP','THRP','STCP','TWB'],CSJ:['LOKP','EBJP','PUMP','NOVP','VULA','THRP'],CGB:['DWLP','MSKP','VULP','THRP','TWA'],CSV:['VULP','VULA','LOKP','ULLP','PUMP'],CNC:['NOVP','VULA','ULLP','DSHP','STCP'],CDS:['DSHA','PUMP','ULLP','NOVP','STCP']};
function warOf(id,K){const q=SYS[id];if(!q.ev.length)return null;const km=monthIdx(K);let prev=q.a0;
  for(let i=0;i<q.ev.length;i+=2){const ym=q.ev[i],nw=q.ev[i+1]<0?null:FCODE[q.ev[i+1]],dm=monthIdx(ym)-km;
    if(dm>=-5&&dm<=3&&prev&&nw&&prev!==nw){const pc=isClan(prev),nc=isClan(nw),np=NATION[prev],nn=NATION[nw];
      if(pc||nc||(np&&nn&&np!==nn))return {prev,nw,ym,dm,clan:pc?prev:nc?nw:null};}
    prev=nw;}
  return null;}
function warName(K){return K>=302808&&K<303001?'Cuarta Guerra de Sucesión':K>=303900&&K<304002?'Guerra de 3039':K>=304908&&K<305905?'Invasión Clan':K>=305905&&K<306101?'Operación Bulldog':'';}
function eraName(K){return K<302808?'Paz armada tras la Tercera Guerra de Sucesión':K<303001?'Cuarta Guerra de Sucesión':K<303900?'Años de reconstrucción':K<304002?'Guerra de 3039':K<304908?'Mancomunidad Federada: década de paz':K<305206?'Invasión Clan (Operación Revival)':K<305905?'Tregua de Tukayyid':K<306101?'Operación Bulldog':'Después de la invasión';}
/* Cronología (fechas: Sarna.net / BattleTech.com). yr: solo se muestra el año. */
const END_KEY=306101;
const TL=[
 {k:302808,t:'Boda de Hanse Davion y Melissa Steiner',b:'El 20 de agosto de 3028 se casan en Terra el Príncipe de la Federación de Soles y la heredera lirana. Comienza la Cuarta Guerra de Sucesión: la Federación de Soles y la Mancomunidad Lirana atacan Capela y Draconis.'},
 {k:302907,yr:1,t:'Nace el Compacto de St. Ives (3029)',b:'Parte de la Confederación de Capela se separa en plena guerra. ComStar interdicta a la Federación de Soles.'},
 {k:303001,t:'Termina la Cuarta Guerra de Sucesión',b:'Cese de hostilidades en enero de 3030. Capela pierde buena parte de su territorio y Draconis más de cincuenta mundos; un corredor de mundos conquistados une a la Federación con la Mancomunidad Lirana. Los Dragones de Wolf reciben Outreach.'},
 {k:303107,yr:1,t:'Tikonov se une a la Federación de Soles (3031)',b:'La República Libre de Tikonov vota integrarse en la Federación.'},
 {k:303203,t:'Outreach abre su sala de contratación',b:'En marzo de 3032 los Dragones de Wolf abren una sala provisional en Outreach. El centro del negocio mercenario empieza a pasar de Galatea a Outreach.'},
 {k:303403,t:'Nace la República Libre de Rasalhague',b:'El 13 de marzo de 3034 Haakon Magnusson se proclama Príncipe y Theodore Kurita lo acepta.'},
 {k:303907,yr:1,t:'Guerra de 3039',b:'La Mancomunidad Federada ataca el Condominio de Draconis. El conflicto dura hasta enero de 3040.'},
 {k:304001,t:'Acuerdos de Exeter',b:'El 19 de enero de 3040 termina la Guerra de 3039.'},
 {k:304107,yr:1,t:'Fuerzas Armadas de la Mancomunidad Federada (hacia 3041)',b:'Tras la guerra se unifican los ejércitos de la Federación y de la Mancomunidad Lirana.'},
 {k:304908,t:'Aparecen los Clanes',b:'En agosto de 3049 los Clanes Lobo, Halcón de Jade, Oso Fantasma y Jaguar de Humo arrasan reinos de la Periferia, a las puertas de la Esfera Interior.'},
 {k:305003,t:'Operación Revival: primera oleada',b:'Entre marzo y abril de 3050 los Clanes golpean con fuerza a la Mancomunidad Lirana, Rasalhague y Draconis. Sus OmniMechs y sus ritos de honor (batchall y zellbrigen) cambian la guerra.'},
 {k:305005,t:'Segunda oleada',b:'En mayo y junio de 3050 los Jaguares de Humo destruyen desde la órbita la ciudad de Edo, en Turtle Bay.'},
 {k:305006,t:'Tercera oleada',b:'Entre junio y julio de 3050.'},
 {k:305007,t:'Cuarta oleada',b:'De julio a octubre de 3050.'},
 {k:305111,t:'Quinta oleada',b:'De noviembre de 3051 a enero de 3052.'},
 {k:305201,t:'Batalla de Luthien',b:'Enero de 3052: Draconis y la Mancomunidad Federada defienden la capital del Condominio contra los Jaguares de Humo y los Gatos Nova.'},
 {k:305205,t:'Batalla de Tukayyid',b:'Del 1 al 21 de mayo de 3052, las Com Guards defienden Tukayyid frente a los siete Clanes invasores. Victoria de ComStar: la Tregua de Tukayyid frena a los Clanes quince años. ComStar contrata mercenarios para la defensa.',fx:'tukayyid'},
 {k:305206,t:'Sexta oleada',b:'El 4 de junio de 3052, apenas dos semanas después de Tukayyid, los Jaguares de Humo lanzan otra ofensiva.'},
 {k:305207,yr:1,t:'La Junta de Mercenarios se disuelve (3052)',b:'ComStar pierde credibilidad y nace la Comisión de Revisión y Fianza (MRBC), con sede en Outreach.'},
 {k:305210,yr:1,t:'Conferencia de Whitting (3052)',b:'Nace la Segunda Liga Estelar, con Sun-Tzu Liao como Primer Señor.'},
 {k:305407,yr:1,t:'Acuerdos de la MRBC (3054)',b:'Se firman los Acuerdos de Revisión y Fianza.'},
 {k:305905,t:'Operación Bulldog',b:'En mayo de 3059 la Segunda Liga Estelar lanza la Operación Bulldog contra el Clan Jaguar de Humo; el primer choque es en Hyner, el 15 de mayo.'},
 {k:306006,yr:1,t:'Operación Serpent (3060)',b:'La Fuerza de Tarea Serpent asalta Huntress, el mundo natal de los Jaguares de Humo, y los aniquila.'},
 {k:306010,yr:1,t:'El Gran Rechazo (3060)',b:'La invasión Clan termina oficialmente.'},
 /* preludio de la invasión (Sarna.net): se añaden al final para no desplazar los índices de las noticias guardadas; la Crónica las ordena por fecha */
 {k:304701,yr:1,t:'Rumores en la Periferia (3047)',b:'Los transportistas hablan de comerciantes desconocidos que compran información y suministros en los reinos de la Periferia. Nadie en la Esfera Interior les da importancia.'},
 {k:304908,t:'Batalla de The Rock',b:'El 13 de agosto de 3049 el Clan Lobo derrota en The Rock a un batallón de los Kell Hounds, al servicio de la Mancomunidad Lirana. Es uno de los primeros choques de la invasión.'},
 {k:304910,t:'Cae el último mundo de la Periferia',b:'En octubre de 3049 los Clanes terminan de conquistar los mundos periféricos. Pasan dos meses preparándose antes de entrar en la Esfera Interior.'}
];
function tukayyidContract(){
  S.specials=S.specials||[];const cls=['CJF','CW','CSJ','CGB','CNC','CSV','CDS'];
  const c={id:newId(),sys:'tukayyid',emp:'ComStar',df:2,types:['raid','amb','def'],done:0,salv:40,foe:'clan',cl:pick(cls),trans:100,noreq:true,special:'tukayyid',exp:monthIdx(305207),ctx:'Batalla de Tukayyid: defensa del camino a Terra',
    est:Math.round(compRating()*1.2*1200*1.1*repMul()*1.25*2/1000)*1000};
  S.specials.push(c);S.contracts.unshift(c);
}
function tlTick(){
  const k=dkey();if(S.tlk==null)S.tlk=k;if(k<=S.tlk)return;const a=S.tlk;S.tlk=k;S.news=S.news||[];
  TL.forEach((e,i)=>{if(e.k>a&&e.k<=k){jlog(e.t);S.news.push(i);if(e.fx==='tukayyid')tukayyidContract();}});
  if(k>=END_KEY&&!S.epi){S.epi=true;S.news.push('epi');}
}
/* tipo de estrella → días de punto de salto a 1 g y horas de recarga (ajuste con datos de BattleTechWiki) */
const SPL={O:0,B:1,A:2,F:3,G:4,K:5,M:6,L:7};
function spIdx(sp){const m=/^([OBAFGKML])(\d(?:\.\d)?)/.exec(sp);return m?SPL[m[1]]*10+parseFloat(m[2]):42;}
const TRPT=[[21,47],[32,18.75],[34,16.1],[35,14.94],[38,12.01],[40,10.43],[42,9.12],[43,8.53],[45,7.47],[46,7.01],[48,6.19],[50,5.48],[51,5.18],[54,4.31],[59,3.31]];
const RCPT=[[21,162],[32,173],[34,175],[35,176],[38,179],[40,181],[42,183],[43,184],[45,186],[46,187],[48,189],[50,191],[54,195],[59,200]];
function interp(P,x,lg){
  if(x<=P[0][0])return P[0][1];
  for(let i=1;i<P.length;i++){if(x<=P[i][0]){const a=P[i-1],b=P[i],t=(x-a[0])/(b[0]-a[0]);return lg?Math.exp(Math.log(a[1])+(Math.log(b[1])-Math.log(a[1]))*t):a[1]+(b[1]-a[1])*t;}}
  const L=P[P.length-1],K=P[P.length-2],d=Math.min(x,70)-L[0];
  return lg?L[1]*Math.exp(((Math.log(L[1])-Math.log(K[1]))/(L[0]-K[0]))*d):L[1]+((L[1]-K[1])/(L[0]-K[0]))*d;
}
const trOf=id=>interp(TRPT,spIdx(SYS[id].sp),true);
const rcOf=id=>Math.round(interp(RCPT,spIdx(SYS[id].sp),false));
const chargeDays=id=>hasStation(id)?1:rcOf(id)/24;
/* Junta de Revisión de Mercenarios: calificación simplificada (inspirada en la «calificación Dragoon») */
const EXPN=['Novato','Regular','Veterano','Élite'];
function expLevel(){const w=S.warriors;if(!w.length)return 0;const m=w.reduce((a,x)=>a+(x.g+x.p)/2,0)/w.length;return m>=5.5?0:m>=4.5?1:m>=3.5?2:3;}
const relLetter=r=>r>=85?'A':r>=70?'B':r>=50?'C':r>=30?'D':'F';
const REQ=[{exp:0,rel:0},{exp:0,rel:30},{exp:1,rel:50},{exp:2,rel:70}];
const reqOf=df=>REQ[df]||REQ[0];
const BONDP={A:5,B:8,C:12,D:16,F:25};
const repMul=()=>0.85+S.rep/250;
function mrbName(){return dkey()>=305207?'Comisión de Revisión y Fianza (MRBC)':'Junta de Revisión de Mercenarios (MRB)';}
function bondFor(c){if(c.noreq)return 0;return Math.round(c.est*c.types.length*BONDP[relLetter(S.mrb.rel)]/100/1000)*1000;}
function mrbSync(){if(!S.mrb)return;S.mrb.rel=Math.min(S.mrb.rel,S.rep);S.mrb.exp=Math.min(S.mrb.exp,expLevel());}
/* DropShips: masa, bahías, carga y empuje seguro/máximo (g) según BattleTechWiki. Precios: estimaciones propias. */
const DROPS={
 LEO:{n:'Leopard',t:1900,bays:4,ftr:2,cargo:34,g:2,gm:3,crew:9,c:30000000,pw:2},
 UNI:{n:'Union',t:3600,bays:12,ftr:2,cargo:74,g:1.5,gm:2.5,crew:14,c:55000000,pw:3},
 OVL:{n:'Overlord',t:9700,bays:36,ftr:6,cargo:132,g:1.5,gm:2.5,crew:43,c:200000000,pw:5}
};
/* JumpShips: masa, collares y precio (Scout, Merchant, Star Lord: BattleTechWiki; Invader: estimado). */
const JUMPS={
 SCO:{n:'Scout',t:90000,col:1,ftr:1,c:300000000},
 MER:{n:'Merchant',t:120000,col:2,ftr:2,c:400000000},
 INV:{n:'Invader',t:152000,col:3,ftr:2,c:600000000},
 SLD:{n:'Star Lord',t:274000,col:6,ftr:4,c:750000000},
 /* WarShips: también son naves de salto (collares y cazas estimados); se compran en el Astillero */
 W_FOX:{n:'Fox (WarShip)',t:100000,col:1,ftr:2,c:250000000,war:1,wk:'FOX'},
 W_LOL:{n:'Lola III (WarShip)',t:200000,col:2,ftr:4,c:500000000,war:1,wk:'LOL'},
 W_AVA:{n:'Avalon (WarShip)',t:450000,col:3,ftr:6,c:900000000,war:1,wk:'AVA'},
 W_WHW:{n:'Whirlwind (WarShip)',t:230000,col:2,ftr:4,c:600000000,war:1,wk:'WHW'},
 W_AEG:{n:'Aegis (WarShip)',t:500000,col:3,ftr:6,c:1100000000,war:1,wk:'AEG'}
};
/* Flota: el DropShip principal (S.ds) y los auxiliares (S.fleet). Las bahías, la carga de apoyo, los cazas y el almacén suman; el convoy viaja al empuje del más lento. */
const fleetKeys=()=>[(S&&S.ds)||'LEO',...((S&&S.fleet)||[])];
const fleetBays=()=>fleetKeys().reduce((a,k)=>a+DROPS[k].bays,0);
/* JumpShips propios: el principal (S.js) y los adicionales (S.jfleet); los collares y las bahías de cazas se suman */
const jumpBase=()=>S&&S.js&&JUMPS[S.js]?[S.js,...((S.jfleet||[]).filter(k=>JUMPS[k]))]:[];
const warKeys=()=>S?[...(S.ws&&S.ws.k?[S.ws.k]:[]),...(S.wfleet||[])].map(k=>'W_'+k).filter(k=>JUMPS[k]):[];
const jumpKeys=()=>[...jumpBase(),...warKeys()];   // los WarShips también cuentan como naves de salto
const jumpCol=()=>jumpKeys().reduce((a,k)=>a+JUMPS[k].col,0);
const fleetFtr=()=>fleetKeys().reduce((a,k)=>a+(DROPS[k].ftr||0),0)+jumpKeys().reduce((a,k)=>a+(JUMPS[k].ftr||0),0);   // cazas: todos los DropShips + todos los JumpShips
const fleetT=()=>fleetKeys().reduce((a,k)=>a+DROPS[k].t,0);
const fleetG=()=>Math.min(...fleetKeys().map(k=>DROPS[k].g));
const FLEETMAX=4;
const fleetCap=()=>S&&jumpKeys().length?jumpCol():FLEETMAX;
function shipMonthly(){let c=0;fleetKeys().forEach(k=>{const d=DROPS[k];c+=d.crew*1000+d.c*.0003;});jumpKeys().forEach(k=>{if(!JUMPS[k].war)c+=JUMPS[k].c*.0002;});(S.wfleet||[]).forEach(k=>{const d=JUMPS['W_'+k];if(d)c+=d.c*.0003+300*1200;});return Math.round(c);}
/* Ruta real de salto en salto: saltos de hasta 30 ly entre sistemas del catálogo; el tránsito al punto de salto va a 1 g / raíz(empuje). */
let ADJ=null;
function getAdj(){
  if(ADJ)return ADJ;const n=SYSK.length,g=new Map();
  SYSK.forEach((k,i)=>{const q=SYS[k],key=Math.floor(q.x/30)+','+Math.floor(q.y/30);if(!g.has(key))g.set(key,[]);g.get(key).push(i);});
  ADJ=Array.from({length:n},()=>[]);
  SYSK.forEach((k,i)=>{const q=SYS[k],gx=Math.floor(q.x/30),gy=Math.floor(q.y/30);
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const l=g.get((gx+a)+','+(gy+b));if(!l)continue;
      for(const j of l){if(j===i)continue;const o=SYS[SYSK[j]],d=Math.hypot(o.x-q.x,o.y-q.y);if(d<=30)ADJ[i].push([j,d]);}}});
  return ADJ;
}
function routeIdx(a,b){
  const adj=getAdj(),n=SYSK.length,ia=SYS[a].i,ib=SYS[b].i,dist=new Float64Array(n).fill(Infinity),prev=new Int32Array(n).fill(-1);
  dist[ia]=0;const h=[[0,ia]];
  const push=x=>{h.push(x);let i=h.length-1;while(i>0){const p=(i-1)>>1;if(h[p][0]<=h[i][0])break;[h[p],h[i]]=[h[i],h[p]];i=p;}};
  const pop=()=>{const t=h[0],l=h.pop();if(h.length){h[0]=l;let i=0;for(;;){let m=i;const L=2*i+1,R=L+1;if(L<h.length&&h[L][0]<h[m][0])m=L;if(R<h.length&&h[R][0]<h[m][0])m=R;if(m===i)break;[h[m],h[i]]=[h[i],h[m]];i=m;}}return t;};
  while(h.length){const [d,i]=pop();if(d>dist[i])continue;if(i===ib)break;
    for(const [j,dd] of adj[i]){const w=d+.5+dd/100+chargeDays(SYSK[j]);if(w<dist[j]){dist[j]=w;prev[j]=i;push([w,j]);}}}
  if(dist[ib]===Infinity)return null;
  const path=[];for(let i=ib;i!==-1;i=prev[i])path.push(i);return path.reverse();
}
const _pc=new Map();
function planTrip(a,b,via){
  via=via||[];const ck=a+'|'+b+'|'+via.join(',')+'|'+EI()+'|'+fleetKeys().join()+'|'+(jumpKeys().length?1:0);if(_pc.has(ck))return _pc.get(ck);
  const ds=DROPS[S.ds];let P=null;
  if(a!==b||via.length){let hops=[a];const pts=[a,...via,b];for(let q=1;q<pts.length&&hops;q++){if(pts[q-1]===pts[q])continue;const pa=routeIdx(pts[q-1],pts[q]);if(!pa){hops=null;break;}pa.slice(1).forEach(i=>hops.push(SYSK[i]));}
    if(hops&&hops.length>1){let D=0;for(let i=1;i<hops.length;i++)D+=hyp(hops[i-1],hops[i]);
      const jumps=hops.length-1,gF=fleetG(),out=trOf(a)/Math.sqrt(gF),inn=trOf(b)/Math.sqrt(gF),stops=hops.slice(1,-1).map(chargeDays),sum=stops.reduce((x,y)=>x+y,0);
      const days=Math.ceil(out+inn+sum+(jumpKeys().length?0:2)),fee=jumpKeys().length?0:Math.round(jumps*(25000+1500*D/jumps))*fleetKeys().length,fuel=Math.round((out+inn)*fleetT()*3);
      P={D,straight:hyp(a,b),jumps,hops,stops,out,inn,days,fee,fuel,cost:fee+fuel,via};}}
  if(_pc.size>500)_pc.clear();_pc.set(ck,P);return P;
}
/* el contratante adelanta el transporte hacia su sistema: se descuenta del fondo necesario para salir */
const trAdv=(dest,P)=>{const c=S.contracts.find(x=>x.id===S.active);return c&&c.sys===dest&&!c.paid&&c.trans>0&&P?Math.round(P.cost*c.trans/100):0;};
/* plazo de un contrato: el doble del viaje previsto (cubre tormentas, piratas y esperas) más tres semanas */
const dueDays=c=>{if(!c||c.sys===S.loc)return 30;const P=planTrip(S.loc,c.sys);return P?Math.ceil(P.days*2)+21:90;};
const riskAt=id=>clamp((.03+Math.hypot(SYS[id].x,SYS[id].y)/2500+((OWN(id)==='IND'||!inhab(id))?.04:0))*navFactor(),.02,.2);
let TRV=null;
function autoPirates(where){
  const T=TRV,ds=DROPS[S.ds],a=[d6(),d6()],b=[d6(),d6()],bb=rnd(4),ta=a[0]+a[1]+ds.pw,tb=b[0]+b[1]+bb,diff=ta-tb;
  let res,text,win=false;
  if(diff>=1){win=true;const g=(20+rnd(80))*1000;T.X.cost-=g;res='Piratas rechazados';text=`Tu ${ds.n} los obliga a retirarse. Recuperas material por valor de ${fmt(g)} C.`;}
  else if(diff>=-2){const c=(40+rnd(110))*1000,dd=1+rnd(3);T.X.cost+=c;T.X.days+=dd;res='Combate breve';text=`Escaramuza sin bajas graves. Reparaciones: ${fmt(c)} C y ${dd} día(s) de retraso.`;}
  else{const c=Math.min(S.cb,(150+rnd(250))*1000),dd=2+rnd(4);T.X.cost+=c;T.X.days+=dd;res='Rescate pagado';text=`Te inmovilizan y pagas ${fmt(c)} C para seguir viaje. Retraso de ${dd} días.`;}
  T.ev.push({k:'duel',title:`Emboscada pirata en ${where}`,a,b,ab:ds.pw,bb,ta,tb,win,res,text});
}
function rollTravelEvent(risk,where){
  if(Math.random()>=risk)return null;const r=Math.random(),T=TRV;
  if(r<.55)return {t:'pirates',where};
  if(r<.8){const dd=1+rnd(3);T.X.days+=dd;T.ev.push({k:'txt',t:`Tormenta solar cerca de ${where}: ${dd} día(s) de espera.`});}
  else{const c=(20+rnd(40))*1000;T.X.cost+=c;T.ev.push({k:'txt',t:`Inspección y tasas en ${where}: ${fmt(c)} C.`});}
  return null;
}
function travelStart(dest,ids,via){
  const from=S.loc,P=planTrip(from,dest,via),ds=DROPS[S.ds];
  TRV={from,dest,ids:[...ids],P,ev:[],X:{cost:0,days:0},days:0,st:0,enc:null};
  TRV.ev.push({k:'sec',t:`Viaje: ${SYS[from].n} → ${SYS[dest].n}`});
  TRV.ev.push({k:'txt',t:`${Math.round(P.D)} años luz de ruta (${Math.round(P.straight)} en línea recta) en ${P.jumps} salto${P.jumps>1?'s':''}. ${jumpKeys().length?'Viajas con tu propio JumpShip.':'Contratas pasaje en un JumpShip comercial.'}`});
  return travelStep();
}
function travelStep(){
  const T=TRV,P=T.P,ds=DROPS[S.ds];
  const check=(risk,where)=>{const e=rollTravelEvent(risk,where);if(e){T.enc=e;return true;}return false;};
  for(;;){
    if(T.st===0){T.days+=P.out;T.ev.push({k:'txt',t:`La ${ds.n} acelera hacia el punto de salto de ${SYS[T.from].n}: ${P.out.toFixed(1)} días a ${ds.g} g.`});T.st=1;
      if(check(riskAt(T.from),'el punto de salto de '+SYS[T.from].n))return {pause:true};continue;}
    if(T.st>=1&&T.st<=P.jumps){const i=T.st,h=P.hops[i];T.st++;
      if(i<P.jumps){const d=P.stops[i-1];T.days+=d;
        T.ev.push({k:'txt',t:`Salto ${i}/${P.jumps} (${Math.round(hyp(P.hops[i-1],h))} ly) a ${esc(SYS[h].n)}: ${hasStation(h)?'estación de recarga (1 día)':'recarga con vela solar ('+d.toFixed(1)+' días)'}.`});
        if(check(.04,SYS[h].n))return {pause:true};}
      else T.ev.push({k:'txt',t:`Salto ${i}/${P.jumps}: emerges en ${SYS[T.dest].n}.`});
      continue;}
    if(T.st===P.jumps+1){T.days+=P.inn;T.ev.push({k:'txt',t:`La ${ds.n} se separa del JumpShip y desciende al planeta: ${P.inn.toFixed(1)} días.`});T.st++;
      if(check(riskAt(T.dest),'el punto de salto de '+SYS[T.dest].n))return {pause:true};continue;}
    return {done:true,ev:travelFinish()};
  }
}
function travelFinish(){
  const T=TRV,P=T.P,from=T.from,dest=T.dest,ids=T.ids,ev=T.ev,X=T.X;
  const total=Math.ceil(T.days+X.days),spent=P.cost+X.cost;
  {const ac=S.contracts.find(x=>x.id===S.active);if(ac&&!ac.paid)ac.tcost=(ac.tcost||0)+spent;}
  S.cb-=spent;S.loc=dest;S.sel=dest;
  S.mechs.forEach(m=>{if(m.sys===from&&ids.includes(m.id))m.sys=dest;});
  S.mechs.forEach(m=>{if(m.sys!==dest&&m.pilot)m.pilot=null;});
  addDays(total);
  ev.push({k:'sec',t:'Llegada'});
  ev.push({k:'txt',t:`<b>${total} días</b> de viaje. Coste total: <b>${fmt(spent)} C</b> (pasaje ${fmt(P.fee)}, combustible ${fmt(P.fuel)}${X.cost?', imprevistos y reparaciones '+fmt(X.cost):''}). Mechs a bordo: ${ids.length}.`});
  const c=S.contracts.find(x=>x.id===S.active);
  if(c&&c.sys===dest){
    if(S.day>c.due){ev.push({k:'txt',t:`<b class="bad">Llegas tarde:</b> ${esc(c.emp)} rescinde el contrato${c.bond?' y la Junta retiene tu fianza de '+fmt(c.bond)+' C':''}.`});{const fn=breachContract(c);if(fn)ev.push({k:'txt',t:`<span class="bad">Ruptura de contrato:</span> multa de ${fmt(fn)} C y no podrás contratar durante 30 días.`});}S.contracts=S.contracts.filter(x=>x!==c);S.active=null;S.rep=Math.max(0,S.rep-5);if(S.mrb)S.mrb.bad++;}
    else if(!c.paid&&c.trans>0){const r=Math.round((c.tcost||P.cost)*c.trans/100);S.cb+=r;c.paid=true;ev.push({k:'txt',t:`${esc(c.emp)} te reembolsa el ${c.trans} % del transporte: <b>${fmt(r)} C</b>.`});}
    else ev.push({k:'txt',t:'Has llegado a tiempo al destino del contrato.'});
  }
  mrbSync();jlog(`Viaje a ${SYS[dest].n}: ${total} días, ${fmt(spent)} C.`);save();
  return ev;
}
function doTravel(dest,ids){let r=travelStart(dest,ids);while(r.pause){autoPirates(TRV.enc.where);TRV.enc=null;r=travelStep();}return r.ev;}

