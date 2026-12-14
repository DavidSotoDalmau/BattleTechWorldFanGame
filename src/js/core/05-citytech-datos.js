/* ================= CityTech: edificios, vehículos e infantería ================= */
/* CityTech (1986): FC 15/40/90/120; PM de entrada 2/3/4/5; modificador de pilotaje 0/+1/+2/+5; modificador de fuego 0/+1/+2/+3; fracción del daño al edificio que se pasa a la infantería de dentro */
const BLD={bl:{n:'Edificio ligero',cf:15,h:1,pm:0,fm:0,inf:.75},bm:{n:'Edificio medio',cf:40,h:2,pm:1,fm:1,inf:.5},bh:{n:'Edificio pesado',cf:90,h:3,pm:2,fm:2,inf:.25},bx:{n:'Edificio reforzado',cf:120,h:2,pm:5,fm:3,inf:0}};
const isBld=t=>!!BLD[t];
Object.assign(WPN,{
 IRF:{n:'Fusiles de infantería',dmg:1,heat:0,r:[1,2,3],min:0,sl:0,c:0,inf:1,ap:1,gs:5},
 ISR:{n:'Lanzamisiles de infantería',dmg:2,heat:0,r:[2,4,6],min:0,sl:0,c:0,inf:1,ap:1,gs:2},
 ILS:{n:'Láseres de infantería',dmg:1,heat:0,r:[1,2,3],min:0,sl:0,c:0,inf:1,gs:5},
 IEM:{n:'Láser y SRM de armadura',dmg:2,heat:0,r:[1,2,3],min:0,sl:0,c:0,inf:1,ap:1,gs:5}});
['MG','SRM2','SRM4','SRM6','CSSRM2','CSSRM4','CSSRM6','CLB10X'].forEach(k=>{if(WPN[k])WPN[k].ap=1;});
const LOCV={F:'Frontal',L:'Costado izq.',R:'Costado der.',B:'Trasero',T:'Torreta'};
const VEHS={
 SCRP:{n:'Scorpion',v:'Tanque ligero',t:25,mv:'tr',w:4,hs:0,j:0,ar:{F:20,L:15,R:15,B:10,T:10},is:{F:3,L:3,R:3,B:3,T:3},wp:[['AC5','T'],['MG','F']],am:[['AC5','T',2],['MG','F',1]],c:900000},
 SALD:{n:'Saladin',v:'Aerodeslizador',t:35,mv:'hv',w:7,hs:0,j:0,ar:{F:25,L:18,R:18,B:12,T:14},is:{F:4,L:4,R:4,B:4,T:4},wp:[['AC10','T'],['MG','F']],am:[['AC10','T',2],['MG','F',1]],c:1300000},
 PEGA:{n:'Pegasus',v:'Aerodeslizador',t:35,mv:'hv',w:8,hs:0,j:0,ar:{F:22,L:16,R:16,B:10,T:12},is:{F:4,L:4,R:4,B:4,T:4},wp:[['SRM6','T'],['LRM10','T'],['MG','F']],am:[['SRM6','T',2],['LRM10','T',2],['MG','F',1]],c:1500000},
 COND:{n:'Condor',v:'Aerodeslizador',t:50,mv:'hv',w:7,hs:0,j:0,ar:{F:32,L:24,R:24,B:16,T:18},is:{F:5,L:5,R:5,B:5,T:5},wp:[['ML','T'],['ML','T'],['SRM4','F']],am:[['SRM4','F',2]],c:1800000},
 VEDT:{n:'Vedette',v:'Tanque medio',t:50,mv:'tr',w:4,hs:0,j:0,ar:{F:36,L:28,R:28,B:20,T:24},is:{F:5,L:5,R:5,B:5,T:5},wp:[['AC10','T'],['MG','F']],am:[['AC10','T',3],['MG','F',1]],c:1700000},
 MANT:{n:'Manticore',v:'Tanque pesado',t:60,mv:'tr',w:4,hs:0,j:0,ar:{F:40,L:32,R:32,B:22,T:28},is:{F:6,L:6,R:6,B:6,T:6},wp:[['PPC','T'],['SRM6','T'],['ML','F']],am:[['SRM6','T',2]],c:2700000},
 SWFT:{n:'Swift Wind',v:'Coche explorador (ruedas)',t:20,mv:'wh',w:7,hs:0,j:0,ar:{F:16,L:12,R:12,B:8,T:8},is:{F:3,L:3,R:3,B:3,T:3},wp:[['MG','F'],['SRM2','T']],am:[['MG','F',1],['SRM2','T',2]],c:600000},
 MULE:{n:'Mula blindada',v:'Camión de apoyo (ruedas)',t:40,mv:'wh',w:5,hs:0,j:0,ar:{F:26,L:20,R:20,B:14,T:16},is:{F:5,L:5,R:5,B:5,T:5},wp:[['LRM10','T'],['MG','F']],am:[['LRM10','T',2],['MG','F',1]],c:1100000},
 SRMC:{n:'Transporte de SRM',v:'Tanque de apoyo',t:60,mv:'tr',w:4,hs:0,j:0,ar:{F:30,L:24,R:24,B:16,T:20},is:{F:6,L:6,R:6,B:6,T:6},wp:[['SRM6','T'],['SRM6','T'],['SRM6','T'],['MG','F']],am:[['SRM6','T',4],['MG','F',1]],c:2200000},
 LRMC:{n:'Transporte de LRM',v:'Tanque de apoyo',t:60,mv:'tr',w:3,hs:0,j:0,ar:{F:30,L:24,R:24,B:16,T:20},is:{F:6,L:6,R:6,B:6,T:6},wp:[['LRM20','T'],['LRM20','T'],['MG','F']],am:[['LRM20','T',3],['MG','F',1]],c:2400000},
 DEMO:{n:'Demolisher',v:'Tanque de asalto',t:80,mv:'tr',w:3,hs:0,j:0,ar:{F:56,L:44,R:44,B:30,T:40},is:{F:8,L:8,R:8,B:8,T:8},wp:[['AC20','T'],['AC20','T']],am:[['AC20','T',4]],c:3600000}};
const INFS={
 IRFP:{n:'Pelotón de fusileros',v:'Infantería a pie',n0:28,w:1,j:0,pd:.18,t:0,hs:0,ar:{},is:{},wp:[['IRF','T']],am:[],c:150000},
 ISRP:{n:'Pelotón lanzamisiles',v:'Infantería a pie',n0:21,w:1,j:0,pd:.55,t:0,hs:0,ar:{},is:{},wp:[['ISR','T']],am:[],c:260000},
 IMTP:{abm:1,n:'Pelotón motorizado',v:'Infantería motorizada',n0:24,w:3,j:0,pd:.18,t:0,hs:0,ar:{},is:{},wp:[['IRF','T']],am:[],c:200000},
 ELEM:{n:'Punto de Elementales',v:'Armadura de combate Clan',n0:5,w:1,j:3,pd:2.2,hard:4,clan:1,t:0,hs:0,ar:{},is:{},wp:[['IEM','T']],am:[],c:0},
 IJPP:{abm:1,n:'Pelotón de salto',v:'Infantería de salto',n0:20,w:3,j:3,pd:.3,t:0,hs:0,ar:{},is:{},wp:[['ILS','T']],am:[],c:320000}};
function kRating(d,kind){if(kind==='inf')return Math.round(d.n0*(d.pd*5+.8)*(d.hard?2:1));let f=0;d.wp.forEach(([w])=>{const W=WPN[w];f+=(W.cl?W.cl*W.dmg*.6:W.dmg)*(W.r[1]>=10?1.15:1);});return Math.round(d.t*1.2+f*5+Object.values(d.ar).reduce((a,b)=>a+b,0)/10+d.w*4);}
const uRating=u=>u.kind?kRating(u.d,u.kind):rating(u.key);
function urbanForce(target,ef){
  const out=mechForce(target*.55,false,null,ef).map(k=>({k,kind:'mech'}));let rest=target*.5,g=0;const vk=Object.keys(VEHS).filter(k=>!VEHS[k].fix),ik=Object.keys(INFS).filter(k=>!INFS[k].clan);
  while(rest>25&&g++<40&&out.length<12){const inf=Math.random()<.45,k=pick(inf?ik:vk),r=kRating(inf?INFS[k]:VEHS[k],inf?'inf':'veh');if(r>rest*1.4&&out.length>=3)continue;out.push({k,kind:inf?'inf':'veh'});rest-=r;}
  return out;
}
const urbP=sys=>{const p=POP(sys);return p>=5e8?.55:p>=1e8?.4:p>=2e7?.25:.1;};
function genCity(W=15,H=17){
  const M={W,H,t:{},bd:{}},all=[],blk={};
  for(let x=0;x<W;x++)for(let y=0;y<H;y++){const {q,r}=fromOff(x,y);all.push([q,r]);M.t[hk(q,r)]='c';}
  for(const [q,r] of all){const o=toOff(q,r),x=o.x,y=o.y,k=hk(q,r);
    if(x%5===2||y%5===2||y<=1||y>=H-2||x===0||x===W-1){M.t[k]=(Math.random()<.04&&y>2&&y<H-3)?'ru':'rd';continue;}
    const bk=Math.floor(x/5)+','+Math.floor(y/5);
    if(!blk[bk]){const rr=Math.random();blk[bk]=rr<.14?'park':rr<.5?'bl':rr<.8?'bm':rr<.94?'bh':'bx';}
    const ty=blk[bk];
    if(ty==='park'){M.t[k]=Math.random()<.5?'lw':'c';continue;}
    if(Math.random()<.12){M.t[k]='c';continue;}
    const t2=Math.random()<.2?(ty==='bl'?'bm':ty==='bx'?'bh':ty):ty;
    M.t[k]=t2;M.bd[k]={cf:BLD[t2].cf,max:BLD[t2].cf};}
  return M;
}
function moveCost(u,t){
  if(t==='c'||t==='rd')return 1;
  if(u.kind==='veh'){const m=u.d.mv;
    if(t==='lw')return m==='hv'?1:m==='wh'?3:2;
    if(t==='hl')return m==='hv'?1:m==='tr'?2:3;
    if(t==='dp')return m==='hv'?1:m==='tr'?2:3;
    if(t==='ic')return m==='wh'?2:1;
    if(t==='sw')return m==='hv'?1:m==='tr'?3:99;
    if(t==='la')return m==='hv'?1:99;
    if(t==='mt')return 99;
    if(t==='ro')return m==='tr'?2:m==='hv'?1:99;
    if(t==='ru')return m==='tr'?2:m==='hv'?2:99;
    return 99;}
  if(u.kind==='inf'){if(t==='la')return 99;return t==='hw'||t==='ro'||t==='wa'||t==='hl'||t==='dp'||t==='sw'?2:t==='mt'?3:1;}
  return COST[t]||1;
}
function bproxy(id){
  B.bpx=B.bpx||{};const k=id.slice(2);let p=B.bpx[id];
  if(!p){const [q,r]=k.split(',').map(Number);p=B.bpx[id]={id,side:'n',kind:'bld',q,r,f:0,tw:0,pilot:{name:'',g:0,p:0,w:0},d:{n:'Edificio',v:'',t:0,w:0,j:0,hs:0,wp:[],am:[]},moved:'stand',hexes:0,prone:false,shut:true,unc:false,dead:false,retired:false,gone:{},is:{},ar:{},heat:0,turnHeat:0,dmgPhase:0,crit:{},ammo:[]};}
  const bd=B.map.bd&&B.map.bd[k];if(!bd||!isBld(B.map.t[k]))p.dead=true;else p.d.n=BLD[B.map.t[k]].n+' (FC '+bd.cf+')';
  return p;
}
function bldCollapse(k,cf0,heavy){
  const bd=B.map.bd&&B.map.bd[k];if(!bd)return;const base=heavy&&(bd.bs!=null?bd.bs:(bd.bs=Math.random()<.34)),bt=BLD[B.map.t[k]]||{h:1},c0=cf0!=null?cf0:(bd.cfp!=null?bd.cfp:bd.max),dmg=Math.max(1,Math.ceil(c0/10))*bt.h,[q,r]=k.split(',').map(Number);
  B.map.t[k]='ru';delete B.map.bd[k];if(B.bpx&&B.bpx['b:'+k])B.bpx['b:'+k].dead=true;
  if(typeof arBldGone==='function')arBldGone(k);
  evt({k:'bcol',dmg});blog('<b class="bad">¡El edificio se derrumba!</b>');
  for(const u of B.units.filter(x=>isAlive(x)&&x.q===q&&x.r===r&&x.kind!=='bld')){
    const d=u.kind==='inf'?dmg*3:dmg;
    blog(`${ln(u)} queda sepultado: ${d} de daño.`);let rem=d;
    while(rem>0&&isAlive(u)){const g=Math.min(5,rem);hitAt(u,'front',g,true);rem-=g;}
    if(isAlive(u)&&!u.kind&&!u.prone)psr(u,0,'derrumbe');
    if(isAlive(u)&&!u.kind&&base)bldBasement(u);}
}
/* Sótano (CityTech p.39): 1/3 de los edificios lo tienen; si el mech (más pesado que el FC) cae por el derrumbe, 2D6:
   2-4 doble daño a las piernas; 5-9 daño = tonelaje/10; 10-12 aterriza de pie. */
function bldBasement(u){
  const roll=r2();blogl(`${ln(u)} cae al sótano: 2D6 ${roll}.`);
  if(roll>=10){blog(`${ln(u)} aterriza de pie en el sótano.`);return;}
  let dmg=Math.ceil((u.d.t||0)/10)*(roll<=4?2:1);blog(`<b class="bad">${ln(u)} cae al sótano: ${dmg} de daño a las piernas.</b>`);
  while(dmg>0&&isAlive(u)){const g=Math.min(5,dmg);hitAt(u,Math.random()<.5?'left':'right',g,true);dmg-=g;}
  if(isAlive(u)&&!u.prone)fall(u,'sótano');
}
function bldHit(t,dmg){
  const k=hk(t.q,t.r),bd=B.map.bd&&B.map.bd[k];if(!bd){t.dead=true;return 'Edificio';}
  const c0=bd.cf,bt=BLD[B.map.t[k]],nm=bt.n;bd.cf=Math.max(0,bd.cf-dmg);
  evt({k:'bloc',n:nm,dmg,c0,c1:bd.cf,max:bd.max});
  /* la infantería de dentro recibe una fracción del daño dirigido al edificio (3/4, 1/2, 1/4, 0) */
  const pass=Math.floor(dmg*(bt.inf||0));
  if(pass>0)for(const u of B.units.filter(x=>x.kind==='inf'&&isAlive(x)&&x.q===t.q&&x.r===t.r)){blog(`${ln(u)} sufre ${pass} de daño por el impacto en el edificio.`);infHit(u,pass);}
  if(bd.cf<=0)bldCollapse(k);return 'Edificio';
}
/* un blanco dentro de un edificio: el edificio absorbe FC/10 (FC al inicio de la fase) por atacante antes de que el daño llegue a la unidad */
function bldAbsorb(t,dmg){
  if(t.kind==='bld'||!B.map.bd)return dmg;const k=hk(t.q,t.r),bd=B.map.bd[k];if(!bd||!isBld(B.map.t[k]))return dmg;
  const ab=Math.min(dmg,Math.floor((bd.cfp!=null?bd.cfp:bd.cf)/10));if(ab<=0)return dmg;
  bd.cf=Math.max(0,bd.cf-ab);blogl(`El edificio absorbe ${ab} de daño que iba a ${ln(t)} (FC ${bd.cf}).`);if(bd.cf<=0)bldCollapse(k);return dmg-ab;
}
const bldSnap=()=>{if(B&&B.map&&B.map.bd)for(const k in B.map.bd)B.map.bd[k].cfp=B.map.bd[k].cf;};
/* cruzar un muro: tirada de pilotaje (0/+1/+2/+5 según el edificio); fallo = daño por el frente igual al FC actual/10; el edificio recibe tonelaje/10 */
function bldWall(u,k,why){
  const bd=B.map.bd&&B.map.bd[k];if(!bd||!isBld(B.map.t[k])||!isAlive(u))return;
  const bt=BLD[B.map.t[k]],wt=u.d.t||0,use=Math.ceil(wt/10),need=u.pilot.p+bt.pm,roll=r2();
  if(roll<need){const d=Math.floor(bd.cf/10);blogl(`${ln(u)} ${why}: tirada de pilotaje ${roll} (necesita ${need}) → falla, ${d} de daño.`);let rem=d;while(rem>0&&isAlive(u)){const g=Math.min(5,rem);hitAt(u,'front',g,true);rem-=g;}}
  else blogl(`${ln(u)} ${why}: tirada de pilotaje ${roll} (necesita ${need}).`);
  if(!isAlive(u))return;
  const c0=bd.cf;bd.cf=Math.max(0,bd.cf-use);blogl(`Edificio: FC ${c0}→${bd.cf}.`);if(bd.cf<=0)bldCollapse(k,c0);
}
/* movimiento por edificios: cada muro cruzado (entrar, salir o pasar entre hexes del mismo edificio) cuesta una tirada. */
function bldMove(u,q0,r0,ph){
  if(!B||!B.map||!B.map.bd||u.kind==='inf'||u.kind==='bld'||!isAlive(u))return;
  const seq=[{q:q0,r:r0},...ph.filter(h=>h.q!==q0||h.r!==r0)];
  for(let i=1;i<seq.length&&isAlive(u);i++){
    const pk=hk(seq[i-1].q,seq[i-1].r),ck=hk(seq[i].q,seq[i].r),pb=B.map.bd[pk]&&isBld(B.map.t[pk]),cb=B.map.bd[ck]&&isBld(B.map.t[ck]);
    if(pb&&(!cb||pk!==ck))bldWall(u,pk,'sale del edificio');
    if(cb&&pk!==ck&&isAlive(u)){
      const bd=B.map.bd[ck],wt=u.d.t||0;
      if(wt>bd.cf){blog(`${ln(u)} entra en un edificio que no soporta su peso (${wt} t, FC ${bd.cf}).`);bldCollapse(k_(ck),bd.cf,true);}
      else bldWall(u,ck,'entra en el edificio');}
  }
}
const k_=k=>k;
const VT={front:{2:'F*',3:'R',4:'F',5:'F',6:'F',7:'F',8:'F',9:'F',10:'L',11:'T',12:'T'},
 left:{2:'L*',3:'F',4:'L',5:'L',6:'L',7:'L',8:'L',9:'L',10:'B',11:'T',12:'T'},
 right:{2:'R*',3:'F',4:'R',5:'R',6:'R',7:'R',8:'R',9:'R',10:'B',11:'T',12:'T'},
 rear:{2:'B*',3:'L',4:'B',5:'B',6:'B',7:'B',8:'B',9:'B',10:'R',11:'T',12:'T'}};
function vehCrit(t,ev){
  const die=d6();let res='';
  if(die===1){t.stun=3;res='tripulación aturdida (no actúa 2 turnos)';}
  else if(die===2||die===5&&!t.d.am.length){const ok=t.d.wp.map((w,i)=>i).filter(i=>!t.wout.includes(i));if(ok.length){const i=pick(ok);t.wout.push(i);res='arma destruida: '+WPN[t.d.wp[i][0]].n;}else res='sin efecto';}
  else if(die===3){t.mot=Math.min(3,Math.max(t.mot,1)+(t.mot>=1?1:0));res='avería en el sistema de movimiento';}
  else if(die===4){t.pilot.w++;res='tripulación herida';if(t.pilot.w>=6){t.dead=true;res='tripulación muerta: vehículo destruido';}}
  else if(die===5){t.dead=true;res='¡explosión de munición!';}
  else{if(t.d.am.length){t.dead=true;res='¡explosión de munición o combustible!';}else{t.dead=true;res='tripulación muerta';}}
  if(res)blog(`${ln(t)}: ${res}.`);ev.crit={die,res};if(t.dead)blog(`${ln(t)} queda destruido.`);
}
function vehHit(t,side,dmg){
  const roll=r2(),dice=LD.slice(),code=VT[side][roll];let loc=code[0];const star=code.length>1;
  if(loc==='T'&&(t.gone.T||!t.d.ar.T))loc='F';
  const a0=t.ar[loc],i0=t.is[loc];t.dmgPhase+=dmg;
  const ab=Math.min(a0,dmg);t.ar[loc]-=ab;const rem=dmg-ab,pen=rem>0;
  const ev={k:'vloc',side,dice,roll,loc,star,dmg,u:t.d.n,us:t.side,note:'',crit:null,mot:null};evt(ev);
  if(pen)t.is[loc]=Math.max(0,t.is[loc]-rem);
  ev.note=`blindaje ${a0}→${t.ar[loc]}`+(pen?` · estructura ${i0}→${t.is[loc]}`:'');
  if(t.is[loc]<=0){
    if(loc==='T'){t.gone.T=true;t.d.wp.forEach(([k,l],i)=>{if(l==='T'&&!t.wout.includes(i))t.wout.push(i);});blog(`${ln(t)}: ¡torreta destruida!`);}
    else{t.dead=true;blog(`${ln(t)} queda destruido.`);return LOCV[loc];}}
  if(!t.dead&&pen){const cd=r2(),cdd=LD.slice();ev.crit={dice:cdd,roll:cd,die:0,res:''};
    if(cd>=(star?6:8)){const e2={};vehCrit(t,e2);ev.crit.die=e2.crit.die;ev.crit.res=e2.crit.res;}}
  if(!t.dead&&pen&&(loc==='L'||loc==='R')&&t.d.mv!=='hv'||(!t.dead&&pen&&t.d.mv==='hv'&&(loc==='L'||loc==='R'))){
    const mr=r2(),md=LD.slice();let res='';
    if(mr>=12){t.mot=3;res='inmovilizado';}else if(mr>=10){t.mot=Math.max(t.mot,2);res='daño motriz grave (movimiento a la mitad)';}else if(mr>=8){t.mot=Math.max(t.mot,1);res='daño motriz leve (−1 PM)';}
    ev.mot={dice:md,roll:mr,res};if(res)blog(`${ln(t)}: ${res}.`);}
  return LOCV[loc];
}
function infHit(t,dmg,w){
  const tt=B.map.t[hk(t.q,t.r)],cover=isBld(tt)||tt==='hw',ap=!!(w&&w.ap);
  let kills=ap?Math.ceil(dmg*1.5):Math.ceil(dmg/2);if(cover)kills=Math.ceil(kills/2);else if(!t.d.hard&&(tt==='c'||tt==='rd'||tt==='ic'))kills*=2;   /* CityTech p.36: a cielo abierto el daño a la infantería se duplica */if(t.d.hard)kills=Math.ceil(kills/t.d.hard);kills=Math.min(kills,t.n);t.n-=kills;t.dmgPhase+=dmg;
  evt({k:'iloc',dmg,ap,cover,kills,left:t.n,n0:t.d.n0,u:t.d.n,us:t.side});
  if(t.n<=0){t.dead=true;blog(`${ln(t)} queda aniquilado.`);}
  return 'Pelotón';
}
function hpK(u){
  if(u.kind==='inf')return u.n/u.d.n0;
  if(u.kind==='bld'){const bd=B.map.bd&&B.map.bd[hk(u.q,u.r)];return bd?bd.cf/bd.max:0;}
  let c=0,m=0;for(const l in u.fresh.ar){c+=u.ar[l]+u.is[l];m+=u.fresh.ar[l]+u.fresh.is[l];}return m?c/m:0;
}
function mkVeh(id,side,key,crew){
  const d=VEHS[key];return {id,side,kind:'veh',key,d,mech:null,pilot:crew,ar:{...d.ar},is:{...d.is},gone:{},crit:{},ammo:d.am.map(a=>a[2]*WPN[a[0]].am),fresh:{ar:{...d.ar},is:{...d.is}},heat:0,turnHeat:0,q:0,r:0,f:0,tw:0,moved:'stand',hexes:0,mpLeft:0,prone:false,shut:false,unc:false,dead:false,retired:false,done:false,dmgPhase:0,k:0,mot:0,wout:[],sens:0};
}
function mkInf(id,side,key,crew){
  const d=INFS[key];return {id,side,kind:'inf',key,d,mech:null,pilot:crew,n:d.n0,ar:{},is:{},gone:{},crit:{},ammo:[],fresh:{ar:{},is:{}},heat:0,turnHeat:0,q:0,r:0,f:0,tw:0,moved:'stand',hexes:0,mpLeft:0,prone:false,shut:false,unc:false,dead:false,retired:false,done:false,dmgPhase:0,k:0,mot:0,wout:[],sens:0};
}
/* sprites del mapa */
function bpath(cx,x,y,s){cx.beginPath();for(let i=0;i<6;i++){const a=Math.PI/3*i;cx[i?'lineTo':'moveTo'](x+s*Math.cos(a),y+s*Math.sin(a));}cx.closePath();}
function drawWall(cx,X,Y,t,bd,SZ){   // tramo de muro: bloque bajo de piedra con almenas
  const h={bl:1,bm:2,bh:3,bx:3}[t],pal={bl:['#a79f91','#7d766a','#5a554c'],bm:['#a89c86','#7e7360','#5b5242'],bh:['#9aa0a8','#6f757e','#4e535b'],bx:['#8d9096','#64676d','#45484d']}[t],lift=2+h*2.6;
  for(let k=0;k<=lift;k+=2){bpath(cx,X,Y-k,SZ*.92);cx.fillStyle=k<lift/2?pal[2]:pal[1];cx.fill();}
  bpath(cx,X,Y-lift,SZ*.92);cx.fillStyle=pal[0];cx.fill();cx.strokeStyle='rgba(0,0,0,.45)';cx.lineWidth=1.2;cx.stroke();
  cx.strokeStyle='rgba(0,0,0,.28)';cx.lineWidth=1;cx.beginPath();for(let r=0;r<3;r++){const y=Y-lift+2+r*(lift/3+1.5);cx.moveTo(X-SZ*.7,y);cx.lineTo(X+SZ*.7,y);}cx.stroke();
  cx.fillStyle=pal[1];for(let i=-2;i<=2;i+=2){cx.fillRect(X+i*SZ*.28-3,Y-lift-5,6,6);}
  if(bd){const f=bd.cf/bd.max;if(f<.6){cx.strokeStyle='rgba(20,20,20,.75)';cx.lineWidth=1.4;cx.beginPath();cx.moveTo(X-10,Y-lift-3);cx.lineTo(X-3,Y-lift+4);cx.lineTo(X-8,Y-lift+9);cx.stroke();}
    cx.font='700 10px sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.strokeStyle='rgba(0,0,0,.7)';cx.lineWidth=3;cx.strokeText(String(bd.cf),X,Y+SZ*.45);cx.fillStyle='#fff';cx.fillText(String(bd.cf),X,Y+SZ*.45);}
}
function drawBld(cx,X,Y,t,bd,SZ){
  if(bd&&bd.wall)return drawWall(cx,X,Y,t,bd,SZ);
  const h=BLD[t].h,pal={bl:['#a9b2bd','#808a96','#5e6873'],bm:['#b3a794','#8d8272','#696053'],bh:['#98a4b8','#717d92','#515c70'],bx:['#9a9da1','#6d7075','#4b4e53']}[t],lift=4+h*5;
  for(let k=0;k<=lift;k+=2){bpath(cx,X,Y-k,SZ*.9);cx.fillStyle=k<lift/2?pal[2]:pal[1];cx.fill();}
  bpath(cx,X,Y-lift,SZ*.9);cx.fillStyle=pal[0];cx.fill();cx.strokeStyle='rgba(0,0,0,.4)';cx.lineWidth=1.2;cx.stroke();
  cx.fillStyle=pal[1];
  if(t==='bl'){cx.fillRect(X-9,Y-lift-6,10,7);cx.fillRect(X+4,Y-lift+2,6,5);}
  else if(t==='bm'){cx.fillRect(X-12,Y-lift-8,9,8);cx.fillRect(X+2,Y-lift-2,11,7);cx.fillRect(X-6,Y-lift+7,8,4);}
  else if(t==='bh'){bpath(cx,X,Y-lift,SZ*.52);cx.fillStyle=pal[1];cx.fill();cx.strokeStyle='rgba(0,0,0,.35)';cx.stroke();cx.strokeStyle='#222';cx.lineWidth=1.5;cx.beginPath();cx.moveTo(X,Y-lift);cx.lineTo(X,Y-lift-14);cx.stroke();}
  else{cx.strokeStyle='rgba(0,0,0,.35)';cx.lineWidth=1;cx.beginPath();for(let i=-3;i<=3;i++){cx.moveTo(X+i*5-12,Y-lift-14);cx.lineTo(X+i*5+12,Y-lift+14);}cx.stroke();}
  if(bd){const f=bd.cf/bd.max;
    if(f<.6){cx.strokeStyle='rgba(20,20,20,.7)';cx.lineWidth=1.4;cx.beginPath();cx.moveTo(X-14,Y-lift-9);cx.lineTo(X-4,Y-lift);cx.lineTo(X-9,Y-lift+9);cx.stroke();}
    if(f<.3){cx.beginPath();cx.moveTo(X+13,Y-lift-6);cx.lineTo(X+4,Y-lift+3);cx.lineTo(X+10,Y-lift+12);cx.stroke();}
    cx.font='700 10px sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.strokeStyle='rgba(0,0,0,.7)';cx.lineWidth=3;cx.strokeText(String(bd.cf),X,Y-lift+16);cx.fillStyle='#fff';cx.fillText(String(bd.cf),X,Y-lift+16);
    if(bd.obj){cx.font='bold 22px sans-serif';cx.strokeStyle='#000';cx.lineWidth=3;cx.strokeText('★',X,Y-lift-2);cx.fillStyle='#ff4a3a';cx.fillText('★',X,Y-lift-2);}
    cx.textAlign='left';cx.textBaseline='alphabetic';}
}
function drawRoad(cx,X,Y,x,y,SZ){cx.strokeStyle='rgba(255,255,255,.28)';cx.lineWidth=1.5;cx.setLineDash([6,6]);cx.beginPath();if((x+y)%2){cx.moveTo(X-SZ*.55,Y);cx.lineTo(X+SZ*.55,Y);}else{cx.moveTo(X-SZ*.3,Y-SZ*.5);cx.lineTo(X+SZ*.3,Y+SZ*.5);}cx.stroke();cx.setLineDash([]);}
function drawRubble(cx,X,Y,x,y,SZ){cx.fillStyle='#4f4a42';cx.globalAlpha=.8;let s=(x*73+y*131)%97+3;const rd=()=>(s=(s*9301+49297)%233280)/233280;for(let i=0;i<7;i++){const a=rd()*6.28,r=rd()*SZ*.55,px=X+Math.cos(a)*r,py=Y+Math.sin(a)*r,z=3+rd()*5;cx.beginPath();cx.moveTo(px-z,py+z*.6);cx.lineTo(px,py-z);cx.lineTo(px+z,py+z*.6);cx.closePath();cx.fill();}cx.globalAlpha=1;}
function vehSprite(cx,u,base,tang){
  const d=u.d,t=d.t,sc=SZ*(.62+Math.min(t,100)/100*.2),mv=d.mv,dark=mshade(base,-.5),mid=mshade(base,-.2),lite=mshade(base,.3),line='#070b12';
  const poly=(pts,fill,stroke)=>{cx.beginPath();pts.forEach(([x,y],i)=>cx[i?'lineTo':'moveTo'](x*sc,y*sc));cx.closePath();if(fill){cx.fillStyle=fill;cx.fill();}if(stroke!==false){cx.strokeStyle=line;cx.lineWidth=1.3;cx.stroke();}};
  const rect=(x,y,w,h,f,s)=>poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],f,s);
  const W=.74+t/500,L=1.35;
  cx.save();cx.translate(SZ*.08,SZ*.1);cx.rotate((-90+60*u.f)*Math.PI/180+Math.PI/2);cx.fillStyle='rgba(0,0,0,.3)';cx.fillRect(-W/2*sc-4,-L/2*sc,W*sc+8,L*sc);cx.restore();
  cx.save();cx.rotate((-90+60*u.f)*Math.PI/180+Math.PI/2);
  if(mv==='tr'){for(const sg of [-1,1]){rect(sg*(W/2+.02)-.12,-L/2-.03,.24,L+.06,'#1e222a');cx.strokeStyle='#3a404b';cx.lineWidth=1;cx.beginPath();for(let i=0;i<9;i++){cx.moveTo((sg*(W/2+.02)-.12)*sc,(-L/2+i*.16)*sc);cx.lineTo((sg*(W/2+.02)+.12)*sc,(-L/2+i*.16)*sc);}cx.stroke();}}
  else if(mv==='wh'){for(const sg of [-1,1])for(const yy of [-.45,0,.45]){cx.fillStyle='#1e222a';cx.beginPath();cx.ellipse((sg*(W/2+.06))*sc,yy*sc,.09*sc,.17*sc,0,0,7);cx.fill();}}
  else{poly([[-W/2-.12,-L/2+.15],[-W/2-.04,-L/2-.06],[W/2+.04,-L/2-.06],[W/2+.12,-L/2+.15],[W/2+.12,L/2-.05],[W/2,L/2+.1],[-W/2,L/2+.1],[-W/2-.12,L/2-.05]],'#2b3240');
    for(const sg of [-1,1]){cx.fillStyle='#10141b';cx.beginPath();cx.arc(sg*.18*sc,(L/2-.05)*sc,.13*sc,0,7);cx.fill();}}
  const ch=.16;poly([[-W/2,-L/2+ch+.1],[-W/2+ch,-L/2+.1],[W/2-ch,-L/2+.1],[W/2,-L/2+ch+.1],[W/2,L/2-.05],[-W/2,L/2-.05]],base);
  poly([[-W/2+.12,-L/2+.18],[W/2-.12,-L/2+.18],[W/2-.12,L/2-.14],[-W/2+.12,L/2-.14]],lite,false);
  for(const [k,l] of d.wp){if(l!=='F')continue;const Wp=WPN[k];if(Wp.am&&!Wp.cl){rect(.1,-L/2-.1,.06,.2,'#2b303a');}else if(Wp.cl){rect(-.28,-L/2+.02,.16,.14,'#3a4352');}else{rect(.12,-L/2-.12,.05,.2,'#3a4352');}}
  rect(-.12,L/2-.28,.24,.14,dark,false);
  cx.restore();
  if(!u.gone.T&&d.ar.T){cx.save();cx.rotate(tang);const tr=.3+t/600;
    for(const [k,l] of d.wp.filter(x=>x[1]==='T').slice(0,3)){const Wp=WPN[k],i=d.wp.filter(x=>x[1]==='T').findIndex(x=>x[0]===k),ox=(i-1)*.1;
      if(Wp.cl){rect(ox-.09,-tr-.14,.18,.2,'#3a4352');}
      else if(Wp.am){const L2=.4+Wp.dmg*.022;rect(ox-.04-(Wp.dmg>=20?.02:0),-tr-L2,.08+(Wp.dmg>=20?.04:0),L2+.1,'#2b303a');}
      else{rect(ox-.03,-tr-.3,.06,.38,'#3a4352');cx.fillStyle='#ff5a5a';cx.beginPath();cx.arc(ox*sc,(-tr-.3)*sc,sc*.04,0,7);cx.fill();}}
    cx.beginPath();cx.arc(0,0,tr*sc,0,7);cx.fillStyle=mid;cx.fill();cx.strokeStyle=line;cx.lineWidth=1.4;cx.stroke();
    cx.beginPath();cx.arc(-.07*sc,.04*sc,tr*.35*sc,0,7);cx.fillStyle=lite;cx.globalAlpha=.5;cx.fill();cx.globalAlpha=1;
    cx.beginPath();cx.arc(.1*sc,-.1*sc,.06*sc,0,7);cx.fillStyle='#9fe3ff';cx.fill();cx.restore();}
  else{cx.beginPath();cx.arc(0,0,.18*sc,0,7);cx.fillStyle='#222';cx.fill();}
}
function infSprite(cx,u,base){
  const n=u.n,n0=u.d.n0,cnt=Math.max(1,Math.min(7,Math.ceil(7*n/n0))),dark=mshade(base,-.5),lite=mshade(base,.3);
  let s=(u.id*9301+49297)%233280;const rd=()=>(s=(s*9301+49297)%233280)/233280;
  for(let i=0;i<cnt;i++){const a=rd()*6.28,r=Math.sqrt(rd())*SZ*.45,x=Math.cos(a)*r,y=Math.sin(a)*r*.9;
    cx.fillStyle='rgba(0,0,0,.28)';cx.beginPath();cx.ellipse(x+2,y+6,4.6,2.2,0,0,7);cx.fill();
    cx.strokeStyle='#1a1d22';cx.lineWidth=1.8;cx.beginPath();cx.moveTo(x+2,y);cx.lineTo(x+9,y-6);cx.stroke();
    cx.fillStyle=dark;cx.beginPath();cx.ellipse(x,y+1,4.2,5.4,0,0,7);cx.fill();cx.strokeStyle='#070b12';cx.lineWidth=1;cx.stroke();
    cx.fillStyle=base;cx.beginPath();cx.arc(x,y-4.5,3.3,0,7);cx.fill();cx.stroke();
    cx.fillStyle=lite;cx.beginPath();cx.arc(x-1,y-5.3,1.1,0,7);cx.fill();
    if(u.d.j){cx.fillStyle='#ffb347';cx.beginPath();cx.moveTo(x-1.5,y+5);cx.lineTo(x+1.5,y+5);cx.lineTo(x,y+9);cx.fill();}}
  cx.font='800 10px sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.strokeStyle='rgba(0,0,0,.75)';cx.lineWidth=3;cx.strokeText(String(n),SZ*.55,-SZ*.62);cx.fillStyle='#fff';cx.fillText(String(n),SZ*.55,-SZ*.62);
}
function vlocTable(side,roll){const t=VT[side];return `<table class="tt"><tr><th>2d6</th>${NS.map(n=>`<td class="${n===roll?'hl':''}">${n}</td>`).join('')}</tr><tr><th>Loc.</th>${NS.map(n=>`<td class="${n===roll?'hl':''}">${t[n].replace('*','✦')}</td>`).join('')}</tr></table>`;}
function kindSheet(u,noW){
  const wl=u.d.wp.map(([k,l],i)=>`<div class="sub">${esc(WPN[k].n)} · ${esc(LOCV[l]||l)}${u.wout&&u.wout.includes(i)?' · <span class="bad">destruida</span>':''}</div>`).join('');
  if(u.kind==='inf'){const tt=B.map.t[hk(u.q,u.r)];return `<div class="sub">${u.n} de ${u.d.n0} soldados${isBld(tt)||tt==='hw'||tt==='lw'?' · a cubierto':''}</div>${bar(u.n/u.d.n0)}${noW?'':wl}`;}
  const MOT=['operativo','−1 PM','movimiento a la mitad','inmovilizado'][u.mot||0];
  const rows=Object.keys(u.fresh.ar).map(l=>`<div class="rowh"><span class="sub">${LOCV[l]}${u.gone&&u.gone[l]?' (destruida)':''}</span><span>blindaje ${u.ar[l]}/${u.fresh.ar[l]} · estructura ${u.is[l]}/${u.fresh.is[l]}</span></div>`).join('');
  return `<div class="sub">${esc(u.d.v)} · motor: <b class="${u.mot?'warn':''}">${MOT}</b>${u.sens?' · sensores dañados':''}</div>${rows}${noW?'':wl}`;
}

