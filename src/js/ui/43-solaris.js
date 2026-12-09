/* ====== SOLARIS VII: las arenas (Juegos de Solaris) ====== */
const SOLC=[L3('Clase D','Class D','Klasse D'),L3('Clase C','Class C','Klasse C'),L3('Clase B','Class B','Klasse B'),L3('Clase A','Class A','Klasse A'),L3('Campeón','Champion','Champion')];
const SOLP=[0,5,12,22,36];
const SOLN=['Víbora','Colmillo','Ceniza','Mastín','Halcón Negro','Tormenta','Cuchilla','Sombra','Titán','Escorpión','Lince','Martillo','Fénix','Cobra','Ariete','Centella'];
const SOLF=['Marcus','Ilena','Dario','Katya','Bram','Sora','Viktor','Lena','Joran','Mara','Teo','Nadia'];
const ARENA_MT={id:'arena',n:'Duelo de arena',obj:'destroy',d:'Un duelo uno contra uno en la arena.'};
function solG(){if(!S.sol)S.sol={pts:0,fame:0,w:0,l:0,streakL:0,champ:false,sp:false,betDay:-1,mech:null,bet:0,offers:null};return S.sol;}
const solCl=()=>{const p=solG().pts;let c=0;SOLP.forEach((x,i)=>{if(p>=x)c=i;});return S.sol.champ?4:Math.min(c,3);};
const stSol=()=>S.sol||{pts:0};
function solOpp(cl,tgt,boss){
  const keys=Object.keys(MECHS).filter(k=>!MECHS[k].clan&&!MECHS[k].custom&&mechAvail(k));
  const f=[.8,.95,1.1,1.25,1.4][cl]*(boss?1.12:1)*(.9+Math.random()*.2),want=Math.max(60,tgt)*f;
  const best=keys.sort((a,b)=>Math.abs(rating(a)-want)-Math.abs(rating(b)-want)).slice(0,4),key=pick(best);
  const g=clamp([5,4,4,3,2][cl]+(boss?-1:0)+rnd(2)-(Math.random()<.3?1:0),2,6),p=clamp([6,5,4,4,3][cl]+(boss?-1:0)+rnd(2)-(Math.random()<.3?1:0),2,6);
  return {name:'«'+pick(SOLN)+'» '+pick(SOLF)+' '+pick(LAST),key,g,p};
}
function solPurse(opp,cl,ty){const base=rating(opp.key)*(500+cl*250)*(1+solG().fame/200)*(S.sol.champ?1.6:1);return Math.round(base*(ty==='exh'?.4:ty==='title'?2.2:1)/1000)*1000;}
function solMechOpts(){
  const own=S.mechs.filter(m=>m.sys===S.loc&&m.pilot&&!m.loan&&!(S.pcId&&0)),cl=solCl();
  const band=[40,55,70,85,100][cl];
  const rent=Object.keys(MECHS).filter(k=>!MECHS[k].clan&&!MECHS[k].custom&&mechAvail(k)&&MECHS[k].t<=band&&MECHS[k].t>=band-30).sort((a,b)=>MECHS[a].c-MECHS[b].c).filter((k,i,a)=>i%Math.max(1,Math.floor(a.length/5))===0).slice(0,5);
  return {own,rent};
}
const solRentFee=k=>Math.max(2000,Math.round(MECHS[k].c*.008/500)*500);
function solMechKey(){const g=solG(),o=solMechOpts();
  if(g.mech&&String(g.mech).startsWith('rent:')){const k=g.mech.slice(5);if(MECHS[k])return {key:k,rent:1};}
  const m=o.own.find(x=>x.id==g.mech)||o.own[0];return m?{key:m.key,id:m.id}:null;}
function solOffers(){
  const g=solG(),mk=solMechKey();if(!mk){g.offers=null;return [];}
  const sig=mk.key+'|'+S.day+'|'+solCl()+'|'+g.champ;
  if(g.offers&&g.offers.sig===sig)return g.offers.list;
  const cl=solCl(),tgt=rating(mk.key),list=[];
  for(let i=0;i<3;i++){const c2=i===2&&cl<3?cl+1:cl,o=solOpp(Math.min(4,c2),tgt,false);{const mp=pick(Object.keys(SOLMAPS));list.push({opp:o,cl:Math.min(4,c2),mp,op:arOp(mp)});}}
  g.offers={sig,list};return list;
}
function arenaModal(){
  const g=solG(),cl=solCl(),mk=solMechKey(),o=solMechOpts(),offers=solOffers();
  const nx=SOLP[cl+1],pr=nx?Math.min(100,Math.round((g.pts-SOLP[cl])/(nx-SOLP[cl])*100)):100;
  const sel=`<label class="l">${LT(L3('Tu mech','Your mech','Dein Mech'))} <select data-act="solmech" data-chg="1" style="flex:1">${o.own.map(m=>`<option value="${m.id}" ${mk&&mk.id===m.id?'selected':''}>${esc(mechName(m))}</option>`).join('')}${o.rent.map(k=>`<option value="rent:${k}" ${mk&&mk.rent&&mk.key===k?'selected':''}>${esc(LT(L3('Alquilar','Rent','Mieten')))}: ${esc(MECHS[k].n+' '+MECHS[k].v)} (${fmt(solRentFee(k))} C)</option>`).join('')}</select></label>
  <label class="l">${LT(L3('Apuesta por ti','Bet on yourself','Wette auf dich'))} <select data-act="solbetself" data-chg="1" style="flex:1">${[0,25000,100000].map(v=>`<option value="${v}" ${(+g.bet||0)===v?'selected':''}>${v?fmt(v)+' C':LT(L3('Sin apuesta','No bet','Keine Wette'))}</option>`).join('')}</select></label>`;
  const title=g.pts>=SOLP[4]&&!g.champ;
  const offH=!mk?`<p class="sub">${LT(L3('No tienes ningún mech con piloto aquí. Alquila uno.','You have no piloted mech here. Rent one.','Du hast hier keinen Mech mit Piloten. Miete einen.'))}</p>`:
   offers.map((f,i)=>{const p=solPurse(f.opp,f.cl,'liga'),fee=Math.round(p*.1/1000)*1000,pe=solPurse(f.opp,f.cl,'exh');
    return `<div class="card"><div class="rowh"><b>${esc(f.opp.name)}</b><span class="chip">${esc(LT(SOLC[f.cl]))}</span></div>
    <div class="sub">${esc(MECHS[f.opp.key].n+' '+MECHS[f.opp.key].v)} · ${MECHS[f.opp.key].t} t · ${LT(L3('Artillería','Gunnery','Schießen'))} ${f.opp.g} / ${LT(L3('Pilotaje','Piloting','Steuern'))} ${f.opp.p}</div>
    ${SOLMAPS[f.mp]?`<div class="sub">${LT(L3('Arena','Arena','Arena'))}: <b>${esc(LT(L3(...SOLMAPS[f.mp].n)))}</b>${arOpTxt(f.op)}</div>`:''}
    <div class="sub">${LT(L3('Bolsa','Purse','Börse'))} <b>${fmt(p)}</b> C · ${LT(L3('inscripción','entry fee','Startgebühr'))} ${fmt(fee)} C</div>
    <div class="btns"><button class="btn pri" data-act="solfight" data-i="${i}" data-t="liga">${LT(L3('Combate de liga','League bout','Ligakampf'))}</button><button class="btn" data-act="solfight" data-i="${i}" data-t="exh">${LT(L3('Exhibición','Exhibition','Schaukampf'))} (${fmt(pe)} C)</button></div></div>`;}).join('');
  const titleH=title&&mk?`<div class="card"><h3>${LT(L3('Combate por el título','Title bout','Titelkampf'))}</h3><div class="sub">${LT(L3('Has reunido los puntos para retar al campeón. Es un rival de élite: pelear con un mech sólido.','You have the points to challenge the champion. An elite rival: bring a solid mech.','Du hast die Punkte, den Champion herauszufordern. Ein Elitegegner: bring einen soliden Mech mit.'))}</div><div class="btns"><button class="btn pri" data-act="solfight" data-i="0" data-t="title">${LT(L3('Retar al campeón','Challenge the champion','Den Champion herausfordern'))}</button></div></div>`:'';
  modal(`<h2>${LT(L3('Arenas de Solaris','Solaris Arenas','Solaris-Arenen'))}</h2>${lmArt('arena',0,LT(L3('Arenas de Solaris','Solaris Arenas','Solaris-Arenen')))}
  <div class="card"><div class="rowh"><h3>${esc(LT(SOLC[cl]))}${g.champ?' · '+LT(L3('campeón vigente','reigning champion','amtierender Champion')):''}</h3><span class="chip">${LT(L3('Fama','Fame','Ruhm'))} ${g.fame}</span></div>
  <div class="sub">${g.w} ${LT(L3('victorias','wins','Siege'))} · ${g.l} ${LT(L3('derrotas','losses','Niederlagen'))} · ${nx?g.pts+' / '+nx+' '+LT(L3('puntos','points','Punkte')):LT(L3('máximo rango','top rank','höchster Rang'))}</div>
  <div style="height:6px;border-radius:3px;background:var(--line);margin:4px 0 8px"><i style="display:block;height:100%;width:${pr}%;border-radius:3px;background:var(--brass)"></i></div>
  ${g.sp?`<div class="sub ok">${LT(L3('Patrocinador: +'+fmt(solSponsor())+' C al mes.','Sponsor: +'+fmt(solSponsor())+' C per month.','Sponsor: +'+fmt(solSponsor())+' C pro Monat.'))}</div>`:''}</div>
  ${sel}${titleH}${offH}
  <div class="btns last"><button class="btn" data-act="solbets">${LT(L3('Apostar en combates','Bet on fights','Auf Kämpfe wetten'))}</button><button class="btn" data-act="close">${LT(L3('Salir','Leave','Verlassen'))}</button></div>`);
}
const solSponsor=()=>20000*Math.max(1,solCl()-1);
function solStart(i,ty){
  const g=solG(),mk=solMechKey();if(!mk)return;
  const f=ty==='title'?(function(){const mp=pick(Object.keys(SOLMAPS));return {opp:solOpp(4,rating(mk.key),true),cl:4,mp,op:arOp(mp)};})():solOffers()[i];if(!f)return;
  const pil=mk.rent?pcW():S.warriors.find(w=>w.id===(S.mechs.find(m=>m.id===mk.id)||{}).pilot);
  if(!pil)return toast(LT(L3('Ese mech no tiene piloto.','That mech has no pilot.','Dieser Mech hat keinen Piloten.')));
  if(pil.w>=3)return toast(LT(L3('El piloto está demasiado herido para subir a la arena.','The pilot is too wounded to enter the arena.','Der Pilot ist zu verletzt für die Arena.')));
  const purse=solPurse(f.opp,f.cl,ty),fee=ty==='exh'?0:Math.round(purse*.1/1000)*1000,rent=mk.rent?solRentFee(mk.key):0,bet=ty==='exh'?0:(+g.bet||0);
  const tot=fee+rent+bet;if(tot>S.cb)return toast(LT(L3('Fondos insuficientes para la inscripción, el alquiler y la apuesta.','Not enough funds for the entry fee, rental and bet.','Nicht genug Geld für Startgebühr, Miete und Wette.')));
  S.cb-=tot;
  const c={id:newId(),sys:S.loc,emp:LT(L3('Arenas de Solaris','Solaris Arenas','Solaris-Arenen')),df:1,types:['raid'],done:0,salv:0,foe:'is',cl:null,ef:'PIR',ctx:'',trans:0,tv2:1,est:0,special:1,noreq:1,due:S.day+5,
    arena:{ty,cl:f.cl,mp:f.mp,op:f.op||null,opp:f.opp,purse,fee,bet,rent:mk.rent?mk.key:null,mechId:mk.id||null,snap:null}};
  S.contracts.unshift(c);S.active=c.id;closeModal();save();
  startBattle(mk.id?[mk.id]:[],false);
}
/* mapas de arena reales: terreno y alturas por hexágono (col y fila de 1) */
function solArenaMap(id){
  const a=SOLMAPS[id];if(!a)return null;if(a.gen&&typeof arGenMap==='function')return arGenMap(id);const M={W:a.W,H:a.H,t:{},bd:{},lv:{},biome:a.bio,arena:id};
  for(let x=0;x<a.W;x++)for(let y=0;y<a.H;y++){const {q,r}=fromOff(x,y),k=hk(q,r),c=a.cells[(x+1)+','+(y+1)];let t=a.base;
    if(c){if(c.t)t=c.t==='acid'?'la':c.t;
      if(c.cf){t=c.cf>=100?'bx':c.cf>=60?'bh':c.cf>=35?'bm':'bl';M.bd[k]={cf:c.cf,max:c.cf};}
      else if(c.sub){M.lv[k]=-c.sub;if(!c.t)t=a.sub;}
      else if(c.lv)M.lv[k]=c.lv;}
    M.t[k]=t;}
  return M;
}
/* salida: dos casillas despejadas y conectadas (pasos de un nivel como máximo) en bordes opuestos */
function solArenaStarts(M){
  const pass=(x,y)=>{const {q,r}=fromOff(x,y),t=M.t[hk(q,r)];return !/^b/.test(t||'')&&t!=='la'&&(M.lv[hk(q,r)]||0)>=0;},ok=(x,y)=>pass(x,y)&&M.t[hk(fromOff(x,y).q,fromOff(x,y).r)]!=='wa';
  const reach=(sx,sy)=>{const s=fromOff(sx,sy),seen=new Set([hk(s.q,s.r)]),qq=[s];while(qq.length){const c=qq.pop();for(const d of DIRS){const n={q:c.q+d[0],r:c.r+d[1]},o=toOff(n.q,n.r),k=hk(n.q,n.r);if(o.x<0||o.y<0||o.x>=M.W||o.y>=M.H||seen.has(k)||!pass(o.x,o.y))continue;if(Math.abs((M.lv[k]||0)-(M.lv[hk(c.q,c.r)]||0))>1)continue;seen.add(k);qq.push(n);}}return seen;};
  const cx=M.W>>1,cand=(y0,dy)=>{const o=[];for(let j=0;j<4;j++)for(let i=0;i<M.W;i++){const x=cx+(i%2?1:-1)*((i+1)>>1),y=y0+dy*j;if(x>=0&&x<M.W&&y>=0&&y<M.H&&ok(x,y))o.push([x,y]);}return o;};
  const A=cand(M.H-1,-1),Z=cand(0,1);
  for(const a of A.slice(0,12)){const rs=reach(a[0],a[1]);for(const z of Z.slice(0,12)){const q=fromOff(z[0],z[1]);if(rs.has(hk(q.q,q.r)))return [a,z];}}
  return null;
}
function startArena(c,quick,ids){
  const a=c.arena;let mech;
  if(a.rent)mech={id:-1,key:a.rent,pilot:S.pcId,st:freshState(a.rent),rent:1};
  else{const pm=pcMech();mech=S.mechs.find(m=>m.id===a.mechId)||(pm&&(ids||[]).includes(pm.id)?pm:S.mechs.find(m=>(ids||[]).includes(m.id)))||pm;a.mechId=mech.id;}
  const pil=S.warriors.find(w=>w.id===mech.pilot)||pcW();
  if(!a.opp)a.opp=solOpp(a.cl||1,rating(mech.key),a.ty==='story'&&a.boss);
  if(a.ty==='exh')a.snap=JSON.stringify(mech.st);
  let map=a.mp&&SOLMAPS[a.mp]?solArenaMap(a.mp):null,st=map&&((typeof arStarts==='function'&&arStarts(map))||solArenaStarts(map));if(!st){map=genMap(13,13,'tem');st=[[6,map.H-1],[6,0]];}
  const units=[];
  units.push(mkUnit(1,'p',mech,pil,mech.key,mech.st));
  units.push(mkUnit(2,'e',null,{name:a.opp.name,g:a.opp.g,p:a.opp.p,w:0},a.opp.key,freshState(a.opp.key)));
  const pp=fromOff(st[0][0],st[0][1]),ee=fromOff(st[1][0],st[1][1]);
  units[0].q=pp.q;units[0].r=pp.r;units[0].f=0;units[1].q=ee.q;units[1].r=ee.r;units[1].f=3;
  [pp,ee].forEach(h=>{map.t[hk(h.q,h.r)]='c';});
  B={map,units,turn:0,phase:'move',first:'p',init:{p:0,e:0},decl:[],pdecl:[],log:[],ev:[],quick:!!quick,pendingAI:false,mission:{...ARENA_MT,contract:c.id,arena:true},ui:{sel:null,reach:null,mode:null,tgt:null,ws:new Set(),info:null,pt:'kick'},v:{x:0,y:0,s:1},uid:2,prep:[],prepInit:0};
  B.clanFoe=false;B.zell=false;B.dezgra=false;B.clanCode=null;
  if(typeof arInit==='function')arInit();
  blog(`${LT(L3('Arena de Solaris','Solaris arena','Solaris-Arena'))}${map.arena?' · '+esc(LT(L3(...SOLMAPS[map.arena].n))):''}: ${esc(pil.name)} (${esc(MECHS[mech.key].n)}) ${LT(L3('contra','versus','gegen'))} ${esc(a.opp.name)} (${esc(MECHS[a.opp.key].n)}).`);
  newTurn();buildBattle();if(!quick)flushReport();
}
{const _sb=startBattle;startBattle=function(ids,quick){const c=S.contracts.find(x=>x.id===S.active);if(c&&c.arena)return startArena(c,quick,ids);return _sb(ids,quick);};}
function arenaResult(res,c){
  const a=c.arena,g=solG(),u=B.units.find(x=>x.side==='p'),L=[],win=res==='win',exh=a.ty==='exh';
  const mech=a.rent?null:S.mechs.find(m=>m.id===a.mechId),pil=u.pilot;
  if(mech){
    if(exh&&a.snap)mech.st=JSON.parse(a.snap);
    else if(u.dead){const st=freshState(mech.key);LOCS.forEach(l=>{st.ar[l]=0;if(st.ar[l+'r']!==undefined)st.ar[l+'r']=0;});mech.st=st;L.push(`<span class="bad">${LT(L3('Tu mech cae. Los equipos de la arena recuperan los restos: queda sin blindaje.','Your mech goes down. Arena crews recover the wreck: it has no armour left.','Dein Mech geht zu Boden. Die Arena-Teams bergen das Wrack: Es hat keine Panzerung mehr.'))}</span>`);}
    else mech.st={ar:u.ar,is:u.is,gone:u.gone,crit:u.crit,ammo:u.ammo};
  }
  if(pil.w>=6){pil.w=5;L.push(LT(L3('Los médicos de la arena te sacan con vida del mech.','Arena medics pull you out of the mech alive.','Die Arena-Mediziner ziehen dich lebend aus dem Mech.')));}
  pil.m=(pil.m||0)+1;
  if(win){
    const bonus=a.ty==='story'?0:a.purse,pay=bonus+(a.bet?a.bet*2:0);S.cb+=pay;pil.xp=(pil.xp||0)+(exh?4:8);
    L.unshift(`<span class="ok">${LT(L3('Victoria.','Victory.','Sieg.'))}</span> ${LT(L3('Cobras','You collect','Du erhältst'))} ${fmt(pay)} C${a.bet?' ('+LT(L3('incluye tu apuesta','includes your bet','inkl. deiner Wette'))+')':''}.`);
    if(a.ty==='title'){g.champ=true;g.fame+=30;g.pts=Math.max(g.pts,SOLP[4]);L.push(`<span class="ok">${LT(L3('¡Eres el campeón de Solaris!','You are the champion of Solaris!','Du bist der Champion von Solaris!'))}</span>`);}
    else if(!exh){g.pts+=2;g.fame+=2;} else g.fame+=1;
    g.w++;g.streakL=0;
  }else{
    L.unshift(`<span class="bad">${res==='retreat'?LT(L3('Te retiras.','You withdraw.','Du ziehst dich zurück.')):LT(L3('Derrota.','Defeat.','Niederlage.'))}</span> ${LT(L3('La bolsa es para tu rival','The purse goes to your rival','Die Börse geht an deinen Gegner'))}${a.bet?', '+LT(L3('y pierdes tu apuesta','and you lose your bet','und du verlierst deine Wette')):''}.`);
    if(!exh){g.pts=Math.max(0,g.pts-(a.ty==='title'?2:1));g.fame=Math.max(0,g.fame-1);}
    g.l++;g.streakL++;
  }
  if(!g.sp&&solCl()>=2){g.sp=true;L.push(LT(L3('Un patrocinador se fija en ti: te ofrece '+fmt(solSponsor())+' C al mes mientras sigas ganando.','A sponsor notices you: it offers '+fmt(solSponsor())+' C per month while you keep winning.','Ein Sponsor wird auf dich aufmerksam: Er bietet '+fmt(solSponsor())+' C pro Monat, solange du gewinnst.')));}
  if(g.sp&&g.streakL>=3){g.sp=false;L.push(`<span class="bad">${LT(L3('Tu patrocinador rompe el contrato tras tres derrotas seguidas.','Your sponsor drops you after three losses in a row.','Dein Sponsor kündigt nach drei Niederlagen in Folge.'))}</span>`);}
  S.contracts=S.contracts.filter(x=>x!==c);S.active=null;
  if(c.story)c.done=1;
  jlog(`${LT(L3('Arena de Solaris:','Solaris arena:','Solaris-Arena:'))} ${win?LT(L3('victoria','win','Sieg')):LT(L3('derrota','loss','Niederlage'))} ${LT(L3('contra','vs','gegen'))} ${a.opp.name}.`);
  addDays(1);save();
  modal(`<h2>${LT(L3('Resultado del combate','Bout result','Kampfergebnis'))}</h2><div class="lg">${L.map(l=>`<div>${l}</div>`).join('')}</div><div class="btns"><button class="btn pri" data-act="home">${LT(L3('Volver a la base','Back to base','Zurück zur Basis'))}</button></div>`,true);
}
HOOK.on('battle:result',res=>{const c=S.contracts.find(x=>x.id===B.mission.contract);if(!c||!c.arena)return false;arenaResult(res,c);return true;});
function solMonth(){if(S.sol&&S.sol.sp){const s=solSponsor();S.cb+=s;jlog(`${LT(L3('Patrocinador de Solaris','Solaris sponsor','Solaris-Sponsor'))}: +${fmt(s)} C.`);}}
function solBets(){
  const g=solG(),cl=solCl(),mk=solMechKey(),tgt=mk?rating(mk.key):150;
  if(!g.nb||g.nb.day!==S.day){const A=solOpp(Math.min(3,cl),tgt,false),B2=solOpp(Math.min(3,cl),tgt,false);g.nb={day:S.day,A,B:B2,done:false};}
  const A=g.nb.A,B2=g.nb.B,ra=rating(A.key)*(7-A.g)*(7-A.p),rb=rating(B2.key)*(7-B2.g)*(7-B2.p),pa=ra*ra/(ra*ra+rb*rb);
  g.nb.pa=pa;const oa=(0.9/pa).toFixed(2),ob=(0.9/(1-pa)).toFixed(2);
  const bt=(s,v)=>`<button class="btn sm" data-act="solbet" data-s="${s}" data-v="${v}" ${g.nb.done||S.cb<v?'disabled':''}>${fmt(v)} C</button>`;
  modal(`<h2>${LT(L3('Apuestas en las arenas','Arena betting','Wetten in den Arenen'))}</h2>
  <div class="card"><b>${esc(A.name)}</b><div class="sub">${esc(MECHS[A.key].n)} · ${LT(L3('cuota','odds','Quote'))} x${oa}</div><div class="btns">${bt('A',10000)}${bt('A',50000)}</div></div>
  <div class="card"><b>${esc(B2.name)}</b><div class="sub">${esc(MECHS[B2.key].n)} · ${LT(L3('cuota','odds','Quote'))} x${ob}</div><div class="btns">${bt('B',10000)}${bt('B',50000)}</div></div>
  ${g.nb.done?`<p class="sub">${LT(L3('Ya has apostado hoy.','You have already bet today.','Du hast heute schon gewettet.'))}</p>`:''}
  <div class="btns last"><button class="btn" data-act="solarena">${LT(L3('Volver','Back','Zurück'))}</button></div>`);
}
HOOK.on('view:company',h=>{
  if(!S||B)return h;const here=S.loc==='solaris',g=S.sol;
  const card=here?`<div class="card"><div class="rowh"><h3>${LT(L3('Arenas de Solaris','Solaris Arenas','Solaris-Arenen'))}</h3><span class="chip">${g?LT(SOLC[solCl()])+' · '+LT(L3('fama','fame','Ruhm'))+' '+g.fame:LT(L3('sin licencia','unlicensed','ohne Lizenz'))}</span></div><div class="sub">${LT(L3('Duelos uno contra uno por bolsa, fama y puestos en la clasificación.','One-on-one duels for purses, fame and league ranking.','Duelle Mann gegen Mann um Börsen, Ruhm und Ranglistenplätze.'))}</div><div class="btns"><button class="btn pri" data-act="solarena">${LT(L3('Entrar en las arenas','Enter the arenas','Die Arenen betreten'))}</button></div></div>`
   :`<div class="card"><div class="sub">${LT(L3('Solaris VII, el mundo de los Juegos: viaja allí para competir en las arenas.','Solaris VII, the Games world: travel there to compete in the arenas.','Solaris VII, die Welt der Spiele: Reise dorthin, um in den Arenen anzutreten.'))}${g?' ('+LT(SOLC[solCl()])+')':''}</div><div class="btns"><button class="btn sm" data-act="mgoto" data-s="solaris">${LT(L3('Ver en el mapa','See on the map','Auf der Karte ansehen'))}</button></div></div>`;
  return h.replace('<h3 class="bayh">',card+'<h3 class="bayh">');
});
{const _afx2=applyFx;applyFx=function(fx,a){const L=_afx2(fx,a);if(fx&&(fx.fame||fx.solpts)){const g=solG();if(fx.fame){g.fame=Math.max(0,g.fame+fx.fame);L.push(`${LT(L3('Fama','Fame','Ruhm'))} ${fx.fame>0?'+':''}${fx.fame}.`);}if(fx.solpts){g.pts=Math.max(0,g.pts+fx.solpts);L.push(`${LT(L3('Puntos de liga','League points','Ligapunkte'))} ${fx.solpts>0?'+':''}${fx.solpts}.`);}}return L;};}
Object.assign(ACT,{
  solarena(){if(S.loc!=='solaris')return toast(LT(L3('Las arenas están en Solaris.','The arenas are on Solaris.','Die Arenen liegen auf Solaris.')));closeModal();solG();arenaModal();},
  solmech(d,el){solG().mech=el.value;closeModal();arenaModal();},
  solbetself(d,el){solG().bet=+el.value;closeModal();arenaModal();},
  solfight(d){solStart(+d.i,d.t);},
  solbets(){closeModal();solBets();},
  solbet(d){const g=solG(),v=+d.v;if(!g.nb||g.nb.done||S.cb<v)return;S.cb-=v;g.nb.done=true;const winA=Math.random()<g.nb.pa,win=(d.s==='A')===winA,W=winA?g.nb.A:g.nb.B,odds=0.9/(d.s==='A'?g.nb.pa:1-g.nb.pa);
    let t=`${LT(L3('Gana','Winner:','Sieger:'))} ${W.name}. `;if(win){const p=Math.round(v*odds);S.cb+=p;t+=LT(L3('Cobras ','You collect ','Du erhältst '))+fmt(p)+' C.';}else t+=LT(L3('Pierdes tu apuesta.','You lose your bet.','Du verlierst deine Wette.'));
    save();topBar();closeModal();modal(`<h3>${LT(L3('Resultado de la apuesta','Bet result','Wettergebnis'))}</h3><p>${esc(t)}</p><div class="btns last"><button class="btn pri" data-act="solarena">${LT(L3('Volver a las arenas','Back to the arenas','Zurück zu den Arenen'))}</button></div>`,true);}
});
