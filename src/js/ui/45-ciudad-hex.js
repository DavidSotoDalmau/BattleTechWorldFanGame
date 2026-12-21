/* ====== CIUDAD HEXAGONAL: el distrito es un tablero de hexágonos (calles, río, parques, edificios) ====== */
/* Una casilla = un hexágono plano (misma rejilla que las batallas). Las calles son casillas "rd" por las que camina tu personaje;
   los edificios ocupan casillas contiguas a una calle y la puerta es la calle vecina. */
const CHS=26;                                    // escala mundo → coordenadas del mapa (px)
const cityNb=(m,c)=>DIRS.map(d=>m.at[hk(c.q+d[0],c.r+d[1])]||null);
/* ---- referencias del universo: ciudades reales (Sarna BattleTechWiki) que fijan nombre, trazado, río y distritos ---- */
const CITY_REF={
  solaris:{name:'Solaris City',topo:'grid',river:'center',size:[15,11],
    /* el río Solaris parte la ciudad en dos; Zona Internacional (SO, espaciopuerto), Black Hills (colinas: ricos arriba, barrios bajos), Cathay, Kobe (NO), Montenegro (NE, industrial), Silesia (E) y los suburbios (The Reaches) */
    fix(m,cells,hub,rng){const sx=1.5,sz=1.732;cells.forEach(c=>{if(c.t!=='res')return;const dx=(c.wx-hub.wx)/sx,dz=(c.wz-hub.wz)/sz,n=hash2(c.i,3,91);
      if(c.dc>.82){c.use='house';c.dn='sol_ou';c.rich=.5;return;}
      if(dx<0){
        if(dz<-1.2){c.dn='sol_ko';if(n<.5){c.use='villa';c.rich=.9;c.dnx='sol_ko2';}else{c.use='slum';c.rich=.1;}}
        else if(dz>1.6&&dx>-5){c.dn='sol_iz';c.use=n<.5?'shop':'office';}
        else if(dx<-2.5&&dz>.2){c.dn='sol_bh';if(n<.45){c.use='villa';c.rich=.9;}else{c.use='slum';c.rich=.15;}}
        else{c.dn='sol_ca';c.use=n<.3?'slum':n<.55?'villa':'apt';}}
      else{
        if(dz<-.4){c.dn='sol_mo';c.use=n<.55?'ind':'slum';c.age=.7;}
        else{c.dn='sol_si';c.use=n<.35?'villa':n<.7?'apt':'shop';}}});}},
  luthien:{name:'Imperial City',topo:'radial',size:[14,11],parks:.3,
    /* "joya de la corona", rodeada de jardines y bosques */
    fix(m,cells,hub){cells.forEach(c=>{if(c.t!=='res')return;if(c.dc<.45){c.use=c.dc<.18?'villa':'old';c.dn=c.dc<.18?'lujo':'casco';c.rich=.9;}else if(c.dc>.7){c.use='villa';c.dn='lujo';c.rich=.85;}});}},
  terra:{name:'Unity City',topo:'grid',river:'east',size:[14,10],parks:.25,
    /* ciudad planificada junto al Puget Sound: parques en la costa este y distrito de museos */
    fix(m,cells,hub){cells.forEach(c=>{if(c.t!=='res')return;if(c.dc<.45&&c.use!=='office'){c.use='shop';c.dn='museos';c.rich=.8;c.age=.3;}});}},
  tharkad:{name:'Tharkad City',topo:'radial',size:[14,11]},
  newavalon:{name:'Avalon City',topo:'mixed',size:[14,11]},
  atreusfwl:{name:'Atreus City',topo:'grid',size:[14,10]},
  /* capitales según Sarna BattleTechWiki (campo "Capital" de cada mundo) y pistas de su geografía */
  sian:{name:'Zi-Jin Cheng (Ciudad Prohibida)',topo:'grid',size:[14,11]},
  sirius:{name:'Tiantan',topo:'grid'},
  capella:{name:'Memorial City',topo:'radial',size:[14,10]},
  outreach:{name:'New Kearny',topo:'organic',size:[13,10]},
  galatea:{name:'Galatea City',topo:'mixed'},
  dieron:{name:'Tahlwynn',topo:'linear'},
  robinson:{name:'Bueller'},
  hesperusii:{name:"Maria's Elegy",topo:'mixed'},
  northwind:{name:'Tara'},
  sadurni:{name:'Southerton'},
  alnair:{name:'Homai-Zaki'},
  towne:{name:'Port Howard'},
  sadalbari:{name:'Ramolia'},
  santana:{name:'Amapa'},
  defiance:{name:'Jerseyville'},
  sadachbia:{name:"Jalna'ir"},
  sarmaxa:{name:'Bellings'},
  alpheratz:{name:'Famindas'},
  alphardmh:{name:'Nova Roma',topo:'radial'},
  newhome:{name:'Findler',river:'east'}
};
function cityGen(id){
  const cap=CAPS[id],pop=POP(id),rng=GFX.rng(GFX.hashStr('city3'+id));
  /* tamaño: del pueblo a la megalópolis; la capital es siempre grande */
  const J=n=>Math.floor(rng()*(n+1));
  const REF=CITY_REF[id]||null,sc=Math.log10(Math.max(pop,1e5))+(rng()-.5)*2.2;
  let C,R;if(cap){C=14+J(2);R=10+J(2);}else if(sc>=9.4){C=13+J(2);R=10+J(1);}else if(sc>=8.7){C=11+J(1);R=9+J(1);}else if(sc>=7.9){C=10+J(1);R=8;}else if(sc>=7){C=9;R=7+J(1);}else if(sc>=6.2){C=8;R=6+J(1);}else{C=7;R=5+J(1);}
  if(REF&&REF.size){C=REF.size[0];R=REF.size[1];}
  const cells=[],at={};
  for(let y=0;y<R;y++)for(let x=0;x<C;x++){const a=fromOff(x,y),p=toPx(a.q,a.r),c={gx:x,gy:y,q:a.q,r:a.r,wx:p[0],wz:p[1],t:'res',i:cells.length};cells.push(c);at[hk(a.q,a.r)]=c;}
  const m={id,C,R,cells,at,blocks:cells,cap},nb=c=>cityNb(m,c),shuf=a=>{for(let k=a.length-1;k>0;k--){const r=Math.floor(rng()*(k+1));[a[k],a[r]]=[a[r],a[k]];}return a;};
  const hx=C>>1,hy=R>>1;let hub=cells[hy*C+hx];
  /* río: una banda vertical que serpentea, lejos del centro */
  const hasR=!!cap||!!(REF&&REF.river)||sc>=8.3||(sc>=6.8&&rng()<.35);
  if(hasR){const opts=[];for(let x=1;x<=C-2;x++)if(Math.abs(x-hx)>=2)opts.push(x);
    const xr=REF&&REF.river==='center'?hx:REF&&REF.river==='east'?C-3:opts[Math.floor(rng()*opts.length)],fr=.8+rng()*.8,ph=rng()*6.28;let prev=xr;
    for(let y=0;y<R;y++){const cx=clamp(Math.round(xr+Math.sin(y*fr+ph)*1.2),1,C-2);for(let x=Math.min(prev,cx);x<=Math.max(prev,cx);x++)cells[y*C+x].t='w';prev=cx;}
    [hub,...nb(hub)].forEach(c=>{if(c&&c.t==='w')c.t='res';});}
  /* topología del viario: radial, cuadrícula de manzanas, orgánica, lineal o mixta (cuadrícula + avenidas diagonales) */
  const line=(a,b)=>[a,...hexLine(a,b),b],road=h=>{const c=at[hk(h.q,h.r)];if(c)c.rd=true;};
  const border=cells.filter(c=>c.gx===0||c.gy===0||c.gx===C-1||c.gy===R-1).sort((a,b)=>Math.atan2(a.wz-hub.wz,a.wx-hub.wx)-Math.atan2(b.wz-hub.wz,b.wx-hub.wx));
  const TOPO=['radial','grid','organic','linear','mixed'],tw=cap?[3,3,1,1,3]:sc>=8.3?[3,3,2,1,2]:[2,2,3,2,1];
  let tk=rng()*tw.reduce((a,b)=>a+b,0),topo=TOPO[0];for(let i=0;i<TOPO.length;i++){tk-=tw[i];if(tk<=0){topo=TOPO[i];break;}}
  if(REF&&REF.topo)topo=REF.topo;
  const radial=()=>{const NRAD=cap?6:pop>=1e7?5:4,off=J(border.length-1);
    for(let k=0;k<NRAD;k++)line(hub,border[(off+Math.floor(k*border.length/NRAD)+J(2))%border.length]).forEach(road);
    const ringR=C>=9?3:2;cells.forEach(c=>{const d=hdist(c,hub);if(d===ringR||(C>=13&&d===ringR+3))c.rd=true;});};
  const grid=()=>{const bs=2+(rng()<.45?1:0),ox=J(bs),oy=J(bs);cells.forEach(c=>{if((c.gx+ox)%(bs+1)===0||(c.gy+oy)%(bs+1)===0)c.rd=true;});};
  const organic=()=>{hub.rd=true;const roads=[hub],NW=Math.round(C*R/9);for(let k=0;k<NW;k++){let cur=roads[Math.floor(rng()*roads.length)],dir=J(5);const len=3+J(5);
      for(let i=0;i<len;i++){if(rng()<.3)dir=(dir+(rng()<.5?1:5))%6;const n=nb(cur)[dir];if(!n)break;n.rd=true;roads.push(n);cur=n;}}};
  const linear=()=>{const y0=clamp(hy+(J(2)-1),1,R-2),y1=clamp(hy+(J(2)-1),1,R-2),ax=line(cells[y0*C],cells[y1*C+C-1]);ax.forEach(road);
    ax.forEach((h,i)=>{if(i%3!==1)return;const c0=at[hk(h.q,h.r)];if(!c0)return;[2,5].forEach((d,k)=>{let cur=c0;const L=2+J(2);for(let j=0;j<L;j++){const n=nb(cur)[d];if(!n)break;n.rd=true;cur=n;}});});
    if(R>=8){const ya=clamp(y0-3,0,R-1);line(cells[ya*C],cells[clamp(y1-3,0,R-1)*C+C-1]).forEach(road);}};
  if(topo==='radial')radial();else if(topo==='grid')grid();else if(topo==='organic')organic();else if(topo==='linear')linear();
  else{grid();line(border[J(border.length-1)],border[J(border.length-1)]).forEach(road);line(hub,border[J(border.length-1)]).forEach(road);}
  if(cap&&topo!=='radial')for(let k=0;k<1;k++)line(border[J(border.length-1)],border[J(border.length-1)]).forEach(road);
  /* el centro es la calle más cercana al medio del mapa */
  {let bd=1e9;cells.forEach(c=>{if(c.rd){const d=hdist(c,cells[hy*C+hx]);if(d<bd){bd=d;hub=c;}}});if(bd>1e8)hub=cells[hy*C+hx];}
  hub.rd=true;if(hub.t==='w')hub.t='res';
  if(hasR&&!cells.some(c=>c.rd&&c.t==='w')){const far=border.filter(c=>c.t==='w'||Math.abs(c.gx-hx)>=Math.abs(hx-1));line(hub,(far.find(c=>c.t==='w')||border[0])).forEach(road);}
  /* solo vale lo conectado con el centro */
  const seen=new Set([hub.i]),q=[hub];while(q.length){const c=q.pop();nb(c).forEach(n=>{if(n&&n.rd&&!seen.has(n.i)){seen.add(n.i);q.push(n);}});}
  cells.forEach(c=>{if(c.rd&&!seen.has(c.i))c.rd=false;});
  cells.forEach(c=>{if(c.rd){if(c.t==='w')c.br=true;c.t='road';}});
  m.topo=topo;
  if(cap)hub.t='plaza';
  /* edificios: casillas junto a una calle */
  const cand=shuf(cells.filter(c=>c.t==='res'&&nb(c).some(n=>n&&n.rd)));
  if(cap)cap.lm.forEach(l=>{const j=cand.findIndex(c=>hdist(c,hub)>=2),c=cand.splice(j<0?0:j,1)[0];if(c){c.t='lm';c.id=l.id;c.lm=l;}});
  const avail=PRI.filter(k=>{const q2=POIS.find(x=>x.id===k);return q2&&(!q2.only||q2.only===id);});
  const n=Math.max(0,Math.min(avail.length,cand.length-1));
  avail.slice(0,n).forEach((pid,k)=>{cand[k].t='poi';cand[k].id=pid;});
  /* distritos: centro de negocios, casco antiguo, comercial, apartamentos, barrios ricos (casas aisladas), humildes e industriales */
  {const maxD=Math.max(1,...cells.map(c=>hdist(c,hub))),ph=[rng()*6.28,rng()*6.28,rng()*6.28,rng()*6.28],
      fld=(c,a,b,k)=>.5+.5*Math.sin(c.wx*a+ph[k]+Math.sin(c.wz*b+ph[(k+1)%4])*1.6);
    const ring=cells.filter(c=>c.t==='res'&&hdist(c,hub)>=2&&hdist(c,hub)<=Math.max(2,Math.round(maxD*.45))),oc=ring.length?ring[J(ring.length-1)]:hub;
    cells.forEach(c=>{c.dc=hdist(c,hub)/maxD;if(c.t!=='res')return;
      const rf=fld(c,.42,.3,0),inf=fld(c,.5,.4,2),ag=fld(c,.35,.45,1);
      c.rich=clamp(rf+(c.dc>.6?.08:0)-(c.dc<.2?.1:0),0,1);c.age=clamp(.85-c.dc*.9+(ag-.5)*.5,0,1);
      let use,dn;
      if(hdist(c,oc)<=1&&c.dc>.12&&c.dc<.7){use='old';dn='casco';c.age=Math.max(c.age,.8);}
      else if(c.dc<.26){use=rng()<.62?'office':rng()<.65?'apt':'shop';dn='centro';c.age=Math.min(c.age,.45);}
      else if(c.dc>.42&&inf>.72&&c.rich<.6){use='ind';dn='industrial';}
      else if(c.dc>.6){if(c.rich>.58){use='villa';dn='lujo';}else if(c.rich<.32){use='slum';dn='humilde';}else{use='house';dn='barrio';}}
      else{if(c.rich<.26){use='slum';dn='humilde';}else if(c.rich>.72){use='apt';dn='residencial';c.age=Math.min(c.age,.5);}else{use=rng()<.35?'shop':'apt';dn=use==='shop'?'comercial':'residencial';}}
      c.use=use;c.dn=dn;});}
  if(REF&&REF.fix)REF.fix(m,cells,hub,rng);
  m.refName=REF&&REF.name||null;
  cells.forEach(c=>{if(c.t==='res'&&c.use!=='office'&&rng()<.07+(REF&&REF.parks||0)+(c.rich||.4)*.22*(c.dc>.45?1.3:.6))c.t='park';});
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
