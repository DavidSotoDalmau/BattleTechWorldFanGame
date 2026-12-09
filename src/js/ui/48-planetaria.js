/* ====== LANZAS · BATTLEFORCE · CAMPAÑA PLANETARIA ======
   Con dos o más lanzas la compañía puede aceptar una campaña planetaria: un mapa de regiones por turnos donde cada lanza es una
   unidad BattleForce con una orden permanente (modo Auto) o dirigida por ti (modo Manual). Cada choque se autorresuelve con reglas
   BattleForce abstractas o se baja al mapa táctico de hexágonos con las reglas completas (las lanzas en Auto las lleva la IA). */
const TX=(a,b,c)=>LT(L3(a,b,c));
const LNAME=['Alfa','Bravo','Charlie','Delta','Eco'],LMAX=27;
const LORD={hold:L3('Mantener','Hold','Halten'),defend:L3('Defender','Defend','Verteidigen'),seek:L3('Buscar y atacar','Seek and attack','Suchen und angreifen'),go:L3('Ir a una región','Go to region','Zu Region'),retreat:L3('Retirada al puerto','Retreat to port','Rückzug zum Hafen')};
/* ---------- lanzas ---------- */
function lcNew(ids){const ix=(S.lances||[]).length;return {id:newId(),n:LNAME[ix%LNAME.length]+(ix>=LNAME.length?' '+(1+Math.floor(ix/LNAME.length)):''),mechs:ids||[],cmd:null,mode:'auto',order:{t:'hold'},at:null,prev:null};}
function lcInit(){S.lances=[];const ms=S.mechs.slice();for(let i=0;i<ms.length&&S.lances.length<LMAX;i+=4)S.lances.push(lcNew(ms.slice(i,i+4).map(m=>m.id)));}
function lcGet(){
  if(!S.lances)lcInit();
  const seen=new Set();
  for(const l of S.lances){l.mechs=l.mechs.filter(id=>S.mechs.some(m=>m.id===id)&&!seen.has(id));l.mechs.forEach(id=>seen.add(id));
    const ps=lcMechs(l).map(m=>m.pilot).filter(Boolean);if(!ps.includes(l.cmd))l.cmd=ps.length?ps.slice().sort((a,b)=>pScore(b)-pScore(a))[0]:null;}
  return S.lances;
}
const pScore=id=>{const w=S.warriors.find(x=>x.id===id);return w?(w.xp||0)+10-w.g-w.p:0;};
const lcMechs=l=>l.mechs.map(id=>S.mechs.find(m=>m.id===id)).filter(Boolean);
const lcLive=()=>lcGet().filter(l=>lcMechs(l).length>0);
const lcReady=()=>lcGet().filter(l=>lcMechs(l).length>=2).length>=2;
function lcHP(l){let a=0,b=0;for(const m of lcMechs(l)){const f=freshState(m.key),st=m.st||f,s=o=>Object.values(o).reduce((x,y)=>x+y,0);a+=s(st.ar)+s(st.is);b+=s(f.ar)+s(f.is);}return b?a/b:0;}
function lcRating(l){return lcMechs(l).reduce((a,m)=>a+rating(m.key),0);}
function lcModal(){
  const L=lcGet(),opt=(sel)=>`<option value="">—</option>`+L.map((l,i)=>`<option value="${l.id}"${sel===l.id?' selected':''}>${esc(l.n)}</option>`).join('');
  const rows=S.mechs.map(m=>{const l=L.find(x=>x.mechs.includes(m.id)),w=S.warriors.find(x=>x.id===m.pilot);return `<div class="rowh" style="padding:3px 0"><div><b>${esc(MECHS[m.key].n+' '+MECHS[m.key].v)}</b> <span class="sub">${MECHS[m.key].t} t · ${w?esc(w.name):TX('sin piloto','no pilot','kein Pilot')}</span></div><select data-act="lcset" data-chg="1" data-id="${m.id}">${opt(l?l.id:'')}</select></div>`;}).join('');
  const cards=L.map(l=>{const ms=lcMechs(l),ps=ms.map(m=>S.warriors.find(w=>w.id===m.pilot)).filter(Boolean);
    return `<div class="card"><div class="rowh"><h3>${TX('Lanza','Lance','Lanze')} ${esc(l.n)}</h3><span class="sub">${ms.length} mechs${ms.length?' · '+Math.round(lcHP(l)*100)+' %':''}</span>${ms.length?'':`<button class="btn sm" data-act="lcdel" data-id="${l.id}">${TX('Disolver','Disband','Auflösen')}</button>`}</div>
    <div class="rowh"><span class="sub">${TX('Comandante','Commander','Kommandeur')}</span><select data-act="lccmd" data-chg="1" data-id="${l.id}">${ps.map(w=>`<option value="${w.id}"${l.cmd===w.id?' selected':''}>${esc(w.name)}</option>`).join('')||'<option value="">—</option>'}</select></div>
    <div class="rowh"><span class="sub">${TX('Control','Control','Steuerung')}</span><select data-act="lcmode" data-chg="1" data-id="${l.id}"><option value="auto"${l.mode==='auto'?' selected':''}>${TX('Auto (sigue órdenes)','Auto (follows orders)','Auto (folgt Befehlen)')}</option><option value="manual"${l.mode==='manual'?' selected':''}>${TX('Manual (la diriges tú)','Manual (you direct it)','Manuell (du führst)')}</option></select></div></div>`;}).join('');
  modal(`<h2>${TX('Lanzas de la compañía','Company lances','Lanzen der Kompanie')}</h2><p class="sub">${TX('Asigna cada mech a una lanza. Con dos o más lanzas de al menos dos mechs se desbloquean las campañas planetarias (BattleForce). Una lanza en Auto sigue sus órdenes sin tu intervención y en combate táctico la lleva la IA; en Manual la diriges tú.','Assign each mech to a lance. With two or more lances of at least two mechs, planetary campaigns (BattleForce) unlock. An Auto lance follows its orders on its own and the AI plays it in tactical combat; a Manual lance is directed by you.','Weise jeden Mech einer Lanze zu. Mit zwei oder mehr Lanzen mit je mindestens zwei Mechs werden Planetenkampagnen (BattleForce) freigeschaltet. Eine Auto-Lanze folgt ihren Befehlen selbstständig und wird im taktischen Kampf von der KI geführt; eine manuelle Lanze führst du selbst.')}</p>${cards}<h3>${TX('Mechs','Mechs','Mechs')}</h3>${rows}<div class="btns last">${L.length<LMAX?`<button class="btn" data-act="lcnew">${TX('Nueva lanza','New lance','Neue Lanze')}</button>`:''}<button class="btn pri" data-act="lcclose">${TX('Hecho','Done','Fertig')}</button></div>`);
}
Object.assign(ACT,{
  lances(){lcGet();lcModal();},
  lcclose(){closeModal();save();hubView();},
  lcnew(){const L=lcGet();if(L.length<LMAX){L.push(lcNew([]));save();}lcModal();},
  lcdel(d){const L=lcGet(),l=L.find(x=>x.id==d.id);if(l&&!lcMechs(l).length){S.lances=L.filter(x=>x!==l);save();}lcModal();},
  lcset(d,el){const L=lcGet(),id=+d.id;L.forEach(l=>l.mechs=l.mechs.filter(x=>x!==id));if(el.value){const l=L.find(x=>String(x.id)===el.value);if(l)l.mechs.push(id);}save();lcModal();},
  lccmd(d,el){const l=lcGet().find(x=>x.id==d.id);if(l&&el.value)l.cmd=+el.value;save();},
  lcmode(d,el){const l=lcGet().find(x=>x.id==d.id);if(l){l.mode=el.value;if(l.mode==='manual'&&l.order.t==='seek')l.order={t:'hold'};}save();}
});
HOOK.on('view:company',h=>{
  if(!S||(S.career&&!S.career.indep)||S.mechs.length<2)return h;
  const L=lcGet(),ok=lcReady();
  return `<div class="card"><div class="rowh"><h3>${TX('Lanzas','Lances','Lanzen')}</h3><button class="btn" data-act="lances">${TX('Ver en Organización','Open in Organisation','In Organisation öffnen')}</button></div>
  <div class="sub">${(()=>{const ls=L.filter(l=>lcMechs(l).length);if(!ls.length)return '—';const by={};ls.forEach(l=>{const n=lcMechs(l).length;by[n]=(by[n]||0)+1;});const tot=ls.reduce((a,l)=>a+lcMechs(l).length,0);
    return '<b>'+ls.length+'</b> '+TX('lanzas','lances','Lanzen')+' · <b>'+tot+'</b> mechs'+(ls.length>1?' ('+Object.keys(by).sort((a,b)=>b-a).map(n=>by[n]+' × '+n).join(' · ')+')':'');})()}${S.mechs.filter(m=>!L.some(l=>l.mechs.includes(m.id))).length?' · '+TX('sin lanza','unassigned','ohne Lanze')+': '+S.mechs.filter(m=>!L.some(l=>l.mechs.includes(m.id))).length:''}</div>
  <div class="sub ${ok?'ok':'warn'}">${ok?TX('Campañas planetarias disponibles en el tablón de contratos.','Planetary campaigns are available on the contract board.','Planetenkampagnen sind im Auftragsbrett verfügbar.'):TX('Para las campañas planetarias necesitas dos lanzas de al menos dos mechs.','Planetary campaigns need two lances of at least two mechs.','Für Planetenkampagnen brauchst du zwei Lanzen mit je mindestens zwei Mechs.')}</div></div>`+h;
});
/* ---------- BattleForce ---------- */
function bfDmg(wp){let s=0,m=0,l=0;for(const [k] of wp){const W=WPN[k];if(!W)continue;const dm=W.cl?W.cl*W.dmg*.6:W.dmg,r3=W.r[2];s+=dm;if(r3>=9)m+=dm*clamp((r3-6)/6,0,1);if(r3>=15)l+=dm*clamp((r3-12)/9,0,1);}
  const f=x=>x>0?Math.max(1,Math.round(x/10)):0;return [f(s),f(m),f(l)];}
const bfTmm=w=>w<=2?0:w<=4?1:w<=6?2:w<=9?3:4;
const sumO=o=>Object.values(o).reduce((a,b)=>a+b,0);
function bfFromKey(key,st,sk,mid){
  const d=MECHS[key],fs=freshState(key),cur=st||fs;
  const A=Math.ceil(sumO(cur.ar)/10),Sx=Math.ceil(sumO(cur.is)/10);
  return {k:key,mid:mid||null,n:d.n+' '+d.v,A,S:Sx,A0:A,S0:Sx,mA:Math.ceil(sumO(fs.ar)/10),mS:Math.ceil(sumO(fs.is)/10),d:bfDmg(d.wp),tmm:bfTmm(d.w),sk:sk};
}
function bfLance(l){return lcMechs(l).filter(m=>m.pilot).map(m=>{const w=S.warriors.find(x=>x.id===m.pilot);return bfFromKey(m.key,m.st,w?w.g:5,m.id);});}
const bfAlive=a=>a.filter(e=>e.A+e.S>0);
const bfTot=a=>a.reduce((s,e)=>s+Math.max(0,e.A)+Math.max(0,e.S),0);
function bfFight(P,E,pTn,eTn){
  const t0P=Math.max(1,bfTot(P)),t0E=Math.max(1,bfTot(E));let round=0,ret=null;
  while(round<12&&bfAlive(P).length&&bfAlive(E).length){
    const b=round===0?2:round===1?1:0,hits=[];
    for(const [att,def,mod] of [[P,E,pTn],[E,P,eTn]]){const foes=bfAlive(def);if(!foes.length)continue;
      for(const e of bfAlive(att)){const dm=e.d[b];if(!dm)continue;const t=pick(foes);if(d6()+d6()>=4+e.sk+t.tmm+b*2+mod)hits.push([t,dm]);}}
    for(const [t,dm] of hits){const a=Math.min(Math.max(0,t.A),dm);t.A-=a;t.S-=dm-a;}
    round++;
    if(round>=3){if(bfTot(P)/t0P<.25&&bfAlive(E).length){ret='p';break;}if(bfTot(E)/t0E<.25&&bfAlive(P).length){ret='e';break;}}
  }
  let win;if(!bfAlive(P).length||ret==='p')win='e';else if(!bfAlive(E).length||ret==='e')win='p';else win=bfTot(P)/t0P>=bfTot(E)/t0E?'p':'e';
  return {win,rounds:round};
}
/* ---------- aplicar resultados a la compañía ---------- */
function plPilotLoss(m,lines){
  const w=S.warriors.find(x=>x.id===m.pilot);S.mechs=S.mechs.filter(x=>x!==m);
  lines.push(`<span class="bad">${TX('Perdido:','Lost:','Verloren:')}</span> ${esc(MECHS[m.key].n+' '+MECHS[m.key].v)}.`);
  if(!w)return;
  if(w.pc){w.w=5;lines.push(TX(esc(w.name)+' sobrevive gravemente herido.',esc(w.name)+' survives badly wounded.',esc(w.name)+' überlebt schwer verwundet.'));}
  else if(w.w<6){if(r2()>=7){w.w=Math.min(5,w.w+1);lines.push(TX(esc(w.name)+' logró eyectarse.',esc(w.name)+' ejected.',esc(w.name)+' hat sich katapultiert.'));}else{w.w=6;lines.push(TX(esc(w.name)+' murió con su mech.',esc(w.name)+' died with the mech.',esc(w.name)+' starb mit dem Mech.'));}}
}
function plCleanup(){
  const pcw=S.warriors.find(w=>w.pc);if(pcw&&pcw.w>=6)pcw.w=5;
  S.warriors.filter(w=>w.w>=6).forEach(w=>{jlog(`${w.name} ha muerto en combate.`);const mm=S.mechs.find(m=>m.pilot===w.id);if(mm)mm.pilot=null;});
  S.warriors=S.warriors.filter(w=>w.w<6);
}
function plApplyEls(els,win,lines){
  for(const e of els){const m=S.mechs.find(x=>x.id===e.mid);if(!m)continue;
    const w=S.warriors.find(x=>x.id===m.pilot);if(w){w.m=(w.m||0)+1;w.xp=(w.xp||0)+(win?6:2);}
    if(e.A+e.S<=0){plPilotLoss(m,lines);continue;}
    const rA=e.A0>0?clamp(e.A/e.A0,0,1):1,rS=e.S0>0?clamp(e.S/e.S0,0,1):1;
    if(rA<1||rS<1){const st=m.st||(m.st=freshState(m.key));for(const l in st.ar)st.ar[l]=Math.floor(st.ar[l]*rA);if(rS<1)for(const l in st.is)st.is[l]=Math.max(1,Math.ceil(st.is[l]*rS));
      lines.push(TX(esc(MECHS[m.key].n)+' sufre daños ('+Math.round((1-rA)*100)+' % del blindaje).',esc(MECHS[m.key].n)+' is damaged ('+Math.round((1-rA)*100)+' % of armour).',esc(MECHS[m.key].n)+' ist beschädigt ('+Math.round((1-rA)*100)+' % der Panzerung).'));}
  }
  plCleanup();
}
/* ---------- mapa planetario ---------- */
const PTY={port:L3('Puerto espacial','Spaceport','Raumhafen'),cap:L3('Capital enemiga','Enemy capital','Feindliche Hauptstadt'),city:L3('Ciudad','City','Stadt'),fact:L3('Fábrica','Factory','Fabrik'),mine:L3('Mina','Mine','Mine'),pass:L3('Paso de montaña','Mountain pass','Gebirgspass'),plain:L3('Llanura','Plains','Ebene')};
const PGL={port:'⚓',cap:'★',city:'C',fact:'F',mine:'M',pass:'^',plain:'·'};
function plGen(seed){
  let s=(seed*2654435761)>>>0||1;const R=()=>(s=(s*1664525+1013904223)>>>0)/4294967296;
  const N=14,pts=[{x:10,y:52},{x:90,y:12}];
  for(let t=0;t<600&&pts.length<N;t++){const p={x:8+R()*84,y:7+R()*50};if(pts.every(q=>Math.hypot(q.x-p.x,q.y-p.y)>=14))pts.push(p);}
  const types=['port','cap'];const mid=['city','fact','mine','pass','plain','city','plain','pass','mine','fact','city','plain'];
  for(let i=2;i<pts.length;i++)types.push(mid[(i*7+Math.floor(R()*3))%mid.length]);
  const nodes=pts.map((p,i)=>({id:i,x:Math.round(p.x),y:Math.round(p.y),t:types[i],n:'',own:i===0?'p':'e',adj:[],def:types[i]==='pass'||types[i]==='cap'?1:0}));
  const NM=['Alba','Brea','Cinder','Dunmore','Elm','Falcón','Garra','Hollow','Iris','Jade','Kestrel','Lorna','Mira','Nova','Orion'];
  nodes.forEach((n,i)=>{n.n=NM[(i+Math.floor(R()*5))%NM.length]+(i>NM.length-1?' II':'');});
  const E=[];for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++)E.push([i,j,Math.hypot(nodes[i].x-nodes[j].x,nodes[i].y-nodes[j].y)]);
  E.sort((a,b)=>a[2]-b[2]);const par=nodes.map((_,i)=>i),f=x=>par[x]===x?x:(par[x]=f(par[x]));
  const link=(a,b)=>{if(!nodes[a].adj.includes(b)){nodes[a].adj.push(b);nodes[b].adj.push(a);}};
  for(const [a,b] of E){if(f(a)!==f(b)){par[f(a)]=f(b);link(a,b);}}
  let extra=0;for(const [a,b,d] of E){if(extra>=7)break;if(d<28&&R()<.45&&!nodes[a].adj.includes(b)){link(a,b);extra++;}}
  nodes.filter(n=>n.t!=='cap'&&n.t!=='port'&&nodes[0].adj.includes(n.id)).forEach(n=>n.own='n');
  return nodes;
}
function plPath(from,to){
  const N=S.plan.nodes,prev={[from]:null},q=[from];
  while(q.length){const a=q.shift();if(a===to)break;for(const b of N[a].adj)if(!(b in prev)){prev[b]=a;q.push(b);}}
  if(!(to in prev))return [];const p=[];for(let x=to;x!==null;x=prev[x])p.unshift(x);return p;
}
function plForceEls(target,df,c){
  const cl=c.foe==='clan';return mechForce(target,cl,c.cl,c.ef||(cl?c.cl:'IS')).map(k=>{const sk=[[5,6],[4,5],[4,5],[3,4]][clamp(df,0,3)];return bfFromKey(k,null,clamp(sk[0]+rnd(2),2,6));});
}
/* guarnición enemiga del planeta, en "lanzas equivalentes a las tuyas": fija por contrato, con una estimación imprecisa que se afina al avanzar */
const PGAR=[6,8,10,13];
function plGarSet(c){if(c.gar)return c;c.gar=Math.round(PGAR[clamp(c.df|0,0,3)]*(.9+Math.random()*.2)*10)/10;c.gerr=Math.round((Math.random()*.45-.2)*100)/100;return c;}
function plGarEst(c){plGarSet(c);const m=c.gar*(1+c.gerr);return {lo:Math.max(1,Math.round(m*.8)),hi:Math.max(2,Math.round(m*1.2))};}
const plGarTxt=c=>{const e=plGarEst(c);return TX('Guarnición estimada: '+e.lo+'–'+e.hi+' lanzas equivalentes (el enemigo se queda sin refuerzos al agotarla).','Estimated garrison: '+e.lo+'–'+e.hi+' lance-equivalents (the enemy cannot counterattack once it is spent).','Geschätzte Garnison: '+e.lo+'–'+e.hi+' Lanzen-Äquivalente (ist sie aufgebraucht, gibt es keine Gegenangriffe).');};
function plStart(c){
  const L=lcLive();const ref=L.reduce((a,l)=>a+lcRating(l),0)/L.length*Math.sqrt(L.length/2),f=DIFF[c.df].f;
  plGarSet(c);const sc=clamp(c.gar*.8/6.7,.6,1.4);
  const nodes=plGen(+String(c.id).replace(/\D/g,'')||7),forces=[];let fid=1;
  const add=(at,mult,gar)=>forces.push({id:fid++,at,gar,els:plForceEls(ref*mult*sc*f,c.df,c)});
  nodes.forEach(n=>{if(n.own!=='e'||n.t==='port')return;if(n.t==='cap'){add(n.id,1.5,true);return;}if(Math.random()<.6)add(n.id,.5+Math.random()*.35,true);});
  const far=nodes.filter(n=>n.own==='e'&&n.t!=='cap').sort((a,b)=>b.x-a.x).slice(0,2+Math.floor(L.length/6));far.forEach(n=>add(n.id,.8,false));
  const port=0,cap=1,used=forces.reduce((a,x)=>a+x.els.reduce((b,e)=>b+rating(e.k),0),0);
  S.plan={cid:c.id,turn:1,max:36,refR:ref*f,pool:Math.max(.4*ref*f,c.gar*ref*f-used),gar:c.gar,gerr:c.gerr,nodes,forces,fid,cap,port,sel:cap,spawns:0,capt:0,log:[TX('La DropShip aterriza en '+nodes[0].n+'. Objetivo: conquistar todas las regiones.','The DropShip lands at '+nodes[0].n+'. Objective: conquer every region.','Das Landungsschiff landet in '+nodes[0].n+'. Ziel: alle Regionen erobern.')],clashes:[]};
  L.forEach(l=>{l.at=port;l.prev=port;l.order={t:'hold'};});
  save();
}
const plLog=m=>{S.plan.log.unshift(m);S.plan.log=S.plan.log.slice(0,14);};
const plLanceAt=n=>lcLive().filter(l=>l.at===n);
const plForcesAt=n=>S.plan.forces.filter(f=>f.at===n&&f.els.some(e=>e.A+e.S>0));
function plVisible(){const P=S.plan,v=new Set();const mark=n=>{v.add(n);P.nodes[n].adj.forEach(a=>v.add(a));};P.nodes.forEach(n=>{if(n.own==='p')mark(n.id);});lcLive().forEach(l=>mark(l.at));return v;}
/* ---------- turno ---------- */
function plMoveLance(l){
  const P=S.plan;let o=l.order||{t:'hold'};const auto=l.mode==='auto';
  if(auto&&lcHP(l)<.35&&l.at!==P.port)o=l.order={t:'retreat'};
  let target=null;
  if(o.t==='seek'){const cand=P.nodes.filter(n=>n.own!=='p'||plForcesAt(n.id).length).map(n=>({n,p:plPath(l.at,n.id)})).filter(x=>x.p.length>1).sort((a,b)=>a.p.length-b.p.length);if(cand.length)target=cand[0].n.id;}
  else if(o.t==='go')target=o.node;else if(o.t==='retreat')target=P.port;
  if(target==null||target===l.at){if(o.t==='go')l.order={t:'defend'};else if(o.t==='retreat')l.order={t:'defend'};return;}
  const path=plPath(l.at,target);if(path.length<2)return;
  l.prev=l.at;l.at=path[1];l.moved=true;
  const n=P.nodes[l.at];plLog(TX(l.n+' avanza a '+n.n+'.',l.n+' advances to '+n.n+'.',l.n+' rückt nach '+n.n+' vor.'));
  if(l.at===target&&o.t==='go')l.order={t:'defend'};
}
function plEnemyMove(){
  const P=S.plan;
  if(!P.capFell&&P.nodes[P.cap].own==='p'){P.capFell=1;P.pool*=.5;plLog(TX('Cae la capital: el mando enemigo pierde la mitad de sus reservas.','The capital falls: enemy command loses half its reserves.','Die Hauptstadt fällt: das feindliche Kommando verliert die Hälfte seiner Reserven.'));}
  for(const f of P.forces){if(f.gar||!bfAlive(f.els).length)continue;
    const T=lcLive().map(l=>({n:l.at,p:plPath(f.at,l.at)})).filter(x=>x.p.length>1).sort((a,b)=>a.p.length-b.p.length);
    let tg=T.length?T[0]:null;if(!tg){const pn=P.nodes.filter(n=>n.own==='p'&&n.id!==f.at).map(n=>({n:n.id,p:plPath(f.at,n.id)})).filter(x=>x.p.length>1).sort((a,b)=>a.p.length-b.p.length)[0];tg=pn||null;}
    if(!tg||Math.random()<.2)continue;
    f.at=tg.p[1];f.moved=true;const n=P.nodes[f.at];
    if(!plLanceAt(f.at).length&&n.own==='p'){n.own='e';plLog(TX('El enemigo recupera '+n.n+'.','The enemy retakes '+n.n+'.','Der Feind erobert '+n.n+' zurück.'));}
  }
  const unit=P.refR*.6;
  if(P.pool>.02*P.refR){
    const c=S.contracts.find(x=>x.id===P.cid)||{df:1,foe:'is',ef:'IS'},en=P.nodes.filter(n=>n.own==='e'&&(n.t==='cap'||n.t==='city'||n.t==='fact'));
    const capE=P.nodes[P.cap].own==='e',when=capE?3:4;let at=null,land=false;
    if(P.turn%when===0){if(capE)at=P.cap;else if(en.length)at=pick(en).id;else{const pn=P.nodes.filter(n=>n.own==='p'&&!plLanceAt(n.id).length);if(pn.length){at=pick(pn).id;land=true;}}}
    if(at!==null){let take=Math.min(P.pool,unit);if(P.pool-take<.25*unit)take=P.pool;P.pool-=take;
      P.forces.push({id:++P.fid,at,gar:false,els:plForceEls(take,c.df,c)});
      if(land&&P.nodes[at].own==='p'){P.nodes[at].own='e';}
      plLog(land?TX('Desembarco enemigo en '+P.nodes[at].n+'.','Enemy landing at '+P.nodes[at].n+'.','Feindliche Landung bei '+P.nodes[at].n+'.'):TX('Llegan refuerzos enemigos a '+P.nodes[at].n+'.','Enemy reinforcements reach '+P.nodes[at].n+'.','Feindliche Verstärkung erreicht '+P.nodes[at].n+'.'));
      if(P.pool<=.02*P.refR){P.pool=0;plLog(TX('Las reservas enemigas se han agotado: ya no pueden contraatacar.','Enemy reserves are spent: no more counterattacks.','Die feindlichen Reserven sind aufgebraucht: keine Gegenangriffe mehr.'));}}
  }
}
/* reparaciones: en el puerto se recupera el 30 % del blindaje por turno, en una fábrica propia el 15 % (y la mitad en estructura) */
function plRepair(){
  const P=S.plan;
  for(const l of lcLive()){const n=P.nodes[l.at];if(!n||plForcesAt(n.id).length)continue;const rate=n.t==='port'?.3:n.t==='fact'&&n.own==='p'?.15:0;if(!rate)continue;
    for(const m of lcMechs(l)){if(!m.st)continue;const fs=freshState(m.key);for(const k in m.st.ar)m.st.ar[k]=Math.min(fs.ar[k],m.st.ar[k]+Math.ceil(fs.ar[k]*rate));for(const k in m.st.is)m.st.is[k]=Math.min(fs.is[k],m.st.is[k]+Math.ceil(fs.is[k]*rate/2));}}
}
function plTurn(){
  const P=S.plan;plRepair();P.forces.forEach(f=>f.moved=false);lcLive().forEach(l=>l.moved=false);
  lcLive().forEach(plMoveLance);plEnemyMove();
  const cl=[];
  for(const n of P.nodes){const ls=plLanceAt(n.id),fs=plForcesAt(n.id);
    if(ls.length&&fs.length)cl.push({node:n.id,pl:ls.map(l=>l.id),atk:ls.some(l=>l.moved)?'p':'e'});
    else if(ls.length&&n.own!=='p'){n.own='p';P.capt++;plLog(TX(n.n+' pasa a tu control.',n.n+' is now under your control.',n.n+' steht nun unter deiner Kontrolle.'));}}
  P.clashes=cl;save();plClashNext();
}
function plClashNext(){
  const P=S.plan;if(!P.clashes.length)return plEndTurn();
  const c=P.clashes[0],ls=c.pl.map(id=>lcLive().find(l=>l.id===id)).filter(Boolean),n=P.nodes[c.node],fs=plForcesAt(c.node);
  if(!ls.length||!fs.length){P.clashes.shift();return plClashNext();}
  if(!ls.some(l=>l.mode==='manual'))return plResolve(c,false);
  const ne=fs.reduce((a,f)=>a+bfAlive(f.els).length,0),vis=plVisible().has(c.node);
  modal(`<h3>${TX('Combate en','Clash at','Gefecht bei')} ${esc(n.n)}</h3><p>${c.atk==='p'?TX('Tus lanzas atacan.','Your lances attack.','Deine Lanzen greifen an.'):TX('El enemigo ataca tu posición.','The enemy attacks your position.','Der Feind greift deine Stellung an.')} ${esc(ls.map(l=>l.n).join(', '))} ${TX('contra','vs','gegen')} ${vis?ne:'?'} ${TX('mechs enemigos','enemy mechs','feindliche Mechs')}.</p><div class="btns last"><button class="btn" data-act="plauto">${TX('Autorresolver (BattleForce)','Auto-resolve (BattleForce)','Automatisch (BattleForce)')}</button>${ls.reduce((a,l)=>a+lcMechs(l).length,0)<=16?`<button class="btn pri" data-act="plplay">${TX('Jugar en el mapa táctico','Play on the tactical map','Auf der taktischen Karte spielen')}</button>`:`<span class="sub">${TX('Demasiadas fuerzas para el mapa táctico (máx. 16 mechs).','Too many forces for the tactical map (16 mechs max).','Zu viele Kräfte für die taktische Karte (max. 16 Mechs).')}</span>`}</div>`,true);
}
function plSalvage(els,lines){
  const c=S.contracts.find(x=>x.id===S.plan.cid)||{salv:30};const v=els.filter(e=>e.A+e.S<=0).reduce((a,e)=>a+MECHS[e.k].c*.05,0)*(c.salv/100+.3);
  if(v>0){S.cb+=Math.round(v);lines.push(TX('Chatarra vendida: '+fmt(v)+' C.','Scrap sold: '+fmt(v)+' C.','Schrott verkauft: '+fmt(v)+' C.'));}
}
function plAfterClash(c,pw,lines,keepDead){
  const P=S.plan,n=P.nodes[c.node],ls=c.pl.map(id=>lcLive().find(l=>l.id===id)).filter(Boolean);
  P.forces=P.forces.filter(f=>{if(f.at!==c.node)return true;f.els=f.els.filter(e=>e.A+e.S>0);return f.els.length>0;});
  if(pw==='p'){P.forces=P.forces.filter(f=>f.at!==c.node);if(n.own!=='p'){n.own='p';P.capt++;}lines.push(TX('<span class="ok">'+esc(n.n)+' es tuya.</span>','<span class="ok">'+esc(n.n)+' is yours.</span>','<span class="ok">'+esc(n.n)+' gehört dir.</span>'));plLog(TX('Victoria en '+n.n+'.','Victory at '+n.n+'.','Sieg bei '+n.n+'.'));}
  else{ls.forEach(l=>{l.at=l.prev!=null&&l.prev!==l.at?l.prev:P.port;l.order={t:'hold'};});
    if(n.own==='p'&&!plLanceAt(c.node).length)n.own='e';
    lines.push(TX('<span class="bad">Tus lanzas se retiran de '+esc(n.n)+'.</span>','<span class="bad">Your lances fall back from '+esc(n.n)+'.</span>','<span class="bad">Deine Lanzen ziehen sich aus '+esc(n.n)+' zurück.</span>'));plLog(TX('Derrota en '+n.n+'.','Defeat at '+n.n+'.','Niederlage bei '+n.n+'.'));}
  P.clashes.shift();
}
function plResolve(c){
  const P=S.plan,n=P.nodes[c.node],ls=c.pl.map(id=>lcLive().find(l=>l.id===id)).filter(Boolean),fs=plForcesAt(c.node);
  const Pe=ls.flatMap(bfLance),Ee=fs.flatMap(f=>f.els);
  const defE=n.def||0,defP=ls.some(l=>l.order&&l.order.t==='defend')?1:0;
  const r=bfFight(Pe,Ee,c.atk==='p'?defE:0,c.atk==='e'?defP+defE:0),lines=[];
  lines.push(`<b>${TX('BattleForce en','BattleForce at','BattleForce bei')} ${esc(n.n)}</b> · ${r.rounds} ${TX('rondas','rounds','Runden')} · ${r.win==='p'?`<span class="ok">${TX('Victoria','Victory','Sieg')}</span>`:`<span class="bad">${TX('Derrota','Defeat','Niederlage')}</span>`}`);
  plApplyEls(Pe,r.win==='p',lines);plSalvage(Ee,lines);plAfterClash(c,r.win,lines);
  save();plShowReport(lines);
}
function plShowReport(lines){
  modal(`<h3>${TX('Informe de combate','Combat report','Gefechtsbericht')}</h3><div class="lg">${lines.map(l=>`<div>${l}</div>`).join('')}</div><div class="btns last"><button class="btn pri" data-act="plnext">${TX('Continuar','Continue','Weiter')}</button></div>`,true);
}
function plEndTurn(){
  const P=S.plan;
  if(P.nodes.every(n=>n.own==='p')&&!P.forces.some(f=>bfAlive(f.els).length))return plWin();
  if(!lcLive().length)return plFail(TX('Todas tus lanzas han sido destruidas.','All your lances were destroyed.','Alle deine Lanzen wurden zerstört.'));
  P.turn++;
  if(P.turn>P.max)return plFail(TX('Se agotó el tiempo de la campaña.','The campaign ran out of time.','Die Kampagnenzeit ist abgelaufen.'));
  save();plRender();
}
function plClose(){S.plan=null;lcLive().forEach(l=>{l.at=null;l.order={t:'hold'};});}
function plWin(){
  const P=S.plan,c=S.contracts.find(x=>x.id===P.cid);if(!c){plClose();return hubView();}
  const lines=[`<span class="ok">${TX('Campaña planetaria ganada: las '+P.nodes.length+' regiones están en tu poder.','Planetary campaign won: all '+P.nodes.length+' regions are yours.','Planetenkampagne gewonnen: alle '+P.nodes.length+' Regionen gehören dir.')}</span>`];
  let pay=Math.round(c.est*(1+.1*P.capt)/1000)*1000;S.cb+=pay;const bonus=Math.round(pay*.25);S.cb+=bonus;
  lines.push(TX('Cobras '+fmt(pay)+' C y una bonificación de '+fmt(bonus)+' C.','You collect '+fmt(pay)+' C plus a '+fmt(bonus)+' C bonus.','Du erhältst '+fmt(pay)+' C plus '+fmt(bonus)+' C Bonus.'));
  S.rep=Math.min(100,S.rep+8);const rt=Math.round((c.tcost||0)*(c.trans||0)/100);if(rt>0){S.cb+=rt;lines.push(TX('Transporte de regreso abonado: '+fmt(rt)+' C.','Return transport paid: '+fmt(rt)+' C.','Rücktransport bezahlt: '+fmt(rt)+' C.'));}
  if(c.bond){S.cb+=c.bond;lines.push(TX('Fianza devuelta: '+fmt(c.bond)+' C.','Bond returned: '+fmt(c.bond)+' C.','Kaution zurück: '+fmt(c.bond)+' C.'));}
  S.mrb.ok++;S.warriors.forEach(w=>{w.xp=(w.xp||0)+8;});jlog(`Campaña planetaria para ${c.emp} ganada.`);
  S.active=null;S.contracts=S.contracts.filter(x=>x!==c);const days=P.turn;plClose();mrbSync();addDays(days);save();
  modal(`<h2>${TX('Informe de campaña','Campaign report','Kampagnenbericht')}</h2><div class="lg">${lines.map(l=>`<div>${l}</div>`).join('')}</div><div class="btns"><button class="btn pri" data-act="home">${TX('Volver a la base','Back to base','Zurück zur Basis')}</button></div>`,true);
}
function plFail(why){
  const P=S.plan,c=S.contracts.find(x=>x.id===P.cid);
  S.rep=Math.max(0,S.rep-8);S.active=null;if(c){S.contracts=S.contracts.filter(x=>x!==c);S.mrb.bad++;}
  const days=P.turn;plClose();addDays(days);jlog('Campaña planetaria fallida.');save();
  modal(`<h2>${TX('Campaña fallida','Campaign failed','Kampagne gescheitert')}</h2><p>${why}</p><p class="sub">${TX('El contrato queda anulado'+(c&&c.bond?' y la Junta retiene tu fianza de '+fmt(c.bond)+' C':'')+' y pierdes reputación.','The contract is void'+(c&&c.bond?' and the Board keeps your '+fmt(c.bond)+' C bond':'')+' and you lose reputation.','Der Vertrag ist aufgehoben'+(c&&c.bond?' und die Kaution von '+fmt(c.bond)+' C verfällt':'')+', du verlierst Ansehen.')}</p><div class="btns"><button class="btn pri" data-act="home">${TX('Volver a la base','Back to base','Zurück zur Basis')}</button></div>`,true);
}
/* ---------- choque táctico ---------- */
function plPlay(c){
  const P=S.plan,ls=c.pl.map(id=>lcLive().find(l=>l.id===id)).filter(Boolean),fs=plForcesAt(c.node),orig=S.contracts.find(x=>x.id===P.cid);
  const els=[];fs.forEach(f=>f.els.forEach((e,i)=>{if(e.A+e.S>0)els.push({e,fid:f.id,i});}));
  const pc={id:'plc'+newId(),sys:S.loc,emp:orig.emp,df:orig.df,types:[c.atk==='p'?'raid':'amb'],done:0,salv:orig.salv,foe:orig.foe,cl:orig.cl,ef:orig.ef,trans:0,tcost:0,est:0,due:S.day+99,plc:1,tv2:1};
  S.contracts.push(pc);P.back=S.active;S.active=pc.id;P.cur={c,els:els.map(x=>({fid:x.fid,i:x.i})),ls:ls.map(l=>l.id),keys:els.map(x=>x.e.k)};
  const ids=[];ls.forEach(l=>lcMechs(l).filter(m=>m.pilot).forEach(m=>ids.push(m.id)));
  const _bf=bioForce;bioForce=function(){return P.cur.keys.map(k=>({k,kind:'mech'}));};
  try{closeModal();startBattle(ids,false);}finally{bioForce=_bf;}
  const auto=new Set();ls.filter(l=>l.mode==='auto').forEach(l=>l.mechs.forEach(id=>auto.add(id)));
  B.mission.plc=true;
  B.units.filter(u=>u.side==='p'&&u.mech&&auto.has(u.mech.id)).forEach(u=>{u.ai=true;});
  B.units.filter(u=>u.side==='e').forEach((u,k)=>{u.plk=k;});
}
HOOK.on('battle:result',res=>{
  if(!B||!B.mission||!B.mission.plc||!S.plan)return;
  const P=S.plan,cur=P.cur,c=cur.c,lines=[],win=res==='win';
  for(const u of B.units.filter(x=>x.side==='p'&&!x.kind&&x.mech&&!x.tmp)){
    const w=u.pilot,m=u.mech;
    if(u.dead){plPilotLoss(m,lines);}else{m.st={ar:u.ar,is:u.is,gone:u.gone,crit:u.crit,ammo:u.ammo};}
    if(w){w.m=(w.m||0)+1;w.xp=(w.xp||0)+(win?10:3);}
  }
  plCleanup();
  const dead=[];B.units.filter(u=>u.side==='e').forEach(u=>{const ref=cur.els[u.plk];if(!ref)return;const f=P.forces.find(x=>x.id===ref.fid),e=f&&f.els[ref.i];if(!e)return;
    if(u.dead||u.retired){e.A=0;e.S=0;dead.push(e);}else{const fs=freshState(u.key),tot=sumO(fs.ar)+sumO(fs.is),now=sumO(u.ar)+sumO(u.is),r=tot?clamp(now/tot,.05,1):1;e.A=Math.max(1,Math.round(e.A*r));e.S=Math.max(1,Math.round(e.S*r));}});
  if(win)P.forces.filter(f=>f.at===c.node).forEach(f=>f.els.forEach(e=>{if(e.A+e.S>0){e.A=0;e.S=0;dead.push(e);}}));
  plSalvage(dead,lines);
  if(lines.length)lines.unshift(`<b>${TX('Combate táctico en','Tactical clash at','Taktisches Gefecht bei')} ${esc(P.nodes[c.node].n)}</b> · ${win?`<span class="ok">${TX('Victoria','Victory','Sieg')}</span>`:`<span class="bad">${TX('Derrota','Defeat','Niederlage')}</span>`}`);
  else lines.push(`<b>${win?TX('Victoria','Victory','Sieg'):TX('Derrota','Defeat','Niederlage')}</b>`);
  S.contracts=S.contracts.filter(x=>!x.plc);S.active=P.back;P.cur=null;B=null;
  const ls=lcLive();plAfterClash(c,win?'p':'e',lines);
  save();show();plShowReport(lines);return true;
});
/* ---------- interfaz ---------- */
function plGarInfo(){
  const P=S.plan,n=P.nodes.filter(x=>x.own==='p').length,alive=P.forces.reduce((a,f)=>a+f.els.reduce((b,e)=>b+(e.A+e.S>0?rating(e.k):0),0),0),rem=(alive+P.pool)/P.refR;
  const k=1+(P.gerr||0)*Math.max(0,1-P.capt/10),spread=clamp(.25-.02*P.capt,.06,.25),m=rem*k,lo=Math.max(0,Math.floor(m*(1-spread)*10)/10),hi=Math.ceil(m*(1+spread)*10)/10;
  const out=P.pool<=0&&alive===0?TX('El enemigo está aniquilado.','The enemy is wiped out.','Der Feind ist vernichtet.'):P.pool<=0?TX('Reservas agotadas: el enemigo ya no puede contraatacar.','Reserves spent: the enemy cannot counterattack.','Reserven aufgebraucht: keine Gegenangriffe mehr.'):TX('El enemigo aún tiene reservas.','The enemy still has reserves.','Der Feind hat noch Reserven.');
  return `<div class="sub" style="margin:4px 0"><b>${TX('Regiones','Regions','Regionen')}</b> ${n}/${P.nodes.length} · <b>${TX('Guarnición enemiga (est.)','Enemy garrison (est.)','Feindliche Garnison (gesch.)')}</b> ${lo.toFixed(1)}–${hi.toFixed(1)} ${TX('lanzas equiv.','lance-eq.','Lanzen-Äq.')} · ${out}</div>`;
}
function plRender(){
  const P=S.plan,vis=plVisible(),sel=P.nodes[P.sel],L=lcLive();
  const col={p:'#4a90c2',e:'#c25a4a',n:'#7d8794'};
  const edges=P.nodes.flatMap(n=>n.adj.filter(a=>a>n.id).map(a=>`<line x1="${n.x}" y1="${n.y}" x2="${P.nodes[a].x}" y2="${P.nodes[a].y}" stroke="#4b5563" stroke-width=".7"/>`)).join('');
  const nodes=P.nodes.map(n=>{
    const fs=plForcesAt(n.id),show=vis.has(n.id),ne=fs.reduce((a,f)=>a+bfAlive(f.els).length,0),ls=plLanceAt(n.id);
    return `<g data-act="plsel" data-id="${n.id}" style="cursor:pointer"><circle cx="${n.x}" cy="${n.y}" r="${n.t==='cap'?4.6:3.6}" fill="${col[n.own]}" stroke="${P.sel===n.id?'#ffd24d':'#0b0f14'}" stroke-width="${P.sel===n.id?1.4:.7}"/><text x="${n.x}" y="${n.y+1.3}" text-anchor="middle" font-size="3.6" fill="#fff" style="pointer-events:none">${PGL[n.t]}</text><text x="${n.x}" y="${n.y+8}" text-anchor="middle" font-size="2.6" fill="#cbd5e1" style="pointer-events:none">${esc(n.n)}</text>
    ${fs.length?`<g><rect x="${n.x+3.6}" y="${n.y-6.4}" width="5.6" height="3.8" rx=".8" fill="#7a2418" stroke="#ff8a76" stroke-width=".3"/><text x="${n.x+6.4}" y="${n.y-3.6}" text-anchor="middle" font-size="2.8" fill="#fff" style="pointer-events:none">${show?ne:'?'}</text></g>`:''}
    ${ls.slice(0,3).map((l,i)=>`<g><rect x="${n.x-9.2+i*5.8}" y="${n.y-6.4}" width="5.4" height="3.8" rx=".8" fill="#1f5f8f" stroke="#9fd0f0" stroke-width=".3"/><text x="${n.x-6.5+i*5.8}" y="${n.y-3.6}" text-anchor="middle" font-size="2.8" fill="#fff" style="pointer-events:none">${esc(l.n[0])}</text></g>`).join('')}${ls.length>3?`<text x="${n.x-9.2+17.4+1}" y="${n.y-3.6}" font-size="2.6" fill="#9fd0f0">+${ls.length-3}</text>`:''}</g>`;}).join('');
  const nvis=vis.has(sel.id),sf=plForcesAt(sel.id);
  const info=`<div class="sub"><b>${esc(sel.n)}</b> · ${LT(PTY[sel.t])} · ${sel.own==='p'?TX('tuya','yours','deine'):sel.own==='e'?TX('enemiga','enemy','feindlich'):TX('neutral','neutral','neutral')}${sel.def?' · '+TX('defendible','defensible','verteidigbar'):''}${sf.length?' · '+(nvis?sf.reduce((a,f)=>a+bfAlive(f.els).length,0)+' '+TX('mechs enemigos','enemy mechs','feindliche Mechs'):TX('fuerza desconocida','unknown force','unbekannte Truppe')):''}</div>${nvis&&sf.length?`<div class="sub">${sf.flatMap(f=>bfAlive(f.els).map(e=>esc(e.n))).join(', ')}</div>`:''}`;
  const lrows=L.map(l=>{const o=l.order||{t:'hold'},auto=l.mode==='auto';
    const opts=['hold','defend'].concat(auto?['seek']:[]).concat(['retreat']);
    return `<div class="card"><div class="rowh"><b>${esc(l.n)}</b> <span class="sub">${lcMechs(l).length} mechs · ${Math.round(lcHP(l)*100)} % · ${esc(P.nodes[l.at].n)}</span><select data-act="plmode" data-chg="1" data-id="${l.id}"><option value="auto"${auto?' selected':''}>Auto</option><option value="manual"${!auto?' selected':''}>${TX('Manual','Manual','Manuell')}</option></select></div>
    <div class="rowh"><select data-act="plord" data-chg="1" data-id="${l.id}">${opts.map(k=>`<option value="${k}"${o.t===k?' selected':''}>${LT(LORD[k])}</option>`).join('')}${o.t==='go'?`<option value="go" selected>${LT(LORD.go)}: ${esc(P.nodes[o.node].n)}</option>`:''}</select><button class="btn sm" data-act="plgo" data-id="${l.id}">${TX('Ir a','Go to','Gehe zu')} ${esc(sel.n)}</button></div></div>`;}).join('');
  P.chk=(P.chk||[]).filter(id=>L.some(l=>l.id===id));
  const chk=new Set(P.chk),groups=(typeof oFlat==='function'?oFlat().filter(x=>x.n.lv>=1):[]).map(({n})=>{const ids=[];oWalk([n],x=>{if(x.lv===0&&L.some(l=>l.id===x.id))ids.push(x.id);});return {n,ids};}).filter(g=>g.ids.length);
  const bar=`<div class="card" style="position:sticky;top:0;z-index:2"><div class="rowh"><b>${TX('Enviar varias lanzas','Send several lances','Mehrere Lanzen senden')}</b><span class="sub">${P.chk.length}/${L.length} ${TX('seleccionadas','selected','gewählt')}</span></div>
    <div style="max-height:84px;overflow:auto;display:flex;flex-wrap:wrap;gap:4px;margin:4px 0">${L.map(l=>`<button class="btn sm ${chk.has(l.id)?'pri':''}" data-act="plchk" data-id="${l.id}">${esc(l.n)}${l.at!=null&&P.nodes[l.at]?` · ${esc(P.nodes[l.at].n)}`:''}</button>`).join('')}</div>
    <div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:4px"><button class="btn sm" data-act="plchkall">${TX('Todas','All','Alle')}</button><button class="btn sm" data-act="plchkall" data-n="1">${TX('Ninguna','None','Keine')}</button>${groups.map(g=>`<button class="btn sm" data-act="plchkg" data-id="${g.n.id}">+ ${esc(g.n.name)} (${g.ids.length})</button>`).join('')}</div>
    <div class="btns" style="margin:0"><button class="btn pri" data-act="plgosel" ${P.chk.length?'':'disabled'}>${TX('Enviar a','Send to','Senden nach')} ${esc(sel.n)}</button>${['hold','defend','retreat'].map(k=>`<button class="btn sm" data-act="plordsel" data-k="${k}" ${P.chk.length?'':'disabled'}>${LT(LORD[k])}</button>`).join('')}</div></div>`;
  modal(`<h2>${TX('Campaña planetaria','Planetary campaign','Planetenkampagne')} <span class="sub">${TX('turno','turn','Runde')} ${P.turn}/${P.max} · ${TX('regiones tomadas','regions taken','eroberte Regionen')} ${P.capt}</span></h2>
  <svg viewBox="0 0 100 64" style="width:100%;max-width:640px;background:#10151c;border-radius:8px;border:1px solid #2a3340">${edges}${nodes}</svg>${plGarInfo()}${info}
  ${bar}<div style="max-height:260px;overflow:auto">${lrows}</div><div class="lg" style="max-height:110px;overflow:auto">${P.log.slice(0,8).map(l=>`<div>${esc(l)}</div>`).join('')}</div>
  <div class="btns last"><button class="btn" data-act="plexit">${TX('Salir (se guarda)','Leave (saved)','Verlassen (gespeichert)')}</button><button class="btn pri" data-act="plend">${TX('Terminar turno','End turn','Runde beenden')}</button></div>`,true);
}
Object.assign(ACT,{
  plsel(d){S.plan.sel=+d.id;plRender();},
  plmode(d,el){const l=lcLive().find(x=>x.id==d.id);if(l){l.mode=el.value;if(l.mode==='manual'&&l.order.t==='seek')l.order={t:'hold'};}save();plRender();},
  plord(d,el){const l=lcLive().find(x=>x.id==d.id);if(l&&el.value!=='go')l.order={t:el.value};save();plRender();},
  plgo(d){const l=lcLive().find(x=>x.id==d.id);if(l){l.order={t:'go',node:S.plan.sel};}save();plRender();},
  plchk(d){const P=S.plan;P.chk=P.chk||[];const id=+d.id,i=P.chk.indexOf(id);i<0?P.chk.push(id):P.chk.splice(i,1);plRender();},
  plchkall(d){const P=S.plan;P.chk=d.n?[]:lcLive().map(l=>l.id);plRender();},
  plchkg(d){const P=S.plan,n=oNodeById(d.id);if(!n)return;const ids=[];oWalk([n],x=>{if(x.lv===0)ids.push(x.id);});const live=new Set(lcLive().map(l=>l.id));const g=ids.filter(i=>live.has(i));P.chk=P.chk||[];const all=g.every(i=>P.chk.includes(i));P.chk=all?P.chk.filter(i=>!g.includes(i)):[...new Set([...P.chk,...g])];plRender();},
  plgosel(d){const P=S.plan;for(const l of lcLive())if((P.chk||[]).includes(l.id))l.order={t:'go',node:P.sel};save();plRender();},
  plordsel(d){const P=S.plan;for(const l of lcLive())if((P.chk||[]).includes(l.id))l.order={t:d.k};save();plRender();},
  plend(){plTurn();},
  plexit(){closeModal();save();hubView();},
  plauto(){const c=S.plan.clashes[0];plResolve(c);},
  plplay(){const c=S.plan.clashes[0];plPlay(c);},
  plnext(){closeModal();plClashNext();}
});
/* ---------- contratos y despliegue ---------- */
MTYPES.push({id:'pl',n:'Campaña planetaria',obj:'plan',pl:1,d:'Campaña por turnos sobre un mapa de regiones con tus lanzas (BattleForce): conquista todas las regiones antes de que se agote el tiempo; la guarnición enemiga es limitada y, sin reservas, no puede contraatacar.',req:()=>false});
{const _gc=genContracts;genContracts=function(){
  _gc.apply(this,arguments);
  if(!S||(S.career&&!S.career.indep)||!lcReady()||S.contracts.some(x=>x.pl))return;
  const base=S.contracts.find(x=>x.id!==S.active&&!x.special&&!x.story&&!x.order&&MTYPES.find(t=>t.id===x.types[0]&&!t.urban));
  if(!base||Math.random()>.7)return;
  const c=JSON.parse(JSON.stringify(base));c.id=newId();c.types=['pl'];c.done=0;c.pl=1;c.est=Math.round(base.est*3.2/1000)*1000;
  plGarSet(c);c.ctx=(c.ctx?c.ctx+' · ':'')+TX('Campaña planetaria: conquista todas las regiones con dos o más lanzas.','Planetary campaign: conquer every region with two or more lances.','Planetenkampagne: erobere alle Regionen mit zwei oder mehr Lanzen.')+' '+plGarTxt(c);
  S.contracts.push(c);};}
{const _dp=ACT.deploy;ACT.deploy=function(d,el){
  const c=S.contracts.find(x=>x.id===S.active);
  if(!c||!c.pl||S.loc!==c.sys||S.day>c.due)return _dp(d,el);
  if(!lcReady())return toast(TX('Necesitas dos lanzas de al menos dos mechs (Mi unidad > Organización).','You need two lances of at least two mechs (Company > Manage lances).','Du brauchst zwei Lanzen mit je mindestens zwei Mechs (Kompanie > Lanzen verwalten).'));
  if(!S.plan||S.plan.cid!==c.id)plStart(c);
  plRender();};}
