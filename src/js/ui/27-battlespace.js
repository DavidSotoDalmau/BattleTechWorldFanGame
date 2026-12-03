/* ================= combate espacial (BattleSpace simplificado) ================= */
/* Valores de juego simplificados a partir de las clases Leopard, Union y Overlord (masa, integridad estructural, empuje y armamento). Cada bahía agrupa sus armas en un «factor de fuego», como en BattleSpace. */
const SPACE={
 LEO:{si:70,ar:{N:60,L:45,R:45,A:27},tp:4,bays:[{n:'Proa · 2 PPC',arc:'N',ff:20,r:[6,12,18]},{n:'Proa · 3 LRM-20',arc:'N',ff:30,r:[7,14,21]},{n:'Babor · 2 LL y 3 ML',arc:'L',ff:31,r:[5,10,15]},{n:'Estribor · 3 LL y 4 ML',arc:'R',ff:44,r:[5,10,15]}]},
 UNI:{si:110,ar:{N:75,L:62,R:62,A:26},tp:3,bays:[{n:'Proa · 3 PPC',arc:'N',ff:30,r:[6,12,18]},{n:'Proa · 6 AC/5',arc:'N',ff:30,r:[6,12,18]},{n:'Babor · 3 LRM-20 y 6 ML',arc:'L',ff:60,r:[5,10,15]},{n:'Estribor · 3 LRM-20 y 6 ML',arc:'R',ff:60,r:[5,10,15]},{n:'Popa · 5 LL',arc:'A',ff:40,r:[5,10,15]}]},
 OVL:{si:180,ar:{N:90,L:75,R:75,A:30},tp:3,bays:[{n:'Proa · 3 PPC y 2 AC/20',arc:'N',ff:70,r:[6,12,18]},{n:'Babor · 3 PPC y 6 ML',arc:'L',ff:60,r:[6,12,18]},{n:'Estribor · 6 AC/5 y 6 ML',arc:'R',ff:60,r:[5,10,15]},{n:'Popa · 3 LRM-20 y 6 LL',arc:'A',ff:78,r:[5,10,15]}]}
};
const ARCN={N:'proa',L:'babor',R:'estribor',A:'popa'};
const ARCMAP={front:'N',left:'L',right:'R',rear:'A'};
const SBW=26,SBH=18,SZS=24;
let SB=null;
const sbShip=id=>SB.ships.find(x=>x.id===id);
const sbAlive=x=>x.si>0&&!x.fled;
const sbIn=(q,r)=>{const o=toOff(q,r);return o.x>=0&&o.x<SBW&&o.y>=0&&o.y<SBH;};
const sbSpeed=(vq,vr)=>hdist({q:0,r:0},{q:vq,r:vr});
function sbMake(side,cls,name,x,y,f,skill){const d=SPACE[cls],h=fromOff(x,y);
  return {id:++SB.uid,side,cls,name,q:h.q,r:h.r,f,vq:0,vr:0,ar:{...d.ar},arMax:{...d.ar},si:d.si,siMax:d.si,tpBase:d.tp,tp:d.tp,bays:d.bays.map(b=>({...b,ok:true})),skill,fled:false,engHit:0,gunHit:0,plan:null};}
function sbStart(){
  const r=Math.random(),cls=S.ds==='LEO'?(r<.6?['LEO']:r<.9?['LEO','LEO']:['UNI']):S.ds==='UNI'?(r<.5?['LEO','LEO']:r<.85?['UNI']:['UNI','LEO']):(r<.5?['UNI','LEO']:['UNI','UNI']);
  const names=['Cuervo Negro','Tiburón Rojo','Víbora','Sable','Garra','Hiena'].sort(()=>Math.random()-.5);
  SB={uid:0,ships:[],turn:0,phase:'move',decl:[],log:[],ev:[],over:null,ui:{sel:null,tgt:null,asg:new Set()},v:{x:0,y:0,s:1}};
  const me=sbMake('p',S.ds,DROPS[S.ds].n+' (tu nave)',3,9,2,clamp(5-expLevel()-(roleLvl('nav','spc')>=3?1:0),2,5));me.f=1;SB.ships.push(me);
  cls.forEach((c,i)=>{const e=sbMake('e',c,'Pirata '+DROPS[c].n+' «'+names[i]+'»',19+rnd(3),cls.length===1?9:5+i*8,4,5);SB.ships.push(e);});
  SB.ships.filter(x=>x.side==='e').forEach(e=>{const o=SB.ships[0];const rel=relAng(e,0,o);e.f=Math.round(rel/60+6)%6;});
  HOOK.emit('sb:start');
  SB.ui.sel=me.id;sbNewTurn();sbBuildView();
}
function sbNewTurn(){SB.turn++;SB.phase='move';SB.decl=[];SB.ev=[];
  for(const x of SB.ships){x.tp=Math.max(1,x.tpBase-x.engHit);x.plan={f:x.f,vq:x.vq,vr:x.vr,tp:x.tp};}
  SB.ui.tgt=null;SB.ui.asg=new Set();}
function sbPlayer(){return SB.ships.find(x=>x.side==='p');}
function sbPlanEnd(x){const pl=x.plan;return {q:x.q+pl.vq,r:x.r+pl.vr};}
function sbTurn(dir){const pl=sbPlayer().plan;if(pl.tp<1)return;pl.f=(pl.f+dir+6)%6;pl.tp--;}
function sbAccel(k){const pl=sbPlayer().plan;if(pl.tp<1)return;const nq=pl.vq+k*DIRS[pl.f][0],nr=pl.vr+k*DIRS[pl.f][1];if(sbSpeed(nq,nr)>10)return;pl.vq=nq;pl.vr=nr;pl.tp--;}
function sbBay(a,b,t){
  if(!b.ok)return {ok:false,why:'Destruida'};
  const d=hdist(a,t);if(d>b.r[2])return {ok:false,why:'Fuera de alcance'};
  if(ARCMAP[arcOf(relAng(a,a.f,t))]!==b.arc)return {ok:false,why:'Fuera de arco'};
  const parts=[['Artillero',a.skill],['Alcance',d<=b.r[0]?0:d<=b.r[1]?2:4]];
  if(a.gunHit)parts.push(['Control de tiro dañado',a.gunHit]);
  const sp=sbSpeed(t.vq,t.vr);if(sp>=6)parts.push(['Objetivo veloz',1]);
  const need=parts.reduce((x,y)=>x+y[1],0);
  return {ok:need<=12,need,parts,d,why:need>12?'Imposible':''};
}
function sbAiMove(x){
  const foes=SB.ships.filter(y=>y.side!==x.side&&sbAlive(y));if(!foes.length)return;
  const flee=x.runs||x.si/x.siMax<.35;let best=null;
  for(const df of [0,1,-1,2,-2,3]){const c1=Math.abs(df);if(c1>x.tp)continue;const f=(x.f+df+6)%6;
    for(let k=-(x.tp-c1);k<=x.tp-c1;k++){
      const vq=x.vq+k*DIRS[f][0],vr=x.vr+k*DIRS[f][1];if(sbSpeed(vq,vr)>8)continue;
      const q=x.q+vq,r=x.r+vr;let sc;
      if(!sbIn(q,r))sc=flee?600:-600;
      else{sc=0;for(const t of foes){const tp={q:t.q+t.vq,r:t.r+t.vr},d=hdist({q,r},tp);let mine=0,theirs=0;
          for(const b of x.bays){if(b.ok&&d<=b.r[2]&&ARCMAP[arcOf(relAng({q,r},f,tp))]===b.arc)mine+=b.ff*(d<=b.r[1]?1:.6);}
          for(const b of t.bays){if(b.ok&&d<=b.r[2]&&ARCMAP[arcOf(relAng(tp,t.f,{q,r}))]===b.arc)theirs+=b.ff*(d<=b.r[1]?1:.6);}
          sc+=flee?(-theirs*1.5+d*4):(mine-theirs*.7-Math.abs(d-8)*.8);}
        sc-=Math.abs(k)*.1+c1*.1;}
      if(!best||sc>best.sc)best={sc,f,vq,vr};}}
  if(best){x.plan={f:best.f,vq:best.vq,vr:best.vr,tp:0};}
}
function sbApplyMove(){
  for(const x of SB.ships.filter(sbAlive)){if(x.side==='e'||x.ai)sbAiMove(x);}
  SB.ev=[{k:'sec',t:'Movimiento · turno '+SB.turn}];
  for(const x of SB.ships.filter(sbAlive)){const pl=x.plan;x.f=pl.f;x.vq=pl.vq;x.vr=pl.vr;x.q+=x.vq;x.r+=x.vr;
    if(!sbIn(x.q,x.r)){x.fled=true;SB.ev.push({k:'txt',t:`<b class="${x.side}">${esc(x.name)}</b> sale del mapa y abandona el combate.`});}}
  SB.phase='fire';SB.decl=[];SB.ui.tgt=null;SB.ui.asg=new Set();
  const live=SB.ships.filter(sbAlive);
  if(!live.some(x=>x.side==='p')||!live.some(x=>x.side==='e'))return sbCheck();
  sbAiFire();
}
function sbAiFire(){
  for(const x of SB.ships.filter(y=>(y.side==='e'||y.ai)&&sbAlive(y))){
    x.bays.forEach((b,i)=>{let best=null;for(const t of SB.ships.filter(y=>y.side!==x.side&&sbAlive(y))){const a=sbBay(x,b,t);if(a.ok){const sc=b.ff*P2(a.need)*(2-t.si/t.siMax);if(!best||sc>best.sc)best={sc,t};}}
      if(best)SB.decl.push({a:x.id,bay:i,t:best.t.id});});}
}
function sbAutoPlayer(){const me=sbPlayer();SB.decl=SB.decl.filter(d=>d.a!==me.id);
  me.bays.forEach((b,i)=>{let best=null;for(const t of SB.ships.filter(y=>y.side==='e'&&sbAlive(y))){const a=sbBay(me,b,t);if(a.ok){const sc=b.ff*P2(a.need)*(2-t.si/t.siMax);if(!best||sc>best.sc)best={sc,t};}}
    if(best)SB.decl.push({a:me.id,bay:i,t:best.t.id});});}
function sbDamage(t,arc,dmg){
  const a0=t.ar[arc],s0=t.si,take=Math.min(a0,dmg),rem=dmg-take;t.ar[arc]=a0-take;if(rem>0)t.si=Math.max(0,t.si-rem);
  SB.ev.push({k:'sdmg',u:t.name,us:t.side,arc,dmg,a0,a1:t.ar[arc],s0,s1:t.si});
  if(rem>0&&t.si>0){const roll=r2(),dice=LD.slice();let res='';
    if(roll>=9){const k=d6();
      if(k<=2){t.engHit++;res='Motores dañados (−1 PT)';}
      else if(k<=4){const ok=t.bays.filter(b=>b.ok);if(ok.length){const b=pick(ok);b.ok=false;res='Bahía destruida: '+b.n;}}
      else if(k===5){t.gunHit++;res='Control de tiro dañado (+1)';}
      else{t.si=Math.max(0,t.si-2);res='Incendio interno (−2 estructura)';}}
    SB.ev.push({k:'scrit',u:t.name,us:t.side,dice,roll,res});}
  if(t.si<=0)SB.ev.push({k:'txt',t:`<b class="${t.side}">${esc(t.name)}</b> queda destruida.`});
}
function sbFire(){
  SB.ev=[{k:'sec',t:'Fuego · turno '+SB.turn}];
  const plan=SB.decl.map(d=>{const a=sbShip(d.a),t=sbShip(d.t),b=a.bays[d.bay];return {a,t,b,att:sbBay(a,b,t)};});
  for(const p of plan){
    if(!p.att.ok)continue;
    const roll=r2(),dice=LD.slice(),hit=roll>=p.att.need;
    SB.ev.push({k:'atk',a:p.a.name,as:p.a.side,t:p.t.name,ts:p.t.side,w:p.b.n+' (FF '+p.b.ff+')',wl:'',need:p.att.need,parts:p.att.parts,dice,roll,hit});
    if(hit)sbDamage(p.t,ARCMAP[arcOf(relAng(p.t,p.t.f,p.a))],p.b.ff);
  }
  SB.decl=[];sbCheck();
}
function sbCheck(){
  const live=SB.ships.filter(sbAlive),me=sbPlayer();
  if(me.si<=0)SB.over='lose';
  else if(me.fled)SB.over='escape';
  else if(!live.some(x=>x.side==='e'))SB.over='win';
  else if(SB.turn>=(SB.maxT||12))SB.over='draw';
  HOOK.emit('sb:check');
}
function sbReport(){
  const ev=SB.ev;SB.ev=[];
  if(!SB.over&&!ev.some(e=>e.k!=='sec'&&e.k!=='txt'))return;
  modal(`<h2>Tiradas</h2>${reportHTML(ev)}<div class="btns last"><button class="btn pri" data-act="sbcont">${SB.over?'Terminar el combate ▶':'Continuar ▶'}</button></div>`,true);
}
/* --- resultado y regreso al viaje --- */
function sbEnd(res){
  HOOK.emit('sb:pre-end',res);if(HOOK.first('sb:end',res))return;
  const me=sbPlayer(),T=TRV,lines=[];
  const rep=Math.round(Object.keys(me.arMax).reduce((a,k)=>a+(me.arMax[k]-me.ar[k]),0)*400+(me.siMax-me.si)*3000);
  T.ev.push({k:'sec',t:'Combate espacial'});
  if(res==='win'){const dead=SB.ships.filter(x=>x.side==='e'&&x.si<=0).length,loot=SB.ships.filter(x=>x.side==='e'&&x.si<=0).reduce((a)=>a+(80+rnd(200))*1000,0);T.X.cost-=loot;
    lines.push(`<b class="ok">Victoria.</b> ${dead} nave(s) pirata(s) destruida(s); recuperas material por valor de ${fmt(loot)} C.`);}
  else if(res==='escape'||res==='draw'){T.X.days+=2;lines.push(res==='escape'?'Escapas del combate saliendo del mapa. Pierdes 2 días.':'Los piratas rompen el contacto. Pierdes 2 días.');}
  else if(res==='surrender'){const c=Math.min(S.cb,(150+rnd(250))*1000);T.X.cost+=c;T.X.days+=2;lines.push(`Te rindes y pagas un rescate de ${fmt(c)} C. Retraso de 2 días.`);}
  else{const c=Math.min(S.cb,(300+rnd(200))*1000);T.X.cost+=c;T.X.days+=3;lines.push(`<b class="bad">Derrota.</b> Los piratas abordan tu nave y se llevan un rescate de ${fmt(c)} C.`);
    const boarded=S.mechs.filter(m=>T.ids.includes(m.id));if(boarded.length){const m=pick(boarded);S.mechs=S.mechs.filter(x=>x!==m);T.ids=T.ids.filter(i=>i!==m.id);lines.push(`<b class="bad">Se llevan un mech: ${esc(mechName(m))}.</b>`);}}
  if(rep>0&&res!=='surrender'){T.X.cost+=rep;lines.push(`Reparaciones de la nave: ${fmt(rep)} C.`);}
  lines.forEach(t=>T.ev.push({k:'txt',t}));
  SB=null;T.enc=null;travelUI(travelStep());
}
/* --- interfaz del combate espacial --- */
function sbBuildView(){
  $('#top').style.display='none';$('#nav').style.display='none';const v=$('#view');v.className='bt';
  v.innerHTML=`<div class="battle"><div class="hud"><b id="sh1"></b><span id="sh2"></span><button class="btn sm" data-act="sbmenu">Menú</button></div><div class="cvw" id="scvw"><canvas id="scv"></canvas><div class="zoom"><button data-act="sbzin" aria-label="Acercar">+</button><button data-act="sbzout" aria-label="Alejar">−</button><button data-act="sbctr" aria-label="Ver todo">◎</button></div></div><div class="sheet" id="ssheet"></div></div>`;
  SB.cv=$('#scv');
  const stars=[];for(let i=0;i<110;i++)stars.push([Math.random(),Math.random(),Math.random()]);SB.stars=stars;
  sbBind(SB.cv);if(window.ResizeObserver)new ResizeObserver(()=>sbResize()).observe($('#scvw'));
  sbUI();
  requestAnimationFrame(()=>{if(!SB)return;sbResize();sbFit();sbUI();sbDraw();});
}
function sbResize(){if(!SB||!SB.cv||!SB.cv.isConnected)return;const p=SB.cv.parentElement,w=p.clientWidth,h=p.clientHeight,dpr=window.devicePixelRatio||1;SB.cv.width=w*dpr;SB.cv.height=h*dpr;SB.cv.style.width=w+'px';SB.cv.style.height=h+'px';SB.dpr=dpr;SB.cw=w;SB.ch=h;sbDraw();}
function sbFit(){const mw=(1.5*(SBW-1)+2)*SZS,mh=(Math.sqrt(3)*(SBH+.5))*SZS,s=clamp(Math.min((SB.cw||340)/mw,(SB.ch||300)/mh),.25,2);SB.v.s=s;SB.v.x=((SB.cw||340)-mw*s)/2+SZS*s;SB.v.y=((SB.ch||300)-mh*s)/2+SZS*s*.9;}
function sbZoom(f,px,py){const a=px==null?SB.cw/2:px,b=py==null?SB.ch/2:py,ns=clamp(SB.v.s*f,.25,3),k=ns/SB.v.s;SB.v.x=a-(a-SB.v.x)*k;SB.v.y=b-(b-SB.v.y)*k;SB.v.s=ns;sbDraw();}
function sbBind(c){
  const ptr=new Map();let moved=0,pin=null;
  c.addEventListener('pointerdown',e=>{if(c.setPointerCapture)c.setPointerCapture(e.pointerId);ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;if(ptr.size===2){const [a,b]=[...ptr.values()];pin=Math.hypot(a.x-b.x,a.y-b.y);}});
  c.addEventListener('pointermove',e=>{if(!ptr.has(e.pointerId))return;const o=ptr.get(e.pointerId),n={x:e.clientX,y:e.clientY};
    if(ptr.size===1){const dx=n.x-o.x,dy=n.y-o.y;moved+=Math.abs(dx)+Math.abs(dy);if(moved>8){SB.v.x+=dx;SB.v.y+=dy;sbDraw();}}
    else if(ptr.size===2){ptr.set(e.pointerId,n);const [a,b]=[...ptr.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pin){const r=c.getBoundingClientRect();sbZoom(d/pin,(a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top);}pin=d;moved=99;return;}
    ptr.set(e.pointerId,n);});
  c.addEventListener('pointerup',e=>{const was=ptr.size===1&&moved<=8&&ptr.has(e.pointerId);ptr.delete(e.pointerId);if(ptr.size<2)pin=null;
    if(was){const r=c.getBoundingClientRect();sbTap(e.clientX-r.left,e.clientY-r.top);}});
  c.addEventListener('pointercancel',e=>{ptr.delete(e.pointerId);pin=null;});
  c.addEventListener('wheel',e=>{e.preventDefault();const r=c.getBoundingClientRect();sbZoom(e.deltaY<0?1.15:.87,e.clientX-r.left,e.clientY-r.top);},{passive:false});
}
function sbTap(px,py){
  if(!SB||SB.over)return;
  const wx=(px-SB.v.x)/SB.v.s/SZS,wy=(py-SB.v.y)/SB.v.s/SZS,q=2/3*wx,r=-1/3*wx+Math.sqrt(3)/3*wy,h=cubeRound(q,-q-r,r);
  const x=SB.ships.filter(sbAlive).find(s_=>s_.q===h.q&&s_.r===h.r);
  if(x&&x.side==='e'){SB.ui.tgt=x.id;SB.ui.asg=new Set(SB.decl.filter(d=>d.a===sbPlayer().id&&d.t===x.id).map(d=>d.bay));}
  sbUI();sbDraw();
}
function sbDraw(){
  if(!SB||!SB.cv||!SB.cv.isConnected||!SB.cw)return;
  const cx=SB.cv.getContext('2d');if(!cx)return;const dpr=SB.dpr||1;
  cx.setTransform(dpr,0,0,dpr,0,0);cx.fillStyle='#0b131a';cx.fillRect(0,0,SB.cw,SB.ch);
  for(const [a,b,c] of SB.stars){cx.fillStyle=`rgba(200,220,235,${.15+c*.5})`;cx.fillRect(a*SB.cw,b*SB.ch,c>.8?2:1,c>.8?2:1);}
  cx.save();cx.translate(SB.v.x,SB.v.y);cx.scale(SB.v.s,SB.v.s);
  const hp=(x,y,s=SZS)=>{cx.beginPath();for(let i=0;i<6;i++){const a=Math.PI/3*i;cx[i?'lineTo':'moveTo'](x+s*Math.cos(a),y+s*Math.sin(a));}cx.closePath();};
  cx.strokeStyle='rgba(120,160,185,.16)';cx.lineWidth=1;
  for(let x=0;x<SBW;x++)for(let y=0;y<SBH;y++){const h=fromOff(x,y),[px,py]=toPx(h.q,h.r);hp(px*SZS,py*SZS);cx.stroke();}
  const tri=(X,Y,f,col,al,fill)=>{const a=(-90+60*f)*Math.PI/180;cx.globalAlpha=al;cx.beginPath();cx.moveTo(X+Math.cos(a)*SZS*.8,Y+Math.sin(a)*SZS*.8);cx.lineTo(X+Math.cos(a+2.5)*SZS*.6,Y+Math.sin(a+2.5)*SZS*.6);cx.lineTo(X+Math.cos(a-2.5)*SZS*.6,Y+Math.sin(a-2.5)*SZS*.6);cx.closePath();if(fill){cx.fillStyle=col;cx.fill();}cx.strokeStyle=col;cx.lineWidth=2;cx.stroke();cx.globalAlpha=1;};
  const me=sbPlayer();
  for(const x of SB.ships){
    if(x.si<=0||x.fled)continue;const [px,py]=toPx(x.q,x.r),X=px*SZS,Y=py*SZS,col=x.side==='p'?'#5d9be0':'#e0675c';
    const vend=toPx(x.q+x.vq,x.r+x.vr);cx.strokeStyle='#7ad0c8';cx.lineWidth=1.5;cx.setLineDash([4,3]);cx.beginPath();cx.moveTo(X,Y);cx.lineTo(vend[0]*SZS,vend[1]*SZS);cx.stroke();cx.setLineDash([]);
    if(x===me&&SB.phase==='move'&&x.plan){const e=sbPlanEnd(x),[ex,ey]=toPx(e.q,e.r);cx.strokeStyle='#d2b25f';cx.lineWidth=1.5;cx.beginPath();cx.moveTo(X,Y);cx.lineTo(ex*SZS,ey*SZS);cx.stroke();tri(ex*SZS,ey*SZS,x.plan.f,sbIn(e.q,e.r)?'#d2b25f':'#e0a24a',.6,false);}
    if(x.id===SB.ui.tgt){cx.strokeStyle='#e0a24a';cx.lineWidth=3;cx.beginPath();cx.arc(X,Y,SZS*.95,0,7);cx.stroke();}
    tri(X,Y,x.f,col,1,true);
    cx.fillStyle='#e4e8e2';cx.font='bold 10px sans-serif';cx.textAlign='center';cx.fillText(x.cls,X,Y+SZS*1.05);
    const sc=1-(x.siMax-x.si)/x.siMax*.0,a=Object.keys(x.ar).reduce((s_,k)=>s_+x.ar[k],0)/Object.keys(x.arMax).reduce((s_,k)=>s_+x.arMax[k],0);
    cx.fillStyle='rgba(0,0,0,.5)';cx.fillRect(X-14,Y-SZS*1.05,28,4);cx.fillStyle=a>.5?'#5fb383':a>.25?'#e0a24a':'#e0675c';cx.fillRect(X-14,Y-SZS*1.05,28*a,4);
    cx.fillStyle='#5d9be0';cx.fillRect(X-14,Y-SZS*1.05+5,28*(x.si/x.siMax),3);
  }
  cx.restore();
}
function sbBars(x){return Object.keys(x.ar).map(k=>`<div class="sub" style="display:flex;gap:6px;align-items:center"><span style="width:56px">${ARCN[k]}</span><div class="bar" style="flex:1;margin:3px 0"><i class="${x.ar[k]/x.arMax[k]>.66?'':x.ar[k]/x.arMax[k]>.33?'warn':'bad'}" style="width:${pct(x.ar[k]/x.arMax[k])}"></i></div><b>${x.ar[k]}/${x.arMax[k]}</b></div>`).join('');}
function sbUI(){
  if(!SB)return;const me=sbPlayer(),en=SB.ships.filter(x=>x.side==='e');
  const h1=$('#sh1'),h2=$('#sh2');if(h1)h1.textContent='Turno '+SB.turn+'/'+(SB.maxT||12);if(h2)h2.textContent=SB.over?'Combate terminado':SB.phase==='move'?'Movimiento':'Fuego';
  let h=`<div class="rowh"><div><b class="p">${esc(me.name)}</b><div class="sub">Estructura ${me.si}/${me.siMax} · habilidad de artillería ${me.skill}</div></div><span class="sub">Vel. ${sbSpeed(me.vq,me.vr)} hex/turno</span></div>${sbBars(me)}`;
  if(SB.phase==='move'&&!SB.over){
    const pl=me.plan,e=sbPlanEnd(me),inside=sbIn(e.q,e.r);
    h+=`<div class="sub" style="margin-top:6px">Puntos de empuje: <b>${pl.tp}</b>/${me.tp} · velocidad prevista ${sbSpeed(pl.vq,pl.vr)} hex/turno</div>
    <div class="sub ${inside?'':'warn'}">${inside?'Tu nave seguirá su inercia (línea dorada) hasta el hexágono marcado.':'⚠ Con este plan saldrás del mapa y escaparás del combate.'}</div>
    <div class="btns"><button class="btn" data-act="sbturn" data-d="-1" ${pl.tp<1?'disabled':''}>⟲ Girar</button><button class="btn" data-act="sbturn" data-d="1" ${pl.tp<1?'disabled':''}>Girar ⟳</button><button class="btn" data-act="sbacc" data-k="1" ${pl.tp<1?'disabled':''}>Acelerar</button><button class="btn" data-act="sbacc" data-k="-1" ${pl.tp<1?'disabled':''}>Frenar</button><button class="btn" data-act="sbreset">Reiniciar</button></div>
    <div class="sub">Girar, acelerar y frenar cuestan 1 punto de empuje. Acelerar suma 1 hex/turno hacia donde apunta la nave; frenar resta.</div>
    <div class="btns last"><button class="btn pri" data-act="sbgo">Confirmar movimiento ▶</button></div>`;
  }else if(SB.phase==='fire'&&!SB.over){
    h+=`<div class="pk" style="margin-top:6px">${en.map(x=>`<button class="btn sm ${x.id===SB.ui.tgt?'on':''}" data-act="sbpick" data-id="${x.id}" ${sbAlive(x)?'':'disabled'}>${esc(x.name.replace('Pirata ',''))} ${x.si>0&&!x.fled?x.si+'/'+x.siMax:x.fled?'huyó':'destruida'}</button>`).join('')}</div>`;
    const t=SB.ui.tgt&&sbShip(SB.ui.tgt);
    if(t&&sbAlive(t)){
      h+=`<div class="sub" style="margin-top:6px">Objetivo: <b class="e">${esc(t.name)}</b> a ${hdist(me,t)} hex. · ataque por ${ARCN[ARCMAP[arcOf(relAng(t,t.f,me))]]}</div>${sbBars(t)}`;
      me.bays.forEach((b,i)=>{const a=sbBay(me,b,t),on=SB.ui.asg.has(i),other=SB.decl.some(d=>d.a===me.id&&d.bay===i&&d.t!==t.id);
        h+=`<div class="wr ${a.ok?'':'dis'}"><input type="checkbox" data-act="sbtb" data-i="${i}" data-chg="1" ${on?'checked':''} ${a.ok?'':'disabled'}><div>${b.n}<span class="sub"> · FF ${b.ff} · ${b.r.join('/')}${other?' · asignada a otro objetivo':''}</span></div><b>${a.ok?pct(P2(a.need)):''}<span class="sub">${a.ok?'':a.why}</span></b></div>`;});
      h+=`<div class="btns"><button class="btn pri" data-act="sbdecl">Fijar fuego</button></div>`;
    }else h+='<div class="sub" style="margin-top:6px">Toca una nave enemiga o elige una de la lista.</div>';
    const asg=SB.decl.filter(d=>d.a===me.id).length;
    h+=`<div class="sub">Bahías con objetivo: ${asg}/${me.bays.filter(b=>b.ok).length}</div><div class="btns last"><button class="btn" data-act="sbauto">Fuego automático</button><button class="btn pri" data-act="sbfire">Resolver fuego ▶</button></div>`;
  }
  const s_=$('#ssheet');if(s_)s_.innerHTML=h;
}
function travelUI(r){
  if(r.pause){promptAmbush();return;}
  closeModal();SB=null;
  modal(`<h2>Diario de viaje</h2>${reportHTML(r.ev)}<div class="btns last"><button class="btn pri" data-act="rtrip">Continuar ▶</button></div>`,true);
  const v=$('#view');if(v&&v.className==='bt')hubView();
}
function promptAmbush(){
  const T=TRV,ds=DROPS[S.ds];
  hubView();
  modal(`<h2>¡Emboscada pirata!</h2><p>Naves piratas te salen al paso en ${esc(T.enc.where)}. Tu ${ds.n} tiene ${SPACE[S.ds].bays.length} bahías de armas y ${SPACE[S.ds].tp} puntos de empuje.</p>
  <div class="sub">Si <b>combates</b>, lo juegas en un mapa de hexágonos (inspirado en BattleSpace). Si <b>resuelves con dados</b>, se decide al instante. Si <b>te rindes</b>, pagas un rescate. Perder un combate cuesta un rescate y puede costarte un mech.</div>
  <div class="btns last"><button class="btn pri" data-act="sbplay">Combatir</button><button class="btn" data-act="sbdice">Resolver con dados</button><button class="btn dan" data-act="sbsurr">Rendirse</button></div>`,true);
}
Object.assign(ACT,{
  tgo(){const dest=TR.dest,P=planTrip(S.loc,dest,TR.via),ds=DROPS[S.ds];if(!P||TR.ids.size>ds.bays||P.cost>S.cb)return;closeModal();travelUI(travelStart(dest,[...TR.ids],TR.via));},
  sbplay(){closeModal();sbStart();},
  sbdice(){closeModal();autoPirates(TRV.enc.where);TRV.enc=null;travelUI(travelStep());},
  sbsurr(){closeModal();const c=Math.min(S.cb,(150+rnd(250))*1000);TRV.X.cost+=c;TRV.X.days+=2;TRV.ev.push({k:'txt',t:`Te rindes en ${esc(TRV.enc.where)} y pagas un rescate de ${fmt(c)} C. Retraso de 2 días.`});TRV.enc=null;travelUI(travelStep());},
  sbturn(d){sbTurn(+d.d);sbUI();sbDraw();},
  sbacc(d){sbAccel(+d.k);sbUI();sbDraw();},
  sbreset(){const me=sbPlayer();me.plan={f:me.f,vq:me.vq,vr:me.vr,tp:me.tp};sbUI();sbDraw();},
  sbgo(){sbApplyMove();sbUI();sbDraw();sbReport();},
  sbpick(d){SB.ui.tgt=+d.id;SB.ui.asg=new Set(SB.decl.filter(x=>x.a===sbPlayer().id&&x.t===+d.id).map(x=>x.bay));sbUI();sbDraw();},
  sbtb(d,el){const i=+d.i;if(el.checked)SB.ui.asg.add(i);else SB.ui.asg.delete(i);sbUI();},
  sbdecl(){const me=sbPlayer(),t=SB.ui.tgt;SB.decl=SB.decl.filter(d=>!(d.a===me.id&&(SB.ui.asg.has(d.bay)||d.t===t)));[...SB.ui.asg].forEach(i=>SB.decl.push({a:me.id,bay:i,t}));SB.ui.tgt=null;SB.ui.asg=new Set();sbUI();sbDraw();},
  sbauto(){sbAutoPlayer();sbUI();sbDraw();},
  sbfire(){sbFire();sbUI();sbDraw();sbReport();},
  sbcont(){closeModal();if(SB.over)return sbEnd(SB.over);sbNewTurn();sbUI();sbDraw();},
  sbzin(){sbZoom(1.3);},sbzout(){sbZoom(.77);},sbctr(){sbFit();sbDraw();},
  sbmenu(){modal(`<h3>Menú del combate</h3><div class="btns"><button class="btn dan" data-act="sbsurrnow">Rendirse (pagar rescate)</button><button class="btn" data-act="close">Seguir</button></div>`);},
  sbsurrnow(){closeModal();SB.over='surrender';sbEnd('surrender');}
});

