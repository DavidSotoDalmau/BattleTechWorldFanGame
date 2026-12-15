/* ================= IA ================= */
function foesOf(u){return B.units.filter(x=>x.side!==u.side&&isAlive(x)&&!x.on);}
/* Objetivo sin tropas enemigas: en Demolición los mechs automáticos del jugador atacan el edificio marcado */
function aiGoal(u){const m=B&&B.mission;if(!m||m.obj!=='dem'||!m.tgt||u.side!=='p'||!u.ai)return null;const bd=B.map.bd&&B.map.bd[m.tgt];if(!bd||!isBld(B.map.t[m.tgt]))return null;return bproxy('b:'+m.tgt);}
/* Asalto a base: si no hay ningún enemigo a tiro, los automáticos baten el muro más cercano para abrir paso */
function aiBreach(u){if(u.side!=='p'||!u.ai||u.kind||!B.mission||B.mission.obj!=='base'||!B.map.bd)return;
  const foes=foesOf(u);if(!foes.length)return;let wb=null,ws=1e9;
  for(const k in B.map.bd){const bd=B.map.bd[k];if(!bd||!bd.wall||!isBld(B.map.t[k]))continue;const [q,r]=k.split(',').map(Number),h={q,r},d=hdist(u,h);if(d>9||losInfo({q:u.q,r:u.r},h).block)continue;
    const sc=Math.min(...foes.map(f=>hdist(h,f)))*2+d*.5+bd.cf/20;if(sc<ws){ws=sc;wb=k;}}
  if(wb){const px=bproxy('b:'+wb),pl=planFire(u,px,12);if(pl.sel.length)setDecl(u,px,pl.sel);}}
function idealRange(u){let s=0,w=0;u.d.wp.forEach(([k],i)=>{if(!weaponOK(u,i))return;const W=WPN[k],e=W.dmg*(W.cl||1)*.7+1;s+=W.r[1]*e;w+=e;});return w?clamp(Math.round(s/w)-1,2,8):1;}
/* órdenes de comportamiento de las unidades autónomas del jugador: agg (agresivo), def (defensivo), sup (apoyo), ret (retirada) */
function ordAnchor(u){let b=null,bd=99;for(const x of B.units){if(x.side!=='p'||x.ai||!isAlive(x)||x===u)continue;const d=hdist(u,x);if(d<bd){bd=d;b=x;}}return b;}
function shouldRetreat(u){return hpOf(u)<.33||!u.d.wp.some((x,i)=>weaponOK(u,i));}
function aiMoveUnit(u){
  if(!canAct(u)||u.on)return;
  if(u.hid){if(B.units.some(f=>f.side!==u.side&&isAlive(f)&&!f.kind&&hdist(f,u)<=8))revealHid(u,'salta la emboscada');else{u.moved='stand';return;}}
  if(u.prone){standUp(u);return;}
  let foes=foesOf(u);if(!foes.length){const g=aiGoal(u);if(g)foes=[g];}if(!foes.length)return;
  if(!u.mv&&typeof hasMasc==='function'&&hasMasc(u)){u.mascOn=(u.mascN||0)<2&&Math.min(...foes.map(f=>hdist(u,f)))>7;}
  const near=(q,r)=>Math.min(...foes.map(f=>hdist({q,r},f)));
  const nearest=()=>foes.reduce((a,b)=>hdist(u,a)<=hdist(u,b)?a:b);
  const ord=u.side==='p'&&u.ai?(u.ord||'agg'):null,anc=ord?ordAnchor(u):null;
  const ancFoe=anc&&foes.length?foes.reduce((a,b)=>hdist(anc,a)<=hdist(anc,b)?a:b):null;
  const retreat=(u.side==='e'&&shouldRetreat(u))||(ord==='ret')||(ord&&ord!=='agg'&&shouldRetreat(u))||(ord==='agg'&&!u.d.wp.some((x,i)=>weaponOK(u,i)));
  if(retreat&&isEdge(B.map,u.q,u.r)){retire(u);return;}
  let ideal=retreat?99:idealRange(u);const modes=['walk'];
  if(runMP(u)>walkMP(u))modes.push('run');if(jumpMP(u))modes.push('jump');
  let best=null;
  const tgtF=nearest(),maxR=u.d.wp.reduce((m,[w],i)=>weaponOK(u,i)?Math.max(m,WPN[w].r[1]):m,0),inRange0=hdist(u,tgtF)<=maxR;
  /* sin línea de visión (muros) ni alcance sobre ningún enemigo: el automático del jugador no se queda a distancia ideal, avanza y busca ángulo de tiro */
  const blind=!retreat&&u.side==='p'&&u.ai&&foes.every(f=>f.kind==='bld'||hdist(u,f)>maxR||losInfo({q:u.q,r:u.r},f).block);
  if(blind)ideal=1;
  for(const mode of modes){
    const cells=reachFor(u,mode);cells.set(hk(u.q,u.r),{q:u.q,r:u.r,f:u.f,c:0,hx:0,prev:null});
    for(const [k,s] of cells){
      let sc;
      if(retreat)sc=-edgeDist(B.map,s.q,s.r)*3+near(s.q,s.r)*.3;
      else{
        const d=near(s.q,s.r);sc=-Math.abs(d-ideal)*2;
        if(d<=1&&ideal>2)sc-=3;
        const t=B.map.t[k]||'c';if(u.side==='e'&&B.map.mines&&B.map.mines[k])sc-=40;if(typeof fireAt==='function'&&fireAt(s.q,s.r))sc-=u.kind?3:25;sc+=t==='lw'?1:t==='hw'?1.5:t==='wa'?-1:t==='hl'?1:t==='mt'?1.5:t==='la'?-4:t==='ic'||t==='sw'?-.5:BLD[t]?(u.kind==='inf'?2.5:.4):0;
        if(d<=u.d.wp.reduce((m,[w])=>Math.max(m,WPN[w].r[1]),0)&&!losInfo({q:s.q,r:s.r},tgtF).block)sc+=1.5;
        if(blind&&d<=maxR&&!losInfo({q:s.q,r:s.r},tgtF).block)sc+=6;
        sc+=.1*tmm(s.hx||0);
        if(s.c===0&&s.hx===0&&mode==='walk'&&d<=maxR)sc+=1.2;
        if(ord==='def'&&anc)sc=sc*.5-Math.max(0,hdist(s,anc)-3)*2.5;
        else if(ord==='sup'&&anc&&ancFoe)sc=sc*.5-Math.abs(hdist(s,ancFoe)-ideal)*1.2-Math.max(0,hdist(s,anc)-4)*2.5;
      }
      if(mode==='run')sc-=((inRange0?2.4:.4)+(u.heat>=5?1:0))*(ord==='agg'?.6:1);if(mode==='jump')sc-=inRange0?1.6:.8;
      if(!best||sc>best.sc)best={sc,mode,s};
    }
  }
  if(!best)return;
  if(best.s.c===0&&best.s.hx===0&&best.mode!=='jump'){standStill(u);}
  else applyMove(u,best.mode,best.s);
  // orientar hacia el enemigo más cercano
  const tf=foes.reduce((a,b)=>hdist(u,a)<=hdist(u,b)?a:b);
  let guard=0;
  while(!retreat&&guard++<6&&u.mpLeft>0){
    const rel=relAng(u,u.f,tf);if(Math.abs(rel)<=120.01)break;rotate(u,rel>0?1:-1);
  }
  if(retreat&&isEdge(B.map,u.q,u.r))retire(u);
}
function aiMoveSide(side){for(const u of B.units.filter(x=>x.side===side&&isAlive(x)&&!x.done))aiMoveUnit(u);}
function planFire(u,t,budget,ex,h0){
  if(u.kind)budget=99;
  const los=losInfo(u,t),opts=[];
  u.d.wp.forEach(([k],i)=>{if(ex&&ex.has(i))return;const th=toHitW(u,t,i,los);if(th.ok){const p=P2(th.need);opts.push({i,heat:WPN[k].heat*(WPN[k].ultra?2:1),e:expDmg(k,p,u),p});}});
  opts.sort((a,b)=>b.e/(b.heat+.6)-a.e/(a.heat+.6));
  const sel=[];let heat=u.heat+u.turnHeat-dissip(u)+(h0||0);let tot=0;
  for(const o of opts){if(o.heat===0||heat+o.heat<=budget||(o.e>=8&&heat+o.heat<=budget+4)){sel.push(o.i);heat+=o.heat;tot+=o.e;}}
  return {sel,e:tot};
}
function aiFireSide(side,f){
  for(const u of B.units.filter(x=>x.side===side&&canAct(x)&&!x.on&&(!f||f(x)))){
    let best=null,ancF=null;const tw0=u.tw||0;
    for(const tw of (u.kind?[0]:[0,-1,1])){u.tw=tw;
      let fl=foesOf(u);if(!fl.length){const g=aiGoal(u);if(g)fl=[g];}
      for(const t of fl){if(hdist(u,t)>24)continue;if(B.zell&&!B.dezgra&&u.side==='e'&&t.id!==u.duel)continue;const pl=planFire(u,t,12);if(!pl.sel.length)continue;
        const sc=pl.e*(1+(1-hpOf(t))*.6)+(t.prone||immobile(t)?1:0)-(tw?.01:0)+(u.side==='p'&&u.ai&&u.ord==='sup'&&(ancF||(ancF=ordAnchor(u)))&&hdist(t,ancF)<=5?1.2:0);if(!best||sc>best.sc)best={sc,t,sel:pl.sel,tw};}}
    u.tw=best?best.tw:tw0;
    if(best){setDecl(u,best.t,best.sel);aiSplit(u,best);}else aiBreach(u);
  }
}
/* la IA tambien reparte armas sobrantes entre otros objetivos (los Clanes en zellbrigen y las unidades no mech no lo hacen) */
function aiSplit(u,best){
  if(u.kind||(u.side==='e'&&B.clanFoe)||(u.d&&u.d.clan))return;
  const used=new Set(best.sel);let h0=0;best.sel.forEach(i=>{const k=u.d.wp[i][0];h0+=WPN[k].heat*(WPN[k].ultra?2:1);});
  const alts=foesOf(u).filter(t=>t.id!==best.t.id&&hdist(u,t)<=24).map(t=>({t,pl:planFire(u,t,12,used,h0)})).filter(x=>x.pl.sel.length&&x.pl.e>=1.5).sort((a,b)=>b.pl.e-a.pl.e);
  for(const a of alts){
    const sel=a.pl.sel.filter(i=>!used.has(i));if(!sel.length)continue;
    sel.forEach(i=>{used.add(i);const k=u.d.wp[i][0];h0+=WPN[k].heat*(WPN[k].ultra?2:1);});
    addDecl(u,a.t,sel);
  }
}
function setDecl(u,t,ws){B.decl=B.decl.filter(d=>d.a!==u.id);if(ws.length)B.decl.push({a:u.id,t:t.id,ws,aim:(u.side!=='p'||u.ai)&&typeof aiAim==='function'?aiAim(u,t,ws):''});}
/* fuego a varios objetivos: cada arma va a un solo objetivo; el primero declarado es el principal y los demás son secundarios */
function addDecl(u,t,ws,aim){
  const keep=[];let found=false;
  for(const d of B.decl.filter(x=>x.a===u.id)){
    if(d.t===t.id){found=true;if(ws.length)keep.push({a:u.id,t:t.id,ws:[...ws],aim:aim||''});}
    else{const rest=d.ws.filter(i=>!ws.includes(i));if(rest.length)keep.push({a:u.id,t:d.t,ws:rest});}
  }
  if(!found&&ws.length)keep.push({a:u.id,t:t.id,ws:[...ws],aim:aim||''});
  B.decl=B.decl.filter(x=>x.a!==u.id).concat(keep);
}
function aiPhysSide(side,f){
  for(const u of B.units.filter(x=>x.side===side&&canAct(x)&&!x.prone&&(!f||f(x)))){
    let best=null;
    for(const t of foesOf(u)){
      for(const type of ['punch','kick','charge','dfa','hatchet','leg','swarm']){if(u.side==='p'&&u.ord==='def'&&(type==='charge'||type==='dfa'))continue;const th=toHitPhys(u,t,type);if(!th.ok)continue;
        const dm=type==='leg'?4:type==='swarm'?Math.max(2,Math.ceil(u.n*u.d.pd)*2):type==='kick'?Math.ceil(u.d.t/5)*tsmX(u):type==='hatchet'?Math.ceil(u.d.t/5)*tsmX(u):type==='charge'?Math.ceil(u.d.t/10)*Math.max(1,u.hexes||1)-Math.ceil(t.d.t/10)*.7:type==='dfa'?Math.ceil(u.d.t/10)*3-Math.ceil(u.d.t/5)*.8:Math.ceil(u.d.t/10)*2;const sc=P2(th.need)*dm;if(sc>=2&&(!best||sc>best.sc))best={sc,t,type};}
    }
    if(best)B.pdecl=B.pdecl.filter(d=>d.a!==u.id).concat({a:u.id,t:best.t.id,type:best.type});
  }
}

