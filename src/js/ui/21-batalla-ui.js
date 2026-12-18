/* ================= interfaz: batalla ================= */
const SZ=34;let cv,cx,CS;
function buildBattle(){
  $('#top').style.display='none';$('#nav').style.display='none';const v=$('#view');v.className='bt';
  v.innerHTML=`<div class="battle"><div class="hud"><b id="h1"></b><span id="h2"></span><button class="btn sm" data-act="rlast">Tiradas</button><button class="btn sm" data-act="bord">Órdenes</button><button class="btn sm" data-act="bmenu">Menú</button></div><div class="bmain"><aside class="bside bl" id="bpl" aria-label="Ficha aliada"></aside><div class="cvw" id="cvw"><canvas id="cv"></canvas><div class="zoom"><button data-act="zin" aria-label="Acercar">+</button><button data-act="zout" aria-label="Alejar">−</button><button data-act="ctr" aria-label="Centrar">◎</button></div></div><aside class="bside br" id="bpr" aria-label="Ficha enemiga"></aside></div><div class="sheet" id="sheet"></div></div>`;
  cv=$('#cv');cx=cv.getContext('2d');bindCanvas(cv);
  window.onresize=resizeCv;
  if(window.ResizeObserver)new ResizeObserver(()=>resizeCv()).observe($('#cvw'));
  requestAnimationFrame(()=>{if(!B)return;resizeCv();fitView();updUI();draw();});
}
const bWide=()=>window.innerWidth>=1000&&window.innerHeight>=520;
function resizeCv(){if(!B||!cv)return;if(B.wide!==undefined&&B.wide!==bWide()&&typeof updUI==='function')updUI();const p=cv.parentElement,w=p.clientWidth,h=p.clientHeight,dpr=window.devicePixelRatio||1;cv.width=w*dpr;cv.height=h*dpr;cv.style.width=w+'px';cv.style.height=h+'px';B.dpr=dpr;B.cw=w;B.ch=h;draw();}
function fitView(){
  const mw=(1.5*(B.map.W-1)+2)*SZ,s=clamp((B.cw||360)/mw,.35,1.6);B.v.s=s;
  const ps=B.units.filter(u=>u.side==='p'),ax=ps.reduce((a,u)=>a+toPx(u.q,u.r)[0]*SZ,0)/ps.length,ay=ps.reduce((a,u)=>a+toPx(u.q,u.r)[1]*SZ,0)/ps.length;
  B.v.x=(B.cw||360)/2-ax*s;B.v.y=(B.ch||400)*.6-ay*s;
}
function centerOn(u){const [x,y]=toPx(u.q,u.r);B.v.x=B.cw/2-x*SZ*B.v.s;B.v.y=B.ch/2-y*SZ*B.v.s;}
function zoomAt(f,fx,fy){const ns=clamp(B.v.s*f,.3,2.4),k=ns/B.v.s;B.v.x=fx-(fx-B.v.x)*k;B.v.y=fy-(fy-B.v.y)*k;B.v.s=ns;draw();}
function bindCanvas(c){
  const ptr=new Map();let moved=0,pin=null,last=null;
  c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;last={x:e.clientX,y:e.clientY};if(ptr.size===2){const [a,b]=[...ptr.values()];pin=Math.hypot(a.x-b.x,a.y-b.y);}});
  c.addEventListener('pointermove',e=>{
    if(!ptr.has(e.pointerId))return;const o=ptr.get(e.pointerId);const nx={x:e.clientX,y:e.clientY};
    if(ptr.size===1){const dx=nx.x-o.x,dy=nx.y-o.y;moved+=Math.abs(dx)+Math.abs(dy);if(moved>8){B.v.x+=dx;B.v.y+=dy;draw();}}
    else if(ptr.size===2){ptr.set(e.pointerId,nx);const [a,b]=[...ptr.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pin){const r=c.getBoundingClientRect();zoomAt(d/pin,(a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top);}pin=d;moved=99;return;}
    ptr.set(e.pointerId,nx);
  });
  const up=e=>{const was=ptr.size===1&&moved<=8&&ptr.has(e.pointerId);ptr.delete(e.pointerId);if(ptr.size<2)pin=null;
    if(was){const r=c.getBoundingClientRect();tap(e.clientX-r.left,e.clientY-r.top);}};
  c.addEventListener('pointerup',up);c.addEventListener('pointercancel',e=>{ptr.delete(e.pointerId);pin=null;});
  c.addEventListener('wheel',e=>{e.preventDefault();const r=c.getBoundingClientRect();zoomAt(e.deltaY<0?1.12:.89,e.clientX-r.left,e.clientY-r.top);},{passive:false});
}
function pxToHex(px,py){const wx=(px-B.v.x)/B.v.s/SZ,wy=(py-B.v.y)/B.v.s/SZ,q=2/3*wx,r=-1/3*wx+Math.sqrt(3)/3*wy;return cubeRound(q,-q-r,r);}
/* ===== silueta cenital del mech (rota con la orientación; el torso gira aparte) ===== */
function mshade(c,k){let r,g,b;c=(c||'').trim();if(c[0]==='#'){let h=c.slice(1);if(h.length===3)h=h.split('').map(x=>x+x).join('');const n=parseInt(h,16);r=n>>16&255;g=n>>8&255;b=n&255;}else{const m=c.match(/\d+/g);if(m&&m.length>=3){r=+m[0];g=+m[1];b=+m[2];}else{r=g=b=130;}}
  const t=k<0?0:255,f=Math.abs(k);return `rgb(${Math.round(r+(t-r)*f)},${Math.round(g+(t-g)*f)},${Math.round(b+(t-b)*f)})`;}
function mhash(str){let h=7;for(let i=0;i<str.length;i++)h=(h*31+str.charCodeAt(i))>>>0;return h;}
function wcat(k){const w=WPN[k]||{};return w.cl?'m':w.am?'b':'e';}
function mechSprite(cx,u,base){
  const d=u.d,t=d.t,h=mhash(d.n),clan=!!d.clan,sc=SZ*(.58+Math.min(t,100)/100*.36),
    tw=.42+(t/100)*.12+((h&3)*.025),legW=.17+t/700,armW=.12+t/900,headW=.15+((h>>2&3)*.02);
  const dark=mshade(base,-.45),mid=mshade(base,-.18),lite=mshade(base,.28),line='#070b12',dead=l=>u.is&&u.is[l]<=0;
  const ang=(-90+60*u.f)*Math.PI/180+Math.PI/2,tang=(-90+60*torso(u))*Math.PI/180+Math.PI/2;
  const poly=(pts,fill,stroke)=>{cx.beginPath();pts.forEach(([x,y],i)=>cx[i?'lineTo':'moveTo'](x*sc,y*sc));cx.closePath();if(fill){cx.fillStyle=fill;cx.fill();}if(stroke!==false){cx.strokeStyle=line;cx.lineWidth=1.3;cx.stroke();}};
  const rect=(x,y,w,hh,fill,stroke)=>poly([[x,y],[x+w,y],[x+w,y+hh],[x,y+hh]],fill,stroke);
  cx.save();
  // sombra
  cx.save();cx.translate(SZ*.09,SZ*.12);cx.rotate(ang);cx.fillStyle='rgba(0,0,0,.3)';cx.beginPath();cx.ellipse(0,0,sc*(tw+.3),sc*.85,0,0,7);cx.fill();cx.restore();
  if(u.prone)cx.scale(1,.62);
  // piernas
  cx.save();cx.rotate(ang);
  for(const [sg,l] of [[-1,'LL'],[1,'RL']]){const x=sg*(.3+tw*.12),gone=dead(l),len=gone?.18:.5;
    if(gone){rect(x-legW/2,-.02,legW,len,'rgba(60,60,60,.7)');continue;}
    poly([[x-legW/2,-.08],[x+legW/2,-.08],[x+legW*.55,len*.55],[x-legW*.55,len*.55]],mid);
    poly([[x-legW*.55,len*.5],[x+legW*.55,len*.5],[x+legW*.5,len+.05],[x-legW*.5,len+.05]],dark);
    const fw=legW*(clan?1.15:1.35);poly([[x-fw,len+.02],[x+fw,len+.02],[x+fw*.85,len+.3],[x-fw*.85,len+.3]],dark);}
  rect(-.2,-.1,.4,.22,dark);
  cx.restore();
  // torso y brazos
  cx.save();cx.rotate(tang);
  if(d.j>0){for(const sg of [-1,1]){rect(sg*tw*.55-.05,.4,.1,.16,'#222');if(u.moved==='jump'){cx.fillStyle='#ffb347';cx.beginPath();cx.moveTo((sg*tw*.55-.04)*sc,.56*sc);cx.lineTo((sg*tw*.55+.04)*sc,.56*sc);cx.lineTo((sg*tw*.55)*sc,.86*sc);cx.fill();}}}
  const arms=[[-1,'LA'],[1,'RA']];
  for(const [sg,l] of arms){const ax=sg*(tw+armW*.55);
    if(dead(l)){rect(ax-armW/2,-.38,armW,.14,'rgba(60,60,60,.7)');continue;}
    const ws=(d.wp||[]).filter(w=>w[1]===l).slice(0,3);
    // armas del brazo: cañones al frente
    ws.forEach(([k],i)=>{const c=wcat(k),W=WPN[k]||{},ox=ax+(ws.length>1?(i-(ws.length-1)/2)*armW*.7:0);
      if(c==='b'){const L=.32+(W.dmg||2)*.018,bw=.06+(W.dmg||2)*.004;rect(ox-bw/2,-.38-L,bw,L+.05,'#2b303a');rect(ox-bw*.8,-.38-L,bw*1.6,.07,'#14181f');}
      else if(c==='e'){const L=.24+(W.dmg||5)*.012;rect(ox-.028,-.38-L,.056,L+.05,'#3a4352');cx.fillStyle=(W.dmg||5)>=8?'#ff4a4a':clan?'#6df0ff':'#ff7a7a';cx.beginPath();cx.arc(ox*sc,(-.38-L)*sc,sc*.045,0,7);cx.fill();}
      else{rect(ox-.07,-.46,.14,.2,'#3a4352');cx.fillStyle='#111';for(let j=0;j<4;j++){cx.beginPath();cx.arc((ox-.035+(j%2)*.07)*sc,(-.42+(j>>1)*.09)*sc,sc*.022,0,7);cx.fill();}}});
    rect(ax-armW/2,-.34,armW,.62,mid);rect(ax-armW*.55,.2,armW*1.1,.16,dark);
    cx.fillStyle=lite;cx.beginPath();cx.arc(ax*sc,-.32*sc,sc*(armW*.78),0,7);cx.fill();cx.strokeStyle=line;cx.lineWidth=1.2;cx.stroke();}
  // cuerpo
  const bw=tw,pts=clan?[[-bw*.55,-.56],[bw*.55,-.56],[bw,-.28],[bw*.92,.38],[bw*.5,.52],[-bw*.5,.52],[-bw*.92,.38],[-bw,-.28]]:[[-bw*.7,-.52],[bw*.7,-.52],[bw,-.3],[bw,.34],[bw*.62,.5],[-bw*.62,.5],[-bw,.34],[-bw,-.3]];
  poly(pts,base);
  poly([[-bw*.45,-.5],[bw*.45,-.5],[bw*.55,.4],[-bw*.55,.4]],lite,false);cx.globalAlpha*=.0;cx.globalAlpha=1;
  cx.strokeStyle=line;cx.lineWidth=.9;cx.beginPath();cx.moveTo(-bw*.9*sc,-.05*sc);cx.lineTo(bw*.9*sc,-.05*sc);cx.moveTo(0,-.05*sc);cx.lineTo(0,.45*sc);cx.stroke();
  // armas de torso
  for(const [k,l] of (d.wp||[])){if(l!=='LT'&&l!=='RT'&&l!=='CT'&&l!=='H')continue;const c=wcat(k),sg=l==='LT'?-1:l==='RT'?1:0,x=sg*bw*.62;
    if(c==='m'){rect(x-.11,-.34,.22,.24,'#3a4352');cx.fillStyle='#0c0f14';for(let j=0;j<6;j++){cx.beginPath();cx.arc((x-.055+(j%3)*.055)*sc,(-.29+(j/3|0)*.1)*sc,sc*.02,0,7);cx.fill();}}
    else if(c==='b'){const W=WPN[k]||{},L=.2+(W.dmg||2)*.012;rect(x-.045,-.34-L,.09,L+.1,'#2b303a');rect(x-.065,-.34-L,.13,.05,'#14181f');}
    else{cx.fillStyle=clan?'#6df0ff':'#ff7a7a';cx.beginPath();cx.arc(x*sc,(l==='H'?-.5:-.18)*sc,sc*.04,0,7);cx.fill();}}
  // cabina
  if(!dead('H')){const hy=-.5;poly(clan?[[-headW,hy-.04],[headW,hy-.04],[headW*.7,hy+.2],[-headW*.7,hy+.2]]:[[-headW,hy],[headW,hy],[headW*.85,hy+.22],[-headW*.85,hy+.22]],mid);
    rect(-headW*.6,hy+.03,headW*1.2,.09,u.pilot&&u.pilot.w>=3?'#ff6a5a':'#9fe3ff',false);}
  cx.restore();
  cx.restore();
}
function draw(){
  if(!B||!cx||!B.cw)return;
  const dpr=B.dpr||1,cs=getComputedStyle(document.documentElement),C=n=>cs.getPropertyValue(n).trim();
  cx.setTransform(dpr,0,0,dpr,0,0);cx.fillStyle=C('--bg');cx.fillRect(0,0,B.cw,B.ch);
  cx.save();cx.translate(B.v.x,B.v.y);cx.scale(B.v.s,B.v.s);
  const hexPath=(x,y,s=SZ)=>{cx.beginPath();for(let i=0;i<6;i++){const a=Math.PI/3*i;cx[i?'lineTo':'moveTo'](x+s*Math.cos(a),y+s*Math.sin(a));}cx.closePath();};
  const col={c:C('--tclear'),lw:C('--tlw'),hw:C('--thw'),ro:C('--trough'),wa:C('--twater'),hl:'#7a8a62',mt:'#6a6560',la:'#a8400c',ic:'#a8d4e8',sw:'#3c5a3e',dp:'#b0a070',rd:'#5b616b',ru:'#7a7468',bl:'#6a717b',bm:'#6a717b',bh:'#6a717b',bx:'#6a717b'};
  for(let x=0;x<B.map.W;x++)for(let y=0;y<B.map.H;y++){
    const {q,r}=fromOff(x,y),[px,py]=toPx(q,r),X=px*SZ,Y=py*SZ,t=B.map.t[hk(q,r)]||'c';
    if(t==='vd')continue;
    const tex=GFX.terrain(cx,t,X,Y,x,y,SZ,B.map.biome);
    if(!tex){hexPath(X,Y);cx.fillStyle=col[t];cx.fill();cx.strokeStyle=C('--hex');cx.lineWidth=1;cx.stroke();}
    cx.fillStyle=C('--hex');cx.globalAlpha=.9;
    {const lvv=B.map.lv&&B.map.lv[hk(q,r)];if(lvv&&!LV[t]){cx.fillStyle='rgba(255,255,255,.8)';cx.font='bold 9px sans-serif';cx.textAlign='center';cx.fillText((lvv>0?'▲':'▼')+Math.abs(lvv),X,Y+SZ*.72);}}
    if(tex&&(t==='c'||t==='lw'||t==='hw'||t==='ro'||t==='wa'||LV[t]||t==='la'||t==='ic'||t==='sw'||t==='dp')){if(LV[t]){cx.fillStyle='rgba(255,255,255,.8)';cx.font='bold 9px sans-serif';cx.textAlign='center';cx.fillText('▲'+LV[t],X,Y+SZ*.72);}}
    else if(t==='lw'||t==='hw'){const n=t==='lw'?2:4;for(let i=0;i<n;i++){cx.beginPath();cx.arc(X+(i%2?9:-9)*(n>2?1:.5),Y+(i<2?-6:8),t==='hw'?8:6,0,7);cx.fillStyle=t==='hw'?C('--ok'):C('--hex');cx.globalAlpha=.55;cx.fill();}}
    else if(t==='ro'){cx.fillStyle=C('--ink2');cx.globalAlpha=.5;for(const [dx,dy] of [[-10,6],[6,8],[0,-8]]){cx.beginPath();cx.moveTo(X+dx,Y+dy-6);cx.lineTo(X+dx-6,Y+dy+4);cx.lineTo(X+dx+6,Y+dy+4);cx.fill();}}
    else if(t==='wa'){cx.strokeStyle=C('--friend');cx.globalAlpha=.6;cx.lineWidth=1.5;for(const dy of [-6,6]){cx.beginPath();cx.moveTo(X-12,Y+dy);cx.quadraticCurveTo(X-6,Y+dy-5,X,Y+dy);cx.quadraticCurveTo(X+6,Y+dy+5,X+12,Y+dy);cx.stroke();}}
    else if(BLD[t])drawBld(cx,X,Y,t,(B.map.bd||{})[hk(q,r)],SZ);else if(t==='rd')drawRoad(cx,X,Y,x,y,SZ);else if(t==='ru')drawRubble(cx,X,Y,x,y,SZ);
    cx.globalAlpha=1;
  }
  const ui=B.ui;
  if(ui.reach){const mu=ui.sel&&U(ui.sel);for(const [k,s] of ui.reach){const [X,Y]=[toPx(s.q,s.r)[0]*SZ,toPx(s.q,s.r)[1]*SZ],col=ui.mode==='jump'||!mu?C('--friend'):MVCOL[mvClass(mu,s)];hexPath(X,Y,SZ-2);cx.fillStyle=col;cx.globalAlpha=.32;cx.fill();cx.globalAlpha=1;
    if(ui.mode!=='jump'){const a=(-90+60*s.f)*Math.PI/180;cx.beginPath();cx.moveTo(X+Math.cos(a)*SZ*.5,Y+Math.sin(a)*SZ*.5);cx.lineTo(X+Math.cos(a+2.5)*SZ*.35,Y+Math.sin(a+2.5)*SZ*.35);cx.lineTo(X+Math.cos(a-2.5)*SZ*.35,Y+Math.sin(a-2.5)*SZ*.35);cx.closePath();cx.fillStyle=col;cx.globalAlpha=.9;cx.fill();cx.globalAlpha=1;}}}
  // líneas de fuego declaradas
  const lines=B.phase==='fire'?B.decl:B.phase==='phys'?B.pdecl:[];
  for(const d of lines){const a=U(d.a),t=U(d.t),[x1,y1]=toPx(a.q,a.r),[x2,y2]=toPx(t.q,t.r);cx.beginPath();cx.moveTo(x1*SZ,y1*SZ);cx.lineTo(x2*SZ,y2*SZ);cx.strokeStyle=C('--warn');cx.lineWidth=3;cx.setLineDash([8,5]);cx.stroke();cx.setLineDash([]);}
  const su=ui.sel&&U(ui.sel);
  if(su&&isAlive(su)){const [sx,sy]=toPx(su.q,su.r),a0=(-90+60*torso(su)-60)*Math.PI/180;cx.beginPath();cx.moveTo(sx*SZ,sy*SZ);cx.arc(sx*SZ,sy*SZ,SZ*30,a0,a0+Math.PI*2/3);cx.closePath();cx.fillStyle=C('--brass');cx.globalAlpha=.12;cx.fill();cx.globalAlpha=1;}
  if(B.mission.wps&&typeof drawWps==='function')drawWps();
  // fuego y humo
  if(typeof fireOnB==='function'&&fireOnB()){const sm=smokeSet();for(const k of sm){const [q,r]=k.split(',').map(Number),[px,py]=toPx(q,r);hexPath(px*SZ,py*SZ,SZ-2);cx.fillStyle='#555';cx.globalAlpha=.28;cx.fill();cx.globalAlpha=1;}
    for(const k in B.fx){const [q,r]=k.split(',').map(Number),[px,py]=toPx(q,r);hexPath(px*SZ,py*SZ,SZ-4);cx.fillStyle='#ff6a1a';cx.globalAlpha=.55;cx.fill();cx.globalAlpha=1;cx.font='bold 14px sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.fillText('🔥',px*SZ,py*SZ);}}
  // aguas profundas y minas descubiertas
  if(B.map.wd)for(const k in B.map.wd){const [q,r]=k.split(',').map(Number),[px,py]=toPx(q,r);hexPath(px*SZ,py*SZ,SZ-2);cx.fillStyle='#0b2a44';cx.globalAlpha=.38;cx.fill();cx.globalAlpha=1;}
  if(B.map.mines)for(const k in B.map.mines){if(!B.map.mines[k].known)continue;const [q,r]=k.split(',').map(Number),[px,py]=toPx(q,r);cx.save();cx.translate(px*SZ,py*SZ);cx.strokeStyle='#e0402a';cx.lineWidth=3;cx.beginPath();cx.moveTo(-8,-8);cx.lineTo(8,8);cx.moveTo(8,-8);cx.lineTo(-8,8);cx.stroke();cx.restore();}
  // unidades
  for(const u of B.units){
    const [px,py]=toPx(u.q,u.r),X=px*SZ,Y=py*SZ;
    if(u.dead){cx.fillStyle=C('--ink2');cx.globalAlpha=.6;cx.font='bold 22px sans-serif';cx.textAlign='center';cx.fillText('✕',X,Y+8);cx.globalAlpha=1;continue;}
    if(u.retired||u.on)continue;
    if(typeof vis==='function'&&!vis(u)){if(u.lk&&!u.hid){const [lx,ly]=toPx(u.lk.q,u.lk.r);cx.save();cx.globalAlpha=.35;cx.fillStyle=C('--enemy');cx.font='bold 20px sans-serif';cx.textAlign='center';cx.fillText('?',lx*SZ,ly*SZ+7);cx.restore();}continue;}
    cx.save();cx.translate(X,Y);
    const color=u.side==='p'?(u.ai?'#5fb3a0':C('--friend')):C('--enemy'),isSel=u.id===ui.sel;
    cx.globalAlpha=(u.shut||u.unc)?.6:1;
    // disco de suelo del bando
    cx.beginPath();cx.arc(0,0,SZ*.8,0,7);cx.fillStyle=color;cx.globalAlpha=((u.shut||u.unc)?.6:1)*.22;cx.fill();cx.globalAlpha=(u.shut||u.unc)?.6:1;
    cx.lineWidth=isSel?3.5:1.6;cx.strokeStyle=isSel?C('--brass'):color;if(u.prone)cx.setLineDash([4,3]);cx.stroke();cx.setLineDash([]);
    if(isSel){cx.save();cx.shadowColor=C('--brass');cx.shadowBlur=12;cx.beginPath();cx.arc(0,0,SZ*.8,0,7);cx.stroke();cx.restore();}
    if(u.kind==='veh'){let ta=(-90+60*u.f)*Math.PI/180+Math.PI/2;const dc=B.decl.find(d=>d.a===u.id);if(dc){const tg=U(dc.t);if(tg)ta=angTo(u,tg)*Math.PI/180+Math.PI/2;}vehSprite(cx,u,color,ta);}else if(u.kind==='inf')infSprite(cx,u,color);else mechSprite(cx,u,color);
    if(u.id===ui.tgt){cx.beginPath();cx.arc(0,0,SZ*.86,0,7);cx.strokeStyle=C('--warn');cx.lineWidth=3;cx.stroke();cx.beginPath();for(let i=0;i<4;i++){const g=i*Math.PI/2+Math.PI/4;cx.moveTo(Math.cos(g)*SZ*.7,Math.sin(g)*SZ*.7);cx.lineTo(Math.cos(g)*SZ*.98,Math.sin(g)*SZ*.98);}cx.stroke();}
    if(u.tw){const tt=(-90+60*torso(u))*Math.PI/180;cx.beginPath();cx.moveTo(Math.cos(tt)*SZ*.82,Math.sin(tt)*SZ*.82);cx.lineTo(Math.cos(tt)*SZ*1.08,Math.sin(tt)*SZ*1.08);cx.strokeStyle=C('--brass');cx.lineWidth=4;cx.stroke();}
    const a=(-90+60*u.f)*Math.PI/180;if(u.kind!=='inf'){cx.beginPath();cx.moveTo(Math.cos(a)*SZ*1.0,Math.sin(a)*SZ*1.0);cx.lineTo(Math.cos(a+.3)*SZ*.82,Math.sin(a+.3)*SZ*.82);cx.lineTo(Math.cos(a-.3)*SZ*.82,Math.sin(a-.3)*SZ*.82);cx.closePath();cx.fillStyle='#fff';cx.strokeStyle='rgba(0,0,0,.5)';cx.lineWidth=1;cx.fill();cx.stroke();}
    cx.globalAlpha=1;
    const nm=u.d.n.length>8?u.d.n.slice(0,8):u.d.n;cx.font='700 9px sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.lineJoin='round';cx.strokeStyle='rgba(0,0,0,.7)';cx.lineWidth=3;cx.strokeText(nm,0,SZ*.6);cx.fillStyle='#fff';cx.fillText(nm,0,SZ*.6);
    if(u.side==='p'&&u.ai){const og={agg:'A',def:'D',sup:'S',ret:'R'}[u.ord||'agg'];cx.beginPath();cx.arc(-SZ*.62,-SZ*.5,6,0,7);cx.fillStyle='#1e6b5c';cx.fill();cx.strokeStyle='#000';cx.lineWidth=1;cx.stroke();cx.fillStyle='#fff';cx.font='bold 9px sans-serif';cx.fillText(og,-SZ*.62,-SZ*.5+.5);}
    const hp=hpOf(u);cx.fillStyle='rgba(0,0,0,.55)';cx.fillRect(-14,SZ*.7,28,4);cx.fillStyle=hp>.66?C('--ok'):hp>.33?C('--warn'):C('--bad');cx.fillRect(-14,SZ*.7,28*hp,4);
    if(u.heat>=8){cx.beginPath();cx.arc(SZ*.62,-SZ*.5,5,0,7);cx.fillStyle=C('--warn');cx.fill();cx.strokeStyle='#000';cx.lineWidth=1;cx.stroke();}
    if(u.done&&B.phase==='move'&&u.side==='p'){cx.fillStyle='#fff';cx.font='bold 13px sans-serif';cx.strokeStyle='rgba(0,0,0,.7)';cx.lineWidth=3;cx.strokeText('✓',-SZ*.62,-SZ*.5);cx.fillText('✓',-SZ*.62,-SZ*.5);}
    cx.restore();
  }
  if(typeof ui.tgt==='string'){const bp=U(ui.tgt);if(bp&&!bp.dead){const [bx,by]=toPx(bp.q,bp.r);cx.beginPath();cx.arc(bx*SZ,by*SZ,SZ*.9,0,7);cx.strokeStyle=C('--warn');cx.lineWidth=3;cx.setLineDash([6,4]);cx.stroke();cx.setLineDash([]);}}
  cx.restore();
}
function tap(px,py){
  if(!B||B.phase==='over')return;
  tapHex(pxToHex(px,py));
}
function tapHex(h){
  if(!B||B.phase==='over')return;
  if(!inMap(B.map,h.q,h.r))return;
  let u=unitAt(h.q,h.r);if(u&&typeof vis==='function'&&!vis(u))u=undefined;const ui=B.ui;
  if(B.phase==='move'){
    if(ui.reach&&ui.sel&&ui.reach.has(hk(h.q,h.r))&&!u){const me=U(ui.sel),st=ui.reach.get(hk(h.q,h.r));
      if(ui.mode==='jump'){applyMove(me,'jump',st);ui.reach=null;ui.mode=null;blog(`${ln(me)} salta.`);}
      else{moveStep(me,st);if(me.done)ui.reach=null;else mvRefresh();}}
    else if(u&&u.side==='p'&&!u.ai&&canAct(u)||(u&&u.side==='p'&&!u.ai&&u.prone)){ui.sel=u.id;ui.reach=null;ui.mode=null;ui.info=null;mvRefresh();}
    else if(u){ui.info=u.id;}
  }else if(B.phase==='fire'||B.phase==='phys'){
    if(u&&u.side==='p'&&!u.ai){ui.sel=u.id;ui.tgt=null;ui.ws=new Set();ui.info=null;}
    else if(u&&ui.sel&&ui.tgt===u.id&&B.phase==='fire'&&BLD[B.map.t[hk(u.q,u.r)]]&&B.map.bd&&B.map.bd[hk(u.q,u.r)]){ACT.tgtbld();}   // segundo toque sobre una unidad dentro de un edificio: el objetivo pasa a ser el edificio
    else if(u&&ui.sel){ui.tgt=u.id;ui.info=u.id;ui.aim='';const a=U(ui.sel);
      const ex=B.decl.find(d=>d.a===a.id&&d.t===u.id);
      ui.ws=new Set(ex?ex.ws:planFire(a,u,12).sel.filter(i=>!B.decl.some(d=>d.a===a.id&&d.t!==u.id&&d.ws.includes(i))));}
    else if(u)ui.info=u.id;
    else if(!u&&ui.sel&&B.phase==='fire'&&BLD[B.map.t[hk(h.q,h.r)]]){const px=bproxy('b:'+hk(h.q,h.r)),a=U(ui.sel);ui.tgt=px.id;ui.info=null;const ex=B.decl.find(d=>d.a===a.id&&d.t===px.id);ui.ws=new Set(ex?ex.ws:planFire(a,px,12).sel.filter(i=>!B.decl.some(d=>d.a===a.id&&d.t!==px.id&&d.ws.includes(i))));}
  }
  updUI();draw();
}
function heatBar(h){return `<div class="heat">${Array.from({length:30},(_,i)=>`<i class="${i<h?(i>=13?'hot':'on'):''}"></i>`).join('')}</div>`;}
function unitInfo(u,full,noW,part){
  const mv=`${walkMP(u)}/${runMP(u)}${jumpMP(u)?'/'+jumpMP(u):''}`;
  const head=`<div class="rowh"><div class="who">${avW(u.pilot,38)}<div><b class="${u.side}">${esc(uname(u))}</b> <span class="sub">${u.kind==='inf'?esc(u.d.v):u.d.t+' t'} · ${esc(u.pilot.name)} (${u.pilot.g}/${u.pilot.p})</span></div></div><span class="sub">MP ${mv}</span></div>`;
  if(u.kind)return part==='head'?head:part==='body'?kindSheet(u,noW):head+kindSheet(u,noW);
  if(part==='head')return head+`<div class="sub">Calor ${u.heat}${u.prone?' · caído':''}${u.shut?' · apagado':''} · estado ${pct(hpOf(u))}</div>`;
  if(!full)return head+`<div class="sub">Calor ${u.heat}${u.prone?' · caído':''}${u.shut?' · apagado':''} · estado ${pct(hpOf(u))}</div>`;
  const mine=u.side==='p',open=!mine||B.ui.fch!==false;
  if(part==='body')return (mine?`<div class="btns" style="margin:4px 0 0"><button class="btn sm" data-act="fch">Ficha ${open?'▾':'▸'}</button></div>`:'')+(open?recordSheet(u,true,noW):'');
  return head+(mine?`<div class="btns" style="margin:4px 0 0"><button class="btn sm" data-act="fch">Ficha ${open?'▾':'▸'}</button></div>`:'')+(open?recordSheet(u,true,noW):`<div class="sub">Calor ${u.heat} · estado ${pct(hpOf(u))}</div>`);
}
function updUI(){
  if(!B)return;const ui=B.ui,sel=ui.sel?U(ui.sel):null;
  const PH={move:'Movimiento',fire:'Fuego',phys:'Cuerpo a cuerpo',over:'Fin'};
  $('#h1').textContent=`Turno ${B.turn}`+(B.init&&B.phase!=='over'?` · Ini ${B.init.p}–${B.init.e}`:'');$('#h2').textContent=B.phase==='over'?'Misión terminada':`${PH[B.phase]} · ${B.mission.n}${B.mission.obj==='survive'||B.mission.obj==='dem'?` (${B.turn}/${B.mission.turns})`:''}`;
  let h='';const W=bWide();B.wide=W;let L='',R='';const A=x=>{if(W)L+=x;else h+=x;};
  const ps=B.units.filter(u=>u.side==='p'&&!u.ai);
  if(B.phase==='over'){h=`<b>${{win:'Victoria',lose:'Derrota',retreat:'Retirada',timeout:'Tiempo agotado'}[B.over]}</b>`;}
  else{
    h+=`<div class="pk">${ps.map(u=>`<button class="btn sm ${u.id===ui.sel?'on':''}" data-act="pick" data-id="${u.id}" ${!isAlive(u)?'disabled':''}>${esc(u.d.n)}${u.done&&B.phase==='move'?' ✓':''}${B.decl.some(d=>d.a===u.id)||B.pdecl.some(d=>d.a===u.id)?' ◎':''}</button>`).join('')}<button class="btn sm ${B.fog?'on':''}" data-act="fogtog" title="${TX('Niebla de guerra','Fog of war','Kriegsnebel')}">☁</button><button class="btn sm ${B.fire?'on':''}" data-act="firetog" title="${TX('Fuego y humo','Fire and smoke','Feuer und Rauch')}">🔥</button></div>`;
    const info=ui.info&&U(ui.info);
    if(sel&&isAlive(sel)&&canAct(sel)&&!sel.kind)h+=torsoRow(sel);
    if(B.phase==='move'){
      if(sel&&isAlive(sel)){
        A(unitInfo(sel,true,false,'head'));
        if(sel.prone&&!sel.done)h+=`<div class="btns"><button class="btn pri" data-act="stand">Levantarse</button></div>`;
        else if(!sel.done){
          const mb=mvBudget(sel),wl=Math.max(0,walkMP(sel)-(sel.mv?sel.mpUsed:0)),moved=sel.mv&&sel.hexes>0;
          if(canHullDown(sel)||sel.hd)h+=`<div class="btns"><button class="btn ${sel.hd?'on':''}" data-act="hd">${sel.hd?'Agachado (cobertura total de piernas)':'Agacharse en posición'}</button></div>`;
          if(hasMasc(sel))h+=`<div class="btns"><button class="btn ${sel.mascOn?'on':''}" data-act="masc" ${sel.mv?'disabled':''}>MASC ${sel.mascOn?'activado':'desactivado'} (umbral ${mascNeed(sel)})</button></div>`;
          h+=`<div class="btns"><button class="btn" data-act="rot" data-d="-1" ${mb>0&&ui.mode!=='jump'?'':'disabled'}>⟲ Girar</button><button class="btn" data-act="rot" data-d="1" ${mb>0&&ui.mode!=='jump'?'':'disabled'}>Girar ⟳</button>${jumpMP(sel)?`<button class="btn ${ui.mode==='jump'?'on':''}" data-act="mode" data-m="jump" ${moved?'disabled':''}>Saltar</button>`:''}<button class="btn pri" data-act="still">✓ Listo</button>${isEdge(B.map,sel.q,sel.r)?`<button class="btn dan" data-act="retire">Retirarse</button>`:''}</div><div class="sub">${ui.mode==='jump'?'Toca una casilla para saltar.':`PM: <b>${mb}</b> (<b style="color:#4ade80">verde</b> andar ${wl} · <b style="color:#4aa8ff">azul</b> correr). Toca una casilla para moverte; puedes seguir moviendo y girando mientras queden PM. Girar cuesta 1 PM por cada 60°. Al acabar se decide si has andado o corrido.`}</div>`;
        }else h+=`<div class="btns"><button class="btn" data-act="rot" data-d="-1" ${sel.mpLeft>0?'':'disabled'}>⟲ Girar</button><button class="btn" data-act="rot" data-d="1" ${sel.mpLeft>0?'':'disabled'}>Girar ⟳</button>${isEdge(B.map,sel.q,sel.r)?`<button class="btn dan" data-act="retire">Retirarse</button>`:''}</div><div class="sub">Ya ha movido. Girar cuesta 1 PM.</div>`;
      }else h+=`<div class="sub">Selecciona uno de tus mechs en el mapa o en la lista.</div>`;
      h+=`<div class="btns last"><button class="btn pri" data-act="endmove">Terminar movimiento ▶</button></div>`;
      if(sel&&isAlive(sel))A(unitInfo(sel,true,false,'body'));
    }else if(B.phase==='fire'){
      if(sel&&isAlive(sel)){
        A(unitInfo(sel,true,true,'head'));
        const t=ui.tgt&&U(ui.tgt);
        if(t&&isAlive(t)){
          const los=losInfo(sel,t);let heat=sel.heat+sel.turnHeat-dissip(sel),tot=0;
          const dl=B.decl.filter(d=>d.a===sel.id),usedBy={};
          dl.filter(d=>d.t!==t.id).forEach(d=>d.ws.forEach(i=>{usedBy[i]=d.t;const kk=sel.d.wp[i][0];heat+=WPN[kk].heat*(WPN[kk].ultra?2:1);}));
          if(dl.length)h+=`<div class="sub">${TX('Objetivos fijados','Targets set','Gesetzte Ziele')}: ${dl.map((d,ix)=>{const tt=U(d.t);return `<b class="e">${esc(tt?uname(tt):'?')}</b> (${ix===0?TX('principal','primary','primär'):TX('secundario','secondary','sekundär')}, ${d.ws.length} ${TX('arma(s)','weapon(s)','Waffe(n)')}) <button class="btn sm" data-act="undecl1" data-id="${d.t}">✕</button>`;}).join(' · ')}</div>`;
          if(dl.length&&dl[0].t!==t.id)h+=`<div class="sub warn">${TX('Objetivo secundario: +1 a impactar si está al frente, +2 si no. Cada arma solo dispara a un objetivo.','Secondary target: +1 to hit if in front, +2 otherwise. Each weapon fires at one target only.','Sekundärziel: +1 auf Treffer im Frontbereich, sonst +2. Jede Waffe schießt nur auf ein Ziel.')}</div>`;
          h+=`<div class="sub">Objetivo: <b class="e">${esc(uname(t))}</b> a ${hdist(sel,t)} hex. · ${sideOf(sel,t)==='front'?'frente':sideOf(sel,t)==='rear'?'espalda':'flanco'}</div>`;
          {const k=hk(t.q,t.r),onB=BLD[B.map.t[k]]&&B.map.bd&&B.map.bd[k];
            if(onB&&t.kind!=='bld')h+=`<div class="btns"><button class="btn sm" data-act="tgtbld">🏢 ${TX('Disparar al edificio','Fire at the building','Auf das Gebäude schießen')}</button></div>`;
            else if(onB&&t.kind==='bld'&&B.units.some(x=>isAlive(x)&&!x.on&&x.side!==sel.side&&x.q===t.q&&x.r===t.r))h+=`<div class="btns"><button class="btn sm" data-act="tgtunit">${TX('Disparar a la unidad del interior','Fire at the unit inside','Auf die Einheit im Inneren schießen')}</button></div>`;}
          sel.d.wp.forEach(([k,loc],i)=>{const th=toHitW(sel,t,i,los),on=ui.ws.has(i);
            if(th.ok&&on){heat+=WPN[k].heat*(WPN[k].ultra?2:1);tot+=expDmg(k,P2(th.need),sel);}
            const ob=usedBy[i]!=null&&!on&&U(usedBy[i]);
            h+=`<div class="wr ${th.ok?'':'dis'}"><input type="checkbox" ${on?'checked':''} ${th.ok?'':'disabled'} data-act="tw" data-i="${i}"><div>${WPN[k].n} <span class="sub">${loc} · ${WPN[k].cl?WPN[k].cl+' mis.':WPN[k].dmg+' daño'} · calor ${WPN[k].heat}${ob?' · '+TX('ya apunta a ','already aimed at ','zielt bereits auf ')+esc(uname(ob)):''}</span></div><b>${th.ok?pct(P2(th.need)):''}<span class="sub">${th.ok?'':th.why}</span></b></div>`;});
          if(hasEq(sel)&&eqOK(sel,'TC')&&!t.kind)h+=`<div class="sub"><button class="btn sm ${ui.aim?'on':''}" data-act="aimcyc">${TX('Disparo apuntado','Aimed shot','Gezielter Schuss')}: ${ui.aim?LOCN[ui.aim]||ui.aim:TX('no','off','aus')}</button> <span class="sub">${TX('+3 al impacto (sustituye al −1 de la computadora); 6-8 en 2D6 al acertar alcanza esa zona.','+3 to hit (replaces the computer −1); 6-8 on 2D6 on a hit strikes that location.','+3 auf Treffer (ersetzt −1); bei Treffer trifft 6-8 auf 2W6 diese Zone.')}</span></div>`;
          h+=`<div class="sub">Calor previsto: <b class="${heat>=14?'bad':heat>=8?'warn':''}">${Math.max(0,heat)}</b> · daño esperado ${tot.toFixed(1)}</div><div class="btns"><button class="btn pri" data-act="decl">Fijar fuego</button><button class="btn" data-act="undecl">Quitar</button></div>`;
        }else h+=`<div class="sub">Toca un enemigo para elegir objetivo.</div>`;
      }else h+=`<div class="sub">Selecciona un mech y toca un enemigo.</div>`;
      h+=`<div class="btns last"><button class="btn" data-act="autofire">Fuego automático</button><button class="btn pri" data-act="resfire">Resolver fuego ▶</button></div>`;
      if(sel&&isAlive(sel))A(unitInfo(sel,true,true,'body'));
    }else if(B.phase==='phys'){
      if(sel&&isAlive(sel)){
        A(unitInfo(sel,true,true,'head'));const t=ui.tgt&&U(ui.tgt);
        if(t){h+=`<div class="sub">Objetivo: <b class="e">${esc(uname(t))}</b></div><div class="btns">`;
          for(const type of ['punch','kick','push','charge','dfa','hatchet','leg','swarm']){const th=toHitPhys(sel,t,type);if(!th.ok&&(th.why==='No aplicable'||((type==='charge'||type==='dfa')&&sel.moved!==(type==='dfa'?'jump':'run'))))continue;h+=`<button class="btn ${B.pdecl.some(d=>d.a===sel.id&&d.type===type)?'on':''}" data-act="pdecl" data-t="${type}" ${th.ok?'':'disabled'}>${{punch:'Puñetazo',kick:'Patada',push:'Empujón',charge:'Carga',dfa:'Muerte desde el cielo',hatchet:'Hacha',leg:'Ataque a las piernas',swarm:'Enjambre'}[type]} ${th.ok?pct(P2(th.need)):th.why}</button>`;}
          h+=`<button class="btn" data-act="undecl">Quitar</button></div>`;}
        else h+=`<div class="sub">Toca un enemigo adyacente (puñetazo, patada, empujón, carga, hacha…). Luego pulsa «Resolver cuerpo a cuerpo».</div>`;
      }else h+=`<div class="sub">Selecciona un mech y toca un enemigo adyacente para declarar el ataque cuerpo a cuerpo.</div>`;
      h+=`<div class="btns last"><button class="btn pri" data-act="resphys">Resolver cuerpo a cuerpo ▶</button></div>`;
      if(sel&&isAlive(sel))A(unitInfo(sel,true,true,'body'));
    }
    const ie=info&&isAlive(info)&&info.side==='e';
    if(W)R=ie?unitInfo(info,true,true):`<div class="sub">${TX('Toca un enemigo en el mapa para ver su ficha.','Tap an enemy on the map to see its sheet.','Tippe auf einen Gegner, um sein Blatt zu sehen.')}</div>`;
    else if(ie)h+=`<hr style="border:0;border-top:1px solid var(--line)">${unitInfo(info,true,true)}`;
    if(W&&!sel)L=`<div class="sub">${TX('Selecciona uno de tus mechs.','Select one of your mechs.','Wähle einen deiner Mechs.')}</div>`;
  }
  h+=`<details style="margin-top:8px"><summary class="sub">Registro de combate</summary><div class="lg">${B.log.slice(0,25).map(l=>`<div>${l}</div>`).join('')}</div></details>`;
  const sh=$('#sheet');if(sh)sh.innerHTML=h;
  const pl=$('#bpl'),pr=$('#bpr');if(pl)pl.innerHTML=W?L:'';if(pr)pr.innerHTML=W?R:'';
}

