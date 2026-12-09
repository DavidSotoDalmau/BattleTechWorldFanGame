/* ====== CIUDAD HEXAGONAL: el distrito es un tablero de hexágonos (calles, río, parques, edificios) ====== */
/* Una casilla = un hexágono plano (misma rejilla que las batallas). Las calles son casillas "rd" por las que camina tu personaje;
   los edificios ocupan casillas contiguas a una calle y la puerta es la calle vecina. */
const CHS=26;                                    // escala mundo → coordenadas del mapa (px)
const cityNb=(m,c)=>DIRS.map(d=>m.at[hk(c.q+d[0],c.r+d[1])]||null);
function cityGen(id){
  const cap=CAPS[id],pop=POP(id),rng=GFX.rng(GFX.hashStr('city3'+id));
  let C=8,R=6;if(cap){C=13;R=10;}else if(pop>=1e8){C=11;R=8;}else if(pop>=1e7){C=10;R=8;}else if(pop>=1e6){C=9;R=7;}
  const cells=[],at={};
  for(let y=0;y<R;y++)for(let x=0;x<C;x++){const a=fromOff(x,y),p=toPx(a.q,a.r),c={gx:x,gy:y,q:a.q,r:a.r,wx:p[0],wz:p[1],t:'res',i:cells.length};cells.push(c);at[hk(a.q,a.r)]=c;}
  const m={id,C,R,cells,at,blocks:cells,cap},nb=c=>cityNb(m,c),shuf=a=>{for(let k=a.length-1;k>0;k--){const r=Math.floor(rng()*(k+1));[a[k],a[r]]=[a[r],a[k]];}return a;};
  const hx=C>>1,hy=R>>1,hub=cells[hy*C+hx];
  /* río: una banda vertical que serpentea, lejos del centro */
  const hasR=pop>=1e7||!!cap||(pop>=2e6&&rng()<.4);
  if(hasR){const opts=[];for(let x=1;x<=C-2;x++)if(Math.abs(x-hx)>=2)opts.push(x);
    const xr=opts[Math.floor(rng()*opts.length)],fr=.8+rng()*.8,ph=rng()*6.28;let prev=xr;
    for(let y=0;y<R;y++){const cx=clamp(Math.round(xr+Math.sin(y*fr+ph)*1.2),1,C-2);for(let x=Math.min(prev,cx);x<=Math.max(prev,cx);x++)cells[y*C+x].t='w';prev=cx;}
    [hub,...nb(hub)].forEach(c=>{if(c&&c.t==='w')c.t='res';});}
  /* calles: radiales desde el centro, un anillo y un par de transversales */
  const line=(a,b)=>[a,...hexLine(a,b),b],road=h=>{const c=at[hk(h.q,h.r)];if(c)c.rd=true;};
  const border=cells.filter(c=>c.gx===0||c.gy===0||c.gx===C-1||c.gy===R-1).sort((a,b)=>Math.atan2(a.wz-hub.wz,a.wx-hub.wx)-Math.atan2(b.wz-hub.wz,b.wx-hub.wx));
  const NRAD=cap?5:pop>=1e7?4:4,off=Math.floor(rng()*border.length);
  for(let k=0;k<NRAD;k++)line(hub,border[(off+Math.floor(k*border.length/NRAD)+Math.floor(rng()*3))%border.length]).forEach(road);
  const ringR=C>=9?3:2;cells.forEach(c=>{if(hdist(c,hub)===ringR)c.rd=true;});
  for(let k=0;k<(cap?1:0);k++)line(border[Math.floor(rng()*border.length)],border[Math.floor(rng()*border.length)]).forEach(road);
  hub.rd=true;
  if(hasR&&!cells.some(c=>c.rd&&c.t==='w')){const far=border.filter(c=>c.t==='w'||Math.abs(c.gx-hx)>=Math.abs(hx-1));line(hub,(far.find(c=>c.t==='w')||border[0])).forEach(road);}
  /* solo vale lo conectado con el centro */
  const seen=new Set([hub.i]),q=[hub];while(q.length){const c=q.pop();nb(c).forEach(n=>{if(n&&n.rd&&!seen.has(n.i)){seen.add(n.i);q.push(n);}});}
  cells.forEach(c=>{if(c.rd&&!seen.has(c.i))c.rd=false;});
  cells.forEach(c=>{if(c.rd){if(c.t==='w')c.br=true;c.t='road';}});
  if(cap)hub.t='plaza';
  /* edificios: casillas junto a una calle */
  const cand=shuf(cells.filter(c=>c.t==='res'&&nb(c).some(n=>n&&n.rd)));
  if(cap)cap.lm.forEach(l=>{const j=cand.findIndex(c=>hdist(c,hub)>=2),c=cand.splice(j<0?0:j,1)[0];if(c){c.t='lm';c.id=l.id;c.lm=l;}});
  const avail=PRI.filter(k=>{const q2=POIS.find(x=>x.id===k);return q2&&(!q2.only||q2.only===id);});
  const n=Math.max(0,Math.min(avail.length,cand.length-1));
  avail.slice(0,n).forEach((pid,k)=>{cand[k].t='poi';cand[k].id=pid;});
  cells.forEach(c=>{if(c.t==='res'&&rng()<.2)c.t='park';});
  /* geometría en coordenadas de mapa */
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;cells.forEach(c=>{x0=Math.min(x0,c.wx);x1=Math.max(x1,c.wx);z0=Math.min(z0,c.wz);z1=Math.max(z1,c.wz);});
  m.ox=x0-1.1;m.oz=z0-1;m.W=Math.round((x1-x0+2.2)*CHS);m.H=Math.round((z1-z0+2)*CHS);
  cells.forEach(c=>{c.cx=(c.wx-m.ox)*CHS;c.cy=(c.wz-m.oz)*CHS;});
  /* nodos de camino = casillas de calle */
  const nodes=[];cells.forEach(c=>{if(c.rd){c.ni=nodes.length;nodes.push({x:c.cx,y:c.cy,wx:c.wx,wz:c.wz,cell:c});}});
  const adj=nodes.map(()=>[]);nodes.forEach((nd,i)=>nb(nd.cell).forEach(n=>{if(n&&n.rd)adj[i].push([n.ni,CHS*1.732]);}));
  cells.filter(c=>c.t==='poi'||c.t==='lm').forEach(c=>{
    let best=-1,bz=-1e9;nb(c).forEach((n,d)=>{if(n&&n.rd&&n.wz+d*.01>bz){bz=n.wz+d*.01;best=d;}});
    const dn=nb(c)[best];c.side=best;c.door=dn.ni;});
  const pb=cells.find(c=>c.id==='puerto')||cells.find(c=>c.door!=null);
  Object.assign(m,{nodes,adj,river:hasR,hub,start:pb?pb.door:hub.ni,th:(cap&&cap.th)||OWN(id)});
  return m;
}
function cellAt(m,x,y){let b=null,bd=(CHS*1.02)**2;for(const c of m.cells){const d=(c.cx-x)**2+(c.cy-y)**2;if(d<bd){bd=d;b=c;}}return b;}

/* ---- plano 2D (respaldo sin WebGL) ---- */
function cityDraw(m,o){
  const sl=o.slot,night=sl===2,th=THEMES[m.th]||['#222b36','#2f3a48'],tint=['rgba(255,220,140,.06)','rgba(255,150,80,.12)','rgba(10,20,60,.35)'][sl];
  const hp=(c,k)=>{let s='';for(let i=0;i<6;i++){const a=i*Math.PI/3;s+=(c.cx+Math.cos(a)*CHS*k).toFixed(1)+','+(c.cy+Math.sin(a)*CHS*k).toFixed(1)+' ';}return s;};
  let s=`<rect width="${m.W}" height="${m.H}" fill="#161c26"/>`;
  m.cells.forEach(c=>{
    const f={w:'#1f4a6e',road:'#454c58',plaza:'#7d838e',park:'#25402b',res:th[0],poi:'#2d3542',lm:'#2d3542'}[c.t];
    s+=`<polygon points="${hp(c,.97)}" fill="${c.br?'#6f7886':f}" stroke="#0b0f17" stroke-width=".8"/>`;
    if(c.t==='w'&&((c.i*7)%3===0))s+=`<path d="M${c.cx-6} ${c.cy} q3 -2 6 0 t6 0" stroke="#4d8fc0" stroke-width="1" fill="none" opacity=".6"/>`;
    if(c.t==='park'){for(let k=0;k<3;k++)s+=`<circle cx="${(c.cx+(hash2(c.i,k,1)-.5)*28).toFixed(1)}" cy="${(c.cy+(hash2(c.i,k,2)-.5)*24).toFixed(1)}" r="${(4+hash2(c.i,k,3)*3).toFixed(1)}" fill="${k%2?'#3a7a48':'#2f6a3c'}"/>`;}
    if(c.t==='res'){for(let k=0;k<3;k++){const bx=c.cx+(hash2(c.i,k,4)-.5)*26,by=c.cy+(hash2(c.i,k,5)-.5)*20;s+=`<rect x="${(bx-5).toFixed(1)}" y="${(by-4).toFixed(1)}" width="10" height="8" fill="${k%2?th[1]:th[0]}" stroke="#0b0f17" stroke-width=".6"/>`;if(night)s+=`<rect x="${(bx-1).toFixed(1)}" y="${(by-1).toFixed(1)}" width="2.5" height="2.5" fill="#ffd98a" opacity=".8"/>`;}}
  });
  /* calles: del centro a cada vecino que también es calle */
  m.cells.forEach(c=>{if(!c.rd)return;const ns=cityNb(m,c);let any=false;ns.forEach(n=>{if(n&&n.rd){any=true;s+=`<line x1="${c.cx.toFixed(1)}" y1="${c.cy.toFixed(1)}" x2="${((c.cx+n.cx)/2).toFixed(1)}" y2="${((c.cy+n.cy)/2).toFixed(1)}" stroke="#2b2f36" stroke-width="13" stroke-linecap="round"/>`;}});
    if(!any)s+=`<circle cx="${c.cx.toFixed(1)}" cy="${c.cy.toFixed(1)}" r="6" fill="#2b2f36"/>`;});
  m.cells.forEach(c=>{if(!c.rd)return;cityNb(m,c).forEach(n=>{if(n&&n.rd)s+=`<line x1="${c.cx.toFixed(1)}" y1="${c.cy.toFixed(1)}" x2="${((c.cx+n.cx)/2).toFixed(1)}" y2="${((c.cy+n.cy)/2).toFixed(1)}" stroke="#d8d6ca" stroke-width="1" stroke-dasharray="3 4" opacity=".6"/>`;});});
  m.cells.forEach(c=>{
    if(c.t==='plaza')s+=`<circle cx="${c.cx.toFixed(1)}" cy="${c.cy.toFixed(1)}" r="11" fill="#3a6f9a" stroke="#c9ccd2" stroke-width="2"/>`;
    if(c.t!=='poi'&&c.t!=='lm')return;
    const lm=c.t==='lm',p=lm?{id:c.id,n:LT(c.lm.n),ic:c.lm.ic,col:c.lm.col,s:[0,1,2]}:POIS.find(q=>q.id===c.id);
    const open=p.s.includes(sl),vis=!lm&&o.vis.includes(p.id),lock=lm&&effRep()<c.lm.rep;
    s+=`<g class="poi${open&&!lock?'':' cl'}${vis?' vs':''}"><polygon class="pb" points="${hp(c,.8)}" fill="${p.col}" stroke="${lm?'#ffd166':'#0b0f17'}" stroke-width="${lm?2:1.2}"/>`;
    s+=`<text x="${c.cx.toFixed(1)}" y="${(c.cy+7).toFixed(1)}" font-size="${lm?22:19}" text-anchor="middle">${p.ic}</text>${lock?`<text x="${(c.cx+13).toFixed(1)}" y="${(c.cy-9).toFixed(1)}" font-size="10" text-anchor="middle">🔒</text>`:''}`;
    const d=m.nodes[c.door];s+=`<circle cx="${d.x.toFixed(1)}" cy="${d.y.toFixed(1)}" r="3.2" fill="${open&&!lock?'#e8c36a':'#666'}" stroke="#10141c" stroke-width="1"/></g>`;
  });
  return s+`<rect width="${m.W}" height="${m.H}" fill="${tint}" pointer-events="none"/>`;
}
function cityWalkRender(){
  const o=S.out,m=CW.m,left=3-o.slot,sl=o.slot,pos=m.nodes[o.node],use3=typeof ct3Init==='function'&&ct3Init();
  const cap=m.cap?`<div class="sub" style="margin-bottom:4px">${LT(L3('Capital','Capital','Hauptstadt'))} · ${LT(L3('prestigio','standing','Ansehen'))} ${effRep()}</div>`:'';
  const stage=use3?'<div class="ct3stage" id="ct3stage"></div>'
    :`<svg class="cmap" id="cwsvg" data-act="cwalk" viewBox="0 0 ${m.W} ${m.H}" role="img" aria-label="${LT(L3('Mapa de la ciudad','City map','Stadtplan'))}">${cityDraw(m,o)}<g id="cav" transform="translate(${pos.x.toFixed(1)} ${pos.y.toFixed(1)})"><circle r="7" fill="#ffd24d" stroke="#10141c" stroke-width="2.2"/><circle r="2.4" fill="#10141c"/></g></svg>`;
  modal(`<h2>${esc(SYS[S.loc].n)}</h2>${cap}
  <div class="cslots">${SLOTN.map((n,i)=>`<span class="${i===sl?'on':i<sl?'dn':''}">${n}</span>`).join('')}</div>
  ${stage}
  <p class="sub" id="cwcap" style="margin-top:8px">${LT(L3('Toca un edificio o una calle para caminar hasta allí. Cada visita ocupa una franja del día (te quedan '+left+'). Algunos sitios solo abren a ciertas horas.','Tap a building or a street to walk there. Each visit takes one slot of the day ('+left+' left). Some places only open at certain hours.','Tippe auf ein Gebäude oder eine Straße, um dorthin zu gehen. Jeder Besuch belegt einen Tagesabschnitt ('+left+' übrig). Manche Orte öffnen nur zu bestimmten Zeiten.'))}</p>
  <div class="btns last"><button class="btn pri" data-act="cityx">${LT(L3('Volver a la nave','Back to the ship','Zurück zum Schiff'))}</button></div>`,true);
  if(use3){const st=document.getElementById('ct3stage');if(st){st.appendChild(CT3.cv);if(CT3.key!==m)ct3Build();ct3Sync();ct3Start();}}
}
/* mueve al personaje (2D y 3D) a la posición de mapa x,y */
function cityAv(x,y){const av=document.getElementById('cav');if(av)av.setAttribute('transform',`translate(${x.toFixed(1)} ${y.toFixed(1)})`);if(typeof ct3Av==='function')ct3Av(x,y);}
function cityGoto(node,onArrive){
  if(!CW||!outLive())return;const m=CW.m,o=S.out;if(CW.moving)return;
  const path=cityPath(m,o.node,node);if(!path||path.length<2){if(onArrive)onArrive();return;}
  const my=++CW.tok;CW.moving=true;
  let plen=0;for(let i=0;i<path.length-1;i++)plen+=Math.hypot(m.nodes[path[i]].x-m.nodes[path[i+1]].x,m.nodes[path[i]].y-m.nodes[path[i+1]].y);
  const finish=()=>{o.node=node;CW.moving=false;save();if(!CW.fast&&cityEnc(plen))return;if(onArrive)onArrive();};
  if(CW.fast){const p=m.nodes[node];cityAv(p.x,p.y);finish();return;}
  let t0=null;const segs=[];for(let i=0;i<path.length-1;i++){const a=m.nodes[path[i]],b=m.nodes[path[i+1]];segs.push([a,b,Math.hypot(b.x-a.x,b.y-a.y)]);}
  const total=segs.reduce((x,y)=>x+y[2],0),dur=Math.max(350,total/110*1000);
  const frame=ts=>{
    if(CW.tok!==my)return;if(t0==null)t0=ts;let d=Math.min(1,(ts-t0)/dur)*total,i=0;while(i<segs.length-1&&d>segs[i][2]){d-=segs[i][2];i++;}
    const [a,b,L]=segs[i],f=L?Math.min(1,d/L):1;cityAv(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f);
    if(ts-t0<dur)requestAnimationFrame(frame);else finish();};
  requestAnimationFrame(frame);
}
function cityTap(x,y){
  const m=CW.m;if(x<0||y<0||x>m.W||y>m.H)return;
  const c=cellAt(m,x,y);
  if(c&&(c.t==='poi'||c.t==='lm')){
    const p=c.t==='lm'?{n:LT(c.lm.n)}:POIS.find(q=>q.id===c.id);
    cityCap(`${LT(L3('Hacia','Heading to','Auf dem Weg zu'))}: ${p.n}`);
    if(typeof ct3Dest==='function')ct3Dest(c);
    cityGoto(c.door,()=>{if(!outLive())return;if(c.t==='lm')return lmEnter(c);ACT.poi({id:c.id});});
    return;
  }
  if(c&&c.t==='res'){cityCap(LT(L3('Viviendas y comercios particulares.','Private homes and shops.','Privatwohnungen und Läden.')));return;}
  if(c&&c.t==='w'){cityCap(LT(L3('El río: cruza por un puente.','The river: cross by a bridge.','Der Fluss: Überquere ihn auf einer Brücke.')));return;}
  if(c&&c.rd){if(typeof ct3Dest==='function')ct3Dest(c);cityGoto(c.ni);return;}
  let best=null,bd=1e9;m.nodes.forEach((n,i)=>{const d=Math.hypot(n.x-x,n.y-y);if(d<bd){bd=d;best=i;}});
  if(best!=null&&bd<CHS*3)cityGoto(best);
}
ACT.cwalk=function(d,el,e){
  if(!CW||!outLive()||!e)return;const svg=document.getElementById('cwsvg');if(!svg)return;
  const r=svg.getBoundingClientRect();if(!r.width)return;
  cityTap((e.clientX-r.left)/r.width*CW.m.W,(e.clientY-r.top)/r.height*CW.m.H);
};
