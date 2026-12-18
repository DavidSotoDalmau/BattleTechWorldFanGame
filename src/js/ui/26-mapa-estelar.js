/* ================= mapa estelar (canvas), Junta y viaje ================= */
let MV=null,TR=null,MRAF=0,mcv=null;
function migrate(){
  if(!S.era)S.era='3025';
  S.loc=sysKey(S.loc)||HUB();
  if(!S.ds||!DROPS[S.ds])S.ds=S.mechs.length<=4?'LEO':'UNI';
  if(S.js===undefined)S.js=null;
  if(!Array.isArray(S.jfleet))S.jfleet=[];
  if(!Array.isArray(S.fleet))S.fleet=[];
  S.sel=(S.sel&&sysKey(S.sel))||S.loc;
  S.mechs.forEach(m=>{m.sys=(m.sys!=null&&sysKey(m.sys))||S.loc;});
  if(!S.mrb){S.rep=Math.max(S.rep,40);S.mrb={rel:S.rep,exp:expLevel(),rev:S.day,ok:0,bad:0};}
  const pool=SYSK.filter(q=>inhab(q)&&EMPN[OWN(q)]&&POP(q)>=2e6);
  (S.contracts||[]).forEach(c=>{const q=c.sys&&sysKey(c.sys);if(!q){c.sys=(c.id===S.active)?S.loc:pick(pool);c.emp=empOf(OWN(c.sys));}else c.sys=q;if(c.trans==null)c.trans=50;if(!c.tv2){c.tv2=1;c.trans=Math.max(c.trans,75);}if(!c.due)c.due=S.day+60;});
  S.news=S.news||[];S.specials=S.specials||[];if(S.tlk==null)S.tlk=dkey();
  S.cityDay=S.cityDay==null?-1:S.cityDay;[...S.warriors,...(S.recruits||[])].forEach(w=>{if(!w.at){const c=rpgGen(true);w.at=c.at;w.sk=c.sk;w.tr=c.tr;w.life=c.life;}if(w.edge==null)w.edge=edgeMax(w);});
  S.roles=S.roles||{};ensurePc();autoRoles(false);
  mrbSync();
}
function mapInit(){const q=SYS[S.loc];MV={cx:q.x,cy:q.y,s:1.3,W:340,H:440,dpr:1,via:[],wpm:false,lay:{ter:true,reach:true,grid:true,war:true},hov:null};}
function mapSize(){const c=$('#mcv');if(!c)return false;mcv=c;const dpr=window.devicePixelRatio||1,w=c.parentElement.clientWidth||340,h=Math.round(Math.min(600,Math.max(440,(window.innerHeight||700)*.62)));c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);c.style.width=w+'px';c.style.height=h+'px';MV.W=w;MV.H=h;MV.dpr=dpr;return true;}
const m2s=(x,y)=>[(x-MV.cx)*MV.s+MV.W/2,MV.H/2-(y-MV.cy)*MV.s];
const s2m=(px,py)=>[(px-MV.W/2)/MV.s+MV.cx,MV.cy-(py-MV.H/2)/MV.s];
function mapRedraw(){if(MRAF)return;MRAF=requestAnimationFrame(()=>{MRAF=0;mapDraw();});}
const SPC={O:'#9db4ff',B:'#aabfff',A:'#cad7ff',F:'#f6f4ff',G:'#fff0d8',K:'#ffcf96',M:'#ff9f62'};
const _spr={};let MLOOP=false,_bgs=null;
function hexRgb(h){h=(h||'#888').replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16);return isNaN(n)?[136,136,136]:[n>>16&255,n>>8&255,n&255];}
function glowSpr(col,a){const k=col+'|'+a;if(k in _spr)return _spr[k];let c=null;try{c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32),[r,gg,b]=hexRgb(col);g.addColorStop(0,`rgba(${r},${gg},${b},${a})`);g.addColorStop(.45,`rgba(${r},${gg},${b},${a*.35})`);g.addColorStop(1,`rgba(${r},${gg},${b},0)`);x.fillStyle=g;x.fillRect(0,0,64,64);}catch(e){c=null;}_spr[k]=c;return c;}
function bgStars(){if(_bgs)return _bgs;let q=12345;const r=()=>(q=(q*1664525+1013904223)>>>0)/4294967296;_bgs=Array.from({length:280},()=>({x:r(),y:r(),z:.2+r()*.8,a:.15+r()*.55}));return _bgs;}
function mapHit(px,py){let best=null,bd=16;for(const k of SYSK){const [sx,sy]=m2s(SYS[k].x,SYS[k].y);if(Math.abs(sx-px)>bd+4||Math.abs(sy-py)>bd+4)continue;const d=Math.hypot(sx-px,sy-py)-(inhab(k)?3:0);if(d<bd){bd=d;best=k;}}return best;}
function mapLoop(){if(MLOOP)return;MLOOP=true;let last=0;const f=ts=>{if(!MV||!mcv||!mcv.isConnected||typeof TAB==='undefined'||TAB!=='mp'){MLOOP=false;return;}if(ts-last>33&&!document.hidden){last=ts;mapDraw();}requestAnimationFrame(f);};requestAnimationFrame(f);}
function mapDraw(){
  if(!mcv||!mcv.isConnected||!MV)return;const cx=mcv.getContext('2d');if(!cx)return;
  const W=MV.W,H=MV.H,t=(typeof performance!=='undefined'?performance.now():Date.now())/1000,lay=MV.lay||{ter:true,reach:true,grid:true},INK='#e6edf5',BR='#d2b25f',RT='#ffb347';
  cx.setTransform(MV.dpr,0,0,MV.dpr,0,0);cx.globalCompositeOperation='source-over';cx.globalAlpha=1;
  cx.fillStyle='#04070e';cx.fillRect(0,0,W,H);
  try{const g=cx.createRadialGradient(W*.5,H*.45,10,W*.5,H*.5,Math.max(W,H)*.75);g.addColorStop(0,'#0e1830');g.addColorStop(1,'#04070e');cx.fillStyle=g;cx.fillRect(0,0,W,H);}catch(e){}
  for(const st of bgStars()){const px=(((st.x*W-MV.cx*MV.s*.05*st.z)%W)+W)%W,py=(((st.y*H+MV.cy*MV.s*.05*st.z)%H)+H)%H;cx.fillStyle=`rgba(210,225,255,${st.a*(.75+.25*Math.sin(t*1.3+st.x*40))})`;cx.fillRect(px,py,st.z*1.5,st.z*1.5);}
  const [ox,oy]=m2s(0,0);
  if(lay.grid){cx.strokeStyle='rgba(120,160,210,.16)';cx.lineWidth=1;cx.setLineDash([2,6]);cx.fillStyle='rgba(150,180,220,.5)';cx.font='9px sans-serif';
    for(const r of [100,200,300,400,500]){cx.beginPath();cx.arc(ox,oy,r*MV.s,0,7);cx.stroke();cx.fillText(r+' ly',ox+r*MV.s*.7+2,oy-r*MV.s*.7-2);}cx.setLineDash([]);}
  const lo=s2m(-40,H+40),hi=s2m(W+40,-40),vis=[];
  for(const k of SYSK){const q=SYS[k];if(q.x<lo[0]||q.x>hi[0]||q.y<lo[1]||q.y>hi[1])continue;vis.push(k);}
  if(lay.ter){cx.globalCompositeOperation='lighter';const rad=clamp(13*MV.s,12,64);
    for(const k of vis){if(!inhab(k))continue;const sp=glowSpr((FAC[OWN(k)]||{c:'#888'}).c,.42);if(sp){const [px,py]=m2s(SYS[k].x,SYS[k].y);cx.drawImage(sp,px-rad,py-rad,rad*2,rad*2);}}
    cx.globalCompositeOperation='source-over';}
  for(const k of vis){const q=SYS[k],[px,py]=m2s(q.x,q.y),pop=POP(k),own=OWN(k),ih=inhab(k),z=MV.s<.7?.85:MV.s>3?1.5:1;
    if(ih){const r=(pop>=5e9?4.6:pop>=1e9?3.8:pop>=1e8?3:pop>=1e7?2.4:1.9)*z,col=(FAC[own]||{c:'#888'}).c,sp=glowSpr(col,.9);
      if(sp&&MV.s>=.5){const gr=r*3.2;cx.drawImage(sp,px-gr,py-gr,gr*2,gr*2);}
      cx.fillStyle=col;cx.beginPath();cx.arc(px,py,r,0,7);cx.fill();cx.fillStyle='rgba(255,255,255,.85)';cx.beginPath();cx.arc(px,py,Math.max(.7,r*.35),0,7);cx.fill();}
    else{cx.globalAlpha=.55;cx.fillStyle=SPC[(q.sp||'G')[0]]||'#cfd8e8';cx.beginPath();cx.arc(px,py,1.1*z,0,7);cx.fill();cx.globalAlpha=1;}}
  const mark=(k,fn)=>{const [px,py]=m2s(SYS[k].x,SYS[k].y);if(px<-30||px>W+30||py<-30||py>H+30)return;fn(px,py);};
  // alcance de un salto (30 ly)
  if(lay.reach){const [lx,ly]=m2s(SYS[S.loc].x,SYS[S.loc].y),R=30*MV.s;cx.save();cx.beginPath();cx.arc(lx,ly,R,0,7);cx.fillStyle='rgba(90,200,220,.045)';cx.fill();cx.strokeStyle='rgba(110,220,240,.45)';cx.lineWidth=1;cx.setLineDash([5,5]);cx.lineDashOffset=-t*6;cx.stroke();cx.restore();
    if(R>40){cx.fillStyle='rgba(130,225,240,.75)';cx.font='10px sans-serif';cx.fillText('alcance de salto 30 ly',lx-34,ly-R-4);}}
  // ruta
  const sel=S.sel&&S.sel!==S.loc?S.sel:null,P=sel?planTrip(S.loc,sel,MV.via):null;
  if(P){const pts=P.hops.map(k=>m2s(SYS[k].x,SYS[k].y));
    cx.lineJoin='round';cx.lineCap='round';cx.strokeStyle='rgba(255,179,71,.22)';cx.lineWidth=7;cx.beginPath();pts.forEach(([x,y],i)=>i?cx.lineTo(x,y):cx.moveTo(x,y));cx.stroke();
    cx.strokeStyle=RT;cx.lineWidth=2;cx.setLineDash([8,6]);cx.lineDashOffset=-t*26;cx.beginPath();pts.forEach(([x,y],i)=>i?cx.lineTo(x,y):cx.moveTo(x,y));cx.stroke();cx.setLineDash([]);
    cx.font='bold 10px sans-serif';cx.textAlign='center';cx.textBaseline='middle';
    P.hops.forEach((k,i)=>{if(!i)return;const [x,y]=pts[i],isV=(MV.via||[]).includes(k);
      if(i<P.hops.length-1){cx.fillStyle='#0b1220';cx.strokeStyle=isV?'#7ee0ff':RT;cx.lineWidth=1.6;cx.beginPath();cx.arc(x,y,isV?6.5:5,0,7);cx.fill();cx.stroke();cx.fillStyle=INK;cx.fillText(String(i),x,y+.5);}
      if(P.jumps<=14){const [x0,y0]=pts[i-1],mx=(x0+x)/2,my=(y0+y)/2,len=Math.hypot(x-x0,y-y0);if(len>64){const lb=Math.round(hyp(P.hops[i-1],k))+' ly';cx.font='9px sans-serif';const w=cx.measureText(lb).width+6;cx.fillStyle='rgba(4,8,16,.75)';cx.fillRect(mx-w/2,my-14,w,12);cx.fillStyle=RT;cx.fillText(lb,mx,my-8);cx.font='bold 10px sans-serif';}}});
    cx.textAlign='left';cx.textBaseline='alphabetic';}
  S.contracts.forEach(c=>mark(c.sys,(px,py)=>{const act=c.id===S.active;cx.strokeStyle=act?BR:'rgba(230,237,245,.8)';cx.fillStyle=act?BR:'rgba(210,178,95,.15)';cx.lineWidth=1.5;cx.beginPath();cx.moveTo(px,py-9);cx.lineTo(px+6,py);cx.lineTo(px,py+9);cx.lineTo(px-6,py);cx.closePath();cx.fill();cx.stroke();}));
  mark(HUB(),(px,py)=>{cx.fillStyle=BR;cx.font='bold 15px sans-serif';cx.textAlign='center';cx.fillText('★',px,py-10);cx.textAlign='left';});
  mark(S.loc,(px,py)=>{const pu=Math.sin(t*3)*.5+.5;cx.strokeStyle=`rgba(210,178,95,${.9-.5*pu})`;cx.lineWidth=2;cx.beginPath();cx.arc(px,py,10+pu*7,0,7);cx.stroke();cx.strokeStyle=BR;cx.lineWidth=3;cx.beginPath();cx.arc(px,py,8,0,7);cx.stroke();
    cx.fillStyle=BR;cx.beginPath();cx.moveTo(px,py-4);cx.lineTo(px+3.5,py+3.5);cx.lineTo(px-3.5,py+3.5);cx.closePath();cx.fill();});
  if(MV.hov&&MV.hov!==S.sel)mark(MV.hov,(px,py)=>{cx.strokeStyle='rgba(230,237,245,.7)';cx.lineWidth=1;cx.beginPath();cx.arc(px,py,9,0,7);cx.stroke();});
  if(S.sel)mark(S.sel,(px,py)=>{const a=14+Math.sin(t*4)*1.5;cx.strokeStyle=INK;cx.lineWidth=1.8;cx.beginPath();for(const [dx,dy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){cx.moveTo(px+dx*a,py+dy*(a-6));cx.lineTo(px+dx*a,py+dy*a);cx.lineTo(px+dx*(a-6),py+dy*a);}cx.stroke();});
  // etiquetas
  const T=MV.s<.8?3:MV.s<3.5?2:MV.s<6?1:0,rects=[],lab=[];
  const imp=k=>{const pp=POP(k);return pp>=3e9?3:pp>=1e9?2:pp>=2e8?1:0;};
  const must=new Set([S.loc,S.sel,HUB(),...S.contracts.map(c=>c.sys),...(MV.via||[]),...(P&&P.jumps<=14?P.hops:[])]);
  for(const k of vis){if(!inhab(k)&&!must.has(k))continue;if(must.has(k)||imp(k)>=T)lab.push(k);}
  const rk=k=>(k===S.loc||k===S.sel||k===HUB())?20:must.has(k)?9:imp(k);lab.sort((a,b)=>rk(b)-rk(a));
  cx.font='600 11px "Public Sans",sans-serif';cx.textBaseline='middle';cx.lineJoin='round';
  const vip=new Set([S.loc,S.sel,HUB()]);
  for(const k of lab){const [px,py]=m2s(SYS[k].x,SYS[k].y),tx=SYS[k].n,w=cx.measureText(tx).width;
    const right=px+w+12<W,x0=right?px+8:px-8-w,r=[x0-2,py-7,x0+w+2,py+7];
    if(!vip.has(k)&&rects.some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1]))continue;rects.push(r);
    cx.textAlign='left';cx.strokeStyle='rgba(4,8,16,.9)';cx.lineWidth=3;cx.strokeText(tx,x0,py);cx.fillStyle=k===S.sel||k===S.loc?'#fff':INK;cx.fillText(tx,x0,py);}
  cx.textAlign='left';cx.textBaseline='alphabetic';
}
function centerMap(k){const q=SYS[k];MV.cx=q.x;MV.cy=q.y;mapRedraw();}
function mapZoom(f,px,py){const a=px==null?MV.W/2:px,b=py==null?MV.H/2:py,[mx,my]=s2m(a,b);MV.s=clamp(MV.s*f,.28,14);const [nx,ny]=s2m(a,b);MV.cx+=mx-nx;MV.cy+=my-ny;mapRedraw();}
function bindMap(){
  const c=$('#mcv');if(!c)return;const ptr=new Map();let moved=0,pin=null;
  const rel=e=>{const r=c.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
  const tip=$('#mtip');
  c.addEventListener('pointerdown',e=>{if(c.setPointerCapture)c.setPointerCapture(e.pointerId);ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;if(tip)tip.style.display='none';if(ptr.size===2){const [a,b]=[...ptr.values()];pin=Math.hypot(a.x-b.x,a.y-b.y);}});
  c.addEventListener('pointermove',e=>{
    if(!ptr.has(e.pointerId)){if(e.pointerType==='mouse'&&MV){const [px,py]=rel(e),h=mapHit(px,py);if(h!==MV.hov){MV.hov=h;c.style.cursor=h?'pointer':'grab';}
        if(tip){if(h){const o=OWN(h),f=o&&inhab(h)?FAC[o].n:'Sin población',d=Math.round(hyp(S.loc,h));tip.innerHTML=`<b>${esc(SYS[h].n)}</b><br>${esc(f)} · ${popFmt(POP(h))}<br>${h===S.loc?'Tu posición':d+' ly de tu posición'}`;tip.style.display='block';tip.style.left=Math.min(px+14,MV.W-170)+'px';tip.style.top=Math.max(4,py-10)+'px';}else tip.style.display='none';}}return;}
    const o=ptr.get(e.pointerId),n={x:e.clientX,y:e.clientY};
    if(ptr.size===1){const dx=n.x-o.x,dy=n.y-o.y;moved+=Math.abs(dx)+Math.abs(dy);if(moved>8){MV.cx-=dx/MV.s;MV.cy+=dy/MV.s;mapRedraw();}}
    else if(ptr.size===2){ptr.set(e.pointerId,n);const [a,b]=[...ptr.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pin){const r=c.getBoundingClientRect();mapZoom(d/pin,(a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top);}pin=d;moved=99;return;}
    ptr.set(e.pointerId,n);});
  c.addEventListener('pointerleave',()=>{if(tip)tip.style.display='none';if(MV)MV.hov=null;});
  const up=e=>{const was=ptr.size===1&&moved<=8&&ptr.has(e.pointerId);ptr.delete(e.pointerId);if(ptr.size<2)pin=null;
    if(was){const [px,py]=rel(e),best=mapHit(px,py);if(best)mapTap(best);}};
  c.addEventListener('pointerup',up);c.addEventListener('pointercancel',e=>{ptr.delete(e.pointerId);pin=null;});
  c.addEventListener('wheel',e=>{e.preventDefault();const [px,py]=rel(e);mapZoom(e.deltaY<0?1.15:.87,px,py);},{passive:false});
  mapLoop();
}
function mapTap(k){
  MV.via=MV.via||[];
  if(MV.wpm){
    if(S.sel===S.loc||!S.sel){S.sel=k;MV.via=[];refreshMap();return;}
    if(k===S.loc||k===S.sel)return toast('Elige un sistema distinto del origen y del destino.');
    const i=MV.via.indexOf(k);if(i>=0)MV.via.splice(i,1);else{MV.via.push(k);if(!planTrip(S.loc,S.sel,MV.via)){MV.via.pop();return toast('Esa parada no tiene ruta de salto.');}}
    refreshMap();return;}
  if(k===S.sel&&k!==S.loc)return ACT.mtrip();
  S.sel=k;MV.via=[];refreshMap();
}
function refreshMap(){const i=$('#minfo');if(i)i.innerHTML=mapInfo();mapRedraw();}
function popFmt(p){return p>=1e9?(p/1e9).toFixed(1).replace('.',',')+' mil millones':p>=1e6?Math.round(p/1e6).toLocaleString(window.__loc||'es-ES')+' millones':p>=1e3?Math.round(p/1e3).toLocaleString(window.__loc||'es-ES')+' mil':p>0?String(Math.round(p)):'sin población';}
function viewMap(){
  if(!S.sel||!SYS[S.sel])S.sel=S.loc;if(!MV)mapInit();
  const act=S.contracts.find(c=>c.id===S.active),counts={};SYSK.forEach(k=>{if(inhab(k)){const o=OWN(k);counts[o]=(counts[o]||0)+1;}});
  const legend=Object.entries(counts).filter(([,n])=>n>=12).sort((a,b)=>b[1]-a[1]).map(([k])=>`<span class="chip chip-fac">${typeof LOGOS!=='undefined'&&LOGOS[k]?facEmblem(k,18):`<i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${FAC[k].c};margin-right:4px"></i>`}${FAC[k].n}</span>`).join('');
  return `<h2>Mapa estelar</h2><p class="sub">${SYSK.length.toLocaleString(window.__loc||'es-ES')} sistemas de la Esfera Interior y la Periferia (${dateStr()}). Arrastra y pellizca (o rueda del ratón) para moverte. Toca un sistema para trazar la ruta; tócalo otra vez para saltar hasta allí. Con «Añadir parada» fijas escalas intermedias. Anillo dorado: tu posición · ★ centro mercenario · ◇ contratos · círculo celeste: alcance de un salto.</p>
  <label class="l" style="margin-top:4px">Buscar <input type="text" id="msearch" data-inp="msearch" placeholder="Nombre del sistema" autocomplete="off" style="flex:1"></label><div id="mres"></div>
  <div class="mapw" style="margin-top:8px"><canvas id="mcv" aria-label="Mapa estelar"></canvas><div id="mtip" style="display:none;position:absolute;pointer-events:none;background:rgba(6,10,20,.92);color:#e6edf5;border:1px solid #35506d;border-radius:6px;padding:5px 8px;font-size:12px;line-height:1.35;width:160px;z-index:3"></div><div class="zoom"><button data-act="mzin" aria-label="Acercar">+</button><button data-act="mzout" aria-label="Alejar">−</button><button data-act="mctr" aria-label="Mi posición">◎</button><button data-act="mall" aria-label="Ver todo">⤢</button></div></div>
  <div class="btns" style="margin:8px 0"><button class="btn sm" data-act="mpick" data-s="${S.loc}">Mi posición</button><button class="btn sm" data-act="mpick" data-s="${HUB()}">★ ${esc(SYS[HUB()].n)}</button><button class="btn sm" data-act="mpick" data-s="terra">Terra</button>${act?`<button class="btn sm" data-act="mpick" data-s="${act.sys}">Contrato</button>`:''}</div>
  <div style="margin:6px 0"><span class="sub">Capas:</span> ${[['ter','Territorios'],['reach','Alcance'],['grid','Anillos'],['war','Frentes']].map(([k,n])=>`<button class="btn sm ${MV.lay[k]?'pri':''}" data-act="mlay" data-k="${k}" style="margin:2px 4px 0 0">${n}</button>`).join('')}</div><div style="margin:6px 0">${legend}${MV.lay.war?frLegend():''}</div><div id="minfo">${mapInfo()}</div>${shipCard()}`;
}
function mapInfo(){
  const id=S.sel||S.loc,q=SYS[id],o=OWN(id),f=o?FAC[o]:null,ds=DROPS[S.ds],here=id===S.loc,ih=inhab(id),nC=S.contracts.filter(c=>c.sys===id).length,via=(MV&&MV.via)||[];
  const st=stBits(id),stt=st===3?'cénit y nadir':st===1?'cénit':st===2?'nadir':'ninguna';
  let h=`<div class="card"><div class="rowh"><h3>${esc(q.n)}</h3>${f&&ih?`<span class="chip chip-fac" style="border-color:${f.c}">${typeof LOGOS!=='undefined'&&LOGOS[o]?facEmblem(o,22):''}${f.n}</span>`:'<span class="chip">Sin población</span>'}</div>
  <div class="sub">Población ${popFmt(POP(id))} · estrella ${q.sp} · recarga ${rcOf(id)} h · estaciones: ${stt}</div>
  <div class="sub">Del punto de salto al planeta: ${(trOf(id)/Math.sqrt(ds.g)).toFixed(1)} días con tu ${ds.n}${ih?'':' (estimado)'}</div>
  ${id===HUB()?`<div class="sub ok">★ Centro mercenario: sede de la ${mrbName()}.</div>`:''}
  ${sysCtxHTML(id)}
  ${nC?`<div class="sub">Contratos aquí: ${nC}</div>`:''}`;
  if(here)h+='<div class="sub ok" style="margin-top:6px">Tu compañía está aquí.</div>';
  else{const P=planTrip(S.loc,id,via);
    if(!P)h+='<div class="sub bad" style="margin-top:6px">Sin ruta: no hay una cadena de saltos de 30 ly o menos hasta este sistema.</div>';
    else{const legs=P.hops.slice(1).map((k,i)=>{const a=P.hops[i],last=i===P.jumps-1,isV=via.includes(k);return `<tr><td>${i+1}</td><td>${esc(SYS[a].n)} → ${esc(SYS[k].n)}${isV?' <span class="chip">parada</span>':''}</td><td>${Math.round(hyp(a,k))} ly</td><td>${last?'—':P.stops[i].toFixed(1)+' d'}</td></tr>`;}).join('');
      h+=`<div style="margin-top:8px"><b>Ruta de salto</b> <span class="sub">(${P.jumps} salto${P.jumps>1?'s':''}, cada uno de 30 ly o menos)</span></div>
      <div style="max-height:170px;overflow:auto;margin-top:4px"><table><tr><td></td><td class="sub">Tramo</td><td class="sub">Dist.</td><td class="sub">Recarga</td></tr>${legs}</table></div>
      ${via.length?`<div style="margin-top:6px"><span class="sub">Paradas:</span> ${via.map((k,i)=>`<button class="btn sm" data-act="mvx" data-i="${i}" style="margin:2px 4px 0 0">${i+1}. ${esc(SYS[k].n)} ✕</button>`).join('')}</div>`:''}
      <table style="margin-top:8px"><tr><td>Longitud de la ruta</td><td>${Math.round(P.D)} ly (recta: ${Math.round(P.straight)})</td></tr><tr><td>Tiempo estimado</td><td>${P.days} días</td></tr><tr><td>Pasaje</td><td>${P.fee?fmt(P.fee)+' C':'incluido (JumpShip propio)'}</td></tr><tr><td>Combustible</td><td>${fmt(P.fuel)} C</td></tr><tr><td><b>Total</b></td><td><b>${fmt(P.cost)} C</b></td></tr>${trAdv(S.sel,P)?`<tr><td>Lo paga el contratante</td><td><b class="ok">−${fmt(trAdv(S.sel,P))} C</b> (se abona al llegar)</td></tr>`:''}</table>
      <div class="btns"><button class="btn pri" data-act="mtrip">Saltar hasta ${esc(q.n)}${P.jumps>1?' ('+P.jumps+' saltos)':''}</button>${P.jumps>1?`<button class="btn" data-act="mhop">Solo el 1.er salto → ${esc(SYS[P.hops[1]].n)}</button>`:''}</div>`;}
    h+=`<div class="btns" style="margin-top:6px"><button class="btn sm ${MV&&MV.wpm?'pri':''}" data-act="mwp">${MV&&MV.wpm?'Tocando paradas: pulsa para terminar':'+ Añadir parada intermedia'}</button>${via.length?'<button class="btn sm" data-act="mvclr">Quitar paradas</button>':''}</div>`;}
  return h+'</div>';
}
function shipCard(){
  const ds=DROPS[S.ds],js=jumpKeys().length?JUMPS[jumpKeys()[0]]:null;
  return `<div class="card"><h3>Tus naves</h3><div class="sub"><b>${ds.n}</b> (DropShip): ${ds.t} t · ${ds.bays} bahías de mechs · ${ds.cargo} t de carga · empuje ${ds.g}/${ds.gm} g · tripulación ${ds.crew}</div>
  ${(S.fleet||[]).map(k=>`<div class="sub"><b>${DROPS[k].n}</b> (DropShip auxiliar): ${DROPS[k].bays} bahías · ${DROPS[k].cargo} t de carga</div>`).join('')}<div class="sub">Capacidad total de la flota: <b>${fleetBays()} mechs</b> en ${fleetKeys().length} DropShip${fleetKeys().length>1?'s':''}. ${TX('Cazas','Fighters','Jäger')}: <b>${fleetFtr()}</b>${js?` (${TX('JumpShips','JumpShips','JumpShips')}: ${jumpKeys().reduce((a,k)=>a+JUMPS[k].ftr,0)})`:''}.</div>
  <div class="sub">${js?`${jumpKeys().length>1?'JumpShips propios':'JumpShip propio'}: <b>${jumpKeys().map(k=>JUMPS[k].n).join(', ')}</b> (${jumpCol()} collar${jumpCol()>1?'es':''} en total).`:'Sin JumpShip propio: contratas pasaje comercial en cada trayecto.'}</div>
  <div class="sub">Mantenimiento mensual de las naves: ${fmt(shipMonthly())} C</div><div class="btns"><button class="btn sm" data-act="yard">Astillero</button></div></div>`;
}
/* al subir de nave la anterior pasa a la flota auxiliar si hay hueco; si no, se entrega a cambio por el 50 % */
const dsUpKeeps=()=>fleetKeys().length<fleetCap();
const dsUpPrice=k=>DROPS[k].c-(dsUpKeeps()?0:Math.round(DROPS[S.ds].c*.5));
function shipyardModal(){
  const cur=DROPS[S.ds];
  modal(`<h3>Astillero</h3><div class="sub">Precios estimados (no oficiales). Al comprar un DropShip mayor, el actual pasa a la flota auxiliar; solo si no hay hueco (collares) se entrega a cambio por el 50 % de su valor.</div>
  <h3 style="margin-top:12px">DropShips</h3>${Object.entries(DROPS).map(([k,d])=>`<div class="card rowh"><div><b>${d.n}</b><div class="sub">${d.t} t · ${d.bays} mechs · ${d.cargo} t · ${d.g}/${d.gm} g · valor ${fmt(d.c)} C</div></div>${k===S.ds?'<span class="chip">Actual</span>':`<button class="btn sm pri" data-act="buyds" data-k="${k}">${fmt(dsUpPrice(k))} C</button>`}</div>`).join('')}
  <h3>Flota auxiliar</h3><div class="sub">Compra DropShips adicionales para llevar más mechs: sus bahías se suman. Con JumpShip propio, cada DropShip ocupa un collar (${fleetKeys().length}/${fleetCap()} ocupados). Sin JumpShip propio, la flota admite hasta ${FLEETMAX} naves y el pasaje comercial se paga por nave. El convoy viaja al empuje de la nave más lenta.</div>
  ${(S.fleet||[]).map((k,i)=>`<div class="card rowh"><div><b>${DROPS[k].n}</b> <span class="sub">auxiliar · ${DROPS[k].bays} mechs</span></div><button class="btn sm" data-act="sellxds" data-i="${i}">Vender ${fmt(Math.round(DROPS[k].c*.5))} C</button></div>`).join('')}
  ${Object.entries(DROPS).map(([k,d])=>`<div class="card rowh"><div><b>${d.n}</b> <span class="sub">+${d.bays} bahías · ${fmt(d.c)} C</span></div><button class="btn sm pri" data-act="buyxds" data-k="${k}" ${d.c>S.cb||fleetKeys().length>=fleetCap()?'disabled':''}>${fmt(d.c)} C</button></div>`).join('')}
  <h3>JumpShips</h3><div class="sub">${TX('Puedes tener varios JumpShips: sus collares y bahías de cazas se suman. Más collares permiten más DropShips en el convoy.','You can own several JumpShips: their collars and fighter bays add up. More collars allow more DropShips in the convoy.','Du kannst mehrere JumpShips besitzen: Kragen und Jägerbuchten addieren sich.')} (${jumpKeys().length} · ${jumpCol()} collar${jumpCol()!==1?'es':''})</div>
  ${jumpKeys().map((k,i)=>`<div class="card rowh"><div><b>${JUMPS[k].n}</b> <span class="sub">${i?TX('adicional','additional','zusätzlich'):TX('principal','main','Haupt')} · ${JUMPS[k].col} collar${JUMPS[k].col>1?'es':''} · ${JUMPS[k].ftr} ${TX('cazas','fighters','Jäger')}</span></div><button class="btn sm" data-act="selljs" data-i="${i}">${TX('Vender','Sell','Verkaufen')} ${fmt(Math.round(JUMPS[k].c*.5))} C</button></div>`).join('')}
  ${Object.entries(JUMPS).map(([k,j])=>`<div class="card rowh"><div><b>${j.n}</b><div class="sub">${fmt(j.t)} t · ${j.col} collar${j.col>1?'es':''} · ${j.ftr} ${TX('cazas','fighters','Jäger')} · valor ${fmt(j.c)} C</div></div><button class="btn sm pri" data-act="buyjs" data-k="${k}" ${j.c>S.cb?'disabled':''}>${S.js?TX('Comprar otro','Buy another','Weiteres kaufen'):TX('Comprar','Buy','Kaufen')} ${fmt(j.c)} C</button></div>`).join('')}
  <div class="btns last"><button class="btn" data-act="close">Cerrar</button></div>`);
}
function travelModal(){
  const dest=TR.dest,P=planTrip(S.loc,dest,TR.via),ds=DROPS[S.ds],here=S.mechs.filter(m=>m.sys===S.loc&&!m.gar);
  const n=TR.ids.size,over=n>fleetBays(),adv=trAdv(dest,P),poor=P.cost-adv>S.cb;
  modal(`<h3>Viaje a ${esc(SYS[dest].n)}</h3><div class="sub">${P.jumps} salto(s)${(TR.via||[]).length?' con '+TR.via.length+' parada(s) intermedia(s)':''} · ~${P.days} días · ${fmt(P.cost)} C (pasaje ${fmt(P.fee)} + combustible ${fmt(P.fuel)}).${adv?` <b class="ok">El contratante paga ${fmt(adv)} C.</b>`:''}</div>
  <div class="sub ${over?'bad':''}" style="margin:6px 0">Mechs a bordo: <b>${n}/${fleetBays()}</b>. Los que no subas se quedan en el hangar de ${esc(SYS[S.loc].n)}.</div>
  ${here.map(m=>{const w=S.warriors.find(x=>x.id===m.pilot);return `<label class="card rowh" style="align-items:center"><span><b>${esc(mechName(m))}</b><div class="sub">${w?esc(w.name):'sin piloto'} · ${pct(stHp(m.st,m.key))}</div></span><input type="checkbox" data-act="tb" data-id="${m.id}" data-chg="1" ${TR.ids.has(m.id)?'checked':''} ${(pcMech()&&pcMech().id===m.id)?'disabled':''}></label>`;}).join('')||'<div class="sub">No hay mechs tuyos aquí.</div>'}
  <div class="sub">Durante el trayecto pueden surgir encuentros: piratas, tormentas solares o tasas.${poor?' <b class="bad">No tienes fondos suficientes.</b>':''}</div>
  <div class="btns last"><button class="btn pri" data-act="tgo" ${over||poor?'disabled':''}>Zarpar</button><button class="btn" data-act="close">Cancelar</button></div>`);
}
function deployModal(){
  const c=S.contracts.find(x=>x.id===S.active),mt=MTYPES.find(t=>t.id===c.types[c.done]);
  const mine=S.mechs.filter(m=>m.pilot&&m.sys===S.loc);
  modal(`<h3>Desplegar: ${mt.n}</h3><div class="sub">Elige hasta 6 mechs. El enemigo se ajusta a tu fuerza (${DIFF[c.df].n}).</div>
  ${mine.map(m=>{const w=S.warriors.find(x=>x.id===m.pilot),on=DEP.has(m.id);return `<div class="card rowh"><div><b>${mechName(m)}</b><div class="sub">${esc(w.name)} · ${pct(stHp(m.st,m.key))}${w.w?' · '+w.w+' her.':''}</div></div><button class="btn sm ${on?'pri':''}" data-act="dep" data-id="${m.id}">${on?'Desplegado':'Reserva'}</button></div>`;}).join('')}
  ${supDeployH()}${c.foe==='clan'?zellCard(c):''}<div class="btns last"><button class="btn pri" data-act="go">Comenzar misión</button><button class="btn" data-act="close">Cancelar</button></div>`);
}
Object.assign(ACT,{
  new(d){const n=($('#cname')||{}).value||'',e=($('#era')||{}).value||'3025';startCampaign(d.k,n.trim(),null,e);},
  build(){BUILD={name:(($('#cname')||{}).value||'').trim()||'Los Lobos Grises',cb:18000000,picks:[],era:($('#era')||{}).value||'3025'};buildView();},
  bgo(){if(!BUILD.picks.length)return;const left=BUILD.cb-BUILD.picks.reduce((a,k)=>a+MECHS[k].c,0),b=BUILD;BUILD=null;startCampaign(null,b.name,{mechs:b.picks,cb:left},b.era);},
  buy(d){const e=S.market[d.i];if(e.price>S.cb)return toast('Fondos insuficientes.');e.m.sys=S.loc;S.cb-=e.price;S.mechs.push(e.m);S.market.splice(d.i,1);jlog(`Compras ${mechName(e.m)} por ${fmt(e.price)} C en ${SYS[S.loc].n}.`);save();hubView();},
  repall(){doRepair(S.mechs.filter(m=>m.sys===S.loc).map(m=>m.id));},
  acceptc(d){const c=S.contracts.find(x=>x.id==d.id);S.active=c.id;c.due=S.day+dueDays(c);jlog(`Aceptas un contrato de ${c.emp} en ${SYS[c.sys].n}.`);save();hubView();},
  newc(){genContracts();addDays(S.loc===HUB()?0:3);save();hubView();topBar();},
  deploy(){const c=S.contracts.find(x=>x.id===S.active);if(!c)return;
    if(S.loc!==c.sys)return toast(`El contrato está en ${SYS[c.sys].n}. Viaja hasta allí desde el mapa.`);
    if(S.day>c.due&&!(S.gdu&&S.gdu.cid===c.id)){S.contracts=S.contracts.filter(x=>x!==c);S.active=null;S.rep=Math.max(0,S.rep-5);save();hubView();return toast('El plazo del contrato ha vencido y se rescinde.');}
    const ready=S.mechs.filter(m=>m.pilot&&m.sys===S.loc&&!m.wreck);if(!ready.length)return toast('Necesitas mechs con piloto en este sistema.');
    {const pm=pcMech();if(!pm||!ready.includes(pm))return toast('Tu mech de comandante debe estar en este sistema y listo para combatir.');const o=[pm,...ready.filter(m=>m!==pm)];window.DEP=new Set(o.slice(0,4).map(m=>m.id));}window.ZELL=true;supInit();deployModal();},
  msel(d,el){S.sel=el.value;refreshMap();},
  mzin(){mapZoom(1.3);},mzout(){mapZoom(.77);},mctr(){centerMap(S.loc);},
  mgoto(d){S.sel=d.s;TAB='mp';hubView();},
  mtrip(){const ds=DROPS[S.ds],here=S.mechs.filter(m=>m.sys===S.loc&&!m.gar).sort((a,b)=>rating(b.key)-rating(a.key));
    {const pm=pcMech(),o=pm&&here.includes(pm)?[pm,...here.filter(m=>m!==pm)]:here;TR={dest:S.sel,via:(MV&&MV.via)||[],ids:new Set(o.slice(0,fleetBays()).map(m=>m.id))};}travelModal();},
  tb(d,el){const id=+d.id;const pm=pcMech();if(pm&&pm.id===id&&!el.checked){toast('Tu mech de comandante siempre viaja contigo.');TR.ids.add(id);travelModal();return;}if(el.checked)TR.ids.add(id);else TR.ids.delete(id);travelModal();},
  tgo(){const dest=TR.dest,P=planTrip(S.loc,dest),ds=DROPS[S.ds];if(TR.ids.size>fleetBays()||P.cost-trAdv(dest,P)>S.cb)return;
    const ev=doTravel(dest,[...TR.ids]);
    modal(`<h2>Diario de viaje</h2>${reportHTML(ev)}<div class="btns last"><button class="btn pri" data-act="rtrip">Continuar ▶</button></div>`,true);},
  rtrip(){closeModal();hubView();},
  yard(){shipyardModal();},
  buyxds(d){const n=DROPS[d.k];if(!n)return;if(fleetKeys().length>=fleetCap())return toast('No hay collar ni hueco para otro DropShip.');if(n.c>S.cb)return toast('Fondos insuficientes.');S.cb-=n.c;S.fleet=S.fleet||[];S.fleet.push(d.k);jlog(`Compras un DropShip ${n.n} auxiliar por ${fmt(n.c)} C. Capacidad de la flota: ${fleetBays()} mechs.`);save();shipyardModal();topBar();},
  sellxds(d){const k=(S.fleet||[])[+d.i];if(!k)return;const v=Math.round(DROPS[k].c*.5);S.fleet.splice(+d.i,1);S.cb+=v;jlog(`Vendes un DropShip ${DROPS[k].n} auxiliar por ${fmt(v)} C.`);save();shipyardModal();topBar();},
  buyds(d){const cur=DROPS[S.ds],n=DROPS[d.k],keep=dsUpKeeps(),net=dsUpPrice(d.k);if(!n||d.k===S.ds)return;if(net>S.cb)return toast('Fondos insuficientes.');S.cb-=net;if(keep){S.fleet=S.fleet||[];S.fleet.push(S.ds);}S.ds=d.k;jlog(keep?`Compras un DropShip ${n.n} como nave principal por ${fmt(net)} C. El ${cur.n} pasa a la flota auxiliar.`:`Cambias tu DropShip ${cur.n} por un ${n.n} (no hay hueco en la flota para conservarlo).`);save();closeModal();hubView();},
  buyjs(d){const n=JUMPS[d.k];if(!n)return;if(!S.js&&fleetKeys().length>n.col)return toast('Ese JumpShip solo tiene '+n.col+' collar'+(n.col>1?'es':'')+' y tu flota tiene '+fleetKeys().length+' DropShips. Vende alguna nave auxiliar o compra uno mayor.');if(n.c>S.cb)return toast('Fondos insuficientes.');S.cb-=n.c;if(S.js){S.jfleet=S.jfleet||[];S.jfleet.push(d.k);}else S.js=d.k;jlog(`Adquieres un JumpShip ${n.n}${jumpKeys().length>1?' adicional':''} por ${fmt(n.c)} C. Collares: ${jumpCol()}.`);save();shipyardModal();topBar();},
  selljs(d){const L=jumpKeys(),i=+d.i,k=L[i];if(!k)return;if(jumpCol()-JUMPS[k].col<fleetKeys().length&&L.length>1)return toast('Sin ese JumpShip no hay collares para todos tus DropShips ('+fleetKeys().length+'). Vende antes alguna nave auxiliar.');const v=Math.round(JUMPS[k].c*.5);L.splice(i,1);S.js=L[0]||null;S.jfleet=L.slice(1);S.cb+=v;jlog(`Vendes un JumpShip ${JUMPS[k].n} por ${fmt(v)} C.`);save();shipyardModal();topBar();}
});

Object.assign(ACT,{
  new(d){MV=null;const n=($('#cname')||{}).value||'',e=($('#era')||{}).value||'3025';startCampaign(d.k,n.trim(),null,e);},
  bgo(){if(!BUILD.picks.length)return;MV=null;const left=BUILD.cb-BUILD.picks.reduce((a,k)=>a+MECHS[k].c,0),b=BUILD;BUILD=null;startCampaign(null,b.name,{mechs:b.picks,cb:left},b.era);},
  cont(){MV=null;S=loadSave();B=null;TAB='co';show();},
  acceptc(d){const c=S.contracts.find(x=>x.id==d.id);if(!c)return;
    const why=reqOk(c);if(why)return toast(why+'.');
    const bond=bondFor(c);if(bond>0&&bond>S.cb)return toast(`La Junta exige una fianza de ${fmt(bond)} C y no tienes fondos suficientes.`);
    const P=c.sys===S.loc?null:planTrip(S.loc,c.sys);if(c.sys!==S.loc&&!P)return toast('No hay ruta de salto hasta ese sistema.');
    S.cb-=bond;c.bond=bond;S.active=c.id;c.due=S.day+dueDays(c);
    jlog(`Aceptas un contrato de ${c.emp} en ${SYS[c.sys].n} (fianza ${fmt(bond)} C).`);save();hubView();},
  cancelc(){const c=S.contracts.find(x=>x.id===S.active);if(!c)return;const back=(c.done===0&&c.bond)?Math.round(c.bond*.5):0;
    S.cb+=back;const fn=breachContract(c);S.contracts=S.contracts.filter(x=>x!==c);S.active=null;S.rep=Math.max(0,S.rep-5);S.mrb.bad++;mrbSync();if(!S.contracts.length)genContracts();save();hubView();
    if(fn)return toast(`Ruptura de contrato: la Junta te impone una multa de ${fmt(fn)} C y no podrás contratar durante 30 días.`);
    toast(c.bond?`Rescindes el contrato. La Junta ${back?'te devuelve la mitad de la fianza ('+fmt(back)+' C)':'retiene tu fianza de '+fmt(c.bond)+' C'}.`:'Contrato rescindido.');},
  deploy(){const c=S.contracts.find(x=>x.id===S.active);if(!c)return;
    if(S.loc!==c.sys)return toast(`El contrato está en ${SYS[c.sys].n}. Viaja hasta allí desde el mapa.`);
    if(S.day>c.due&&!(S.gdu&&S.gdu.cid===c.id)){breachContract(c);S.contracts=S.contracts.filter(x=>x!==c);S.active=null;S.rep=Math.max(0,S.rep-5);S.mrb.bad++;mrbSync();save();hubView();return toast('El plazo del contrato ha vencido: se rescinde y la Junta retiene tu fianza.');}
    const ready=S.mechs.filter(m=>m.pilot&&m.sys===S.loc&&!m.wreck);if(!ready.length)return toast('Necesitas mechs con piloto en este sistema.');
    {const pm=pcMech();if(!pm||!ready.includes(pm))return toast('Tu mech de comandante debe estar en este sistema y listo para combatir.');const o=[pm,...ready.filter(m=>m!==pm)];window.DEP=new Set(o.slice(0,4).map(m=>m.id));}window.ZELL=true;supInit();deployModal();},
  mzin(){mapZoom(1.35);},mzout(){mapZoom(.74);},
  mctr(){MV.s=Math.max(MV.s,1.3);centerMap(S.loc);},
  mall(){MV.s=Math.max(.28,(MV.W||340)/1150);MV.cx=0;MV.cy=60;mapRedraw();},
  mpick(d){MV.via=[];S.sel=d.s;MV.s=Math.max(MV.s,1.1);centerMap(d.s);refreshMap();const i=$('#msearch');if(i)i.value='';const b=$('#mres');if(b)b.innerHTML='';},
  msearch(d,el){const box=$('#mres');if(!box)return;const norm=x=>x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''),q=norm(el.value.trim());
    if(q.length<2){box.innerHTML='';return;}
    const m=SYSK.filter(k=>norm(SYS[k].n).includes(q)).sort((a,b)=>(norm(SYS[b].n).startsWith(q)-norm(SYS[a].n).startsWith(q))||(POP(b)-POP(a))).slice(0,8);
    box.innerHTML=m.map(k=>`<button class="btn sm" data-act="mpick" data-s="${k}" style="margin:3px 4px 0 0">${esc(SYS[k].n)}${inhab(k)?' · '+FAC[OWN(k)].n:''}</button>`).join('')||'<div class="sub">Sin resultados.</div>';},
  mlay(d){MV.lay[d.k]=!MV.lay[d.k];$('#view').innerHTML=viewMap();mapSize();mapDraw();bindMap();},
  mwp(){MV.wpm=!MV.wpm;refreshMap();},
  mvx(d){MV.via.splice(+d.i,1);refreshMap();},
  mvclr(){MV.via=[];refreshMap();},
  mhop(){const P=S.sel&&planTrip(S.loc,S.sel,MV.via);if(!P||P.jumps<2)return;const ds=DROPS[S.ds],here=S.mechs.filter(m=>m.sys===S.loc&&!m.gar).sort((a,b)=>rating(b.key)-rating(a.key)),pm=pcMech(),o=pm&&here.includes(pm)?[pm,...here.filter(m=>m!==pm)]:here;TR={dest:P.hops[1],via:[],ids:new Set(o.slice(0,fleetBays()).map(m=>m.id))};travelModal();},
  mtrip(){if(!S.sel||S.sel===S.loc)return;const P=planTrip(S.loc,S.sel,MV&&MV.via);if(!P)return toast('No hay ruta de salto hasta ese sistema.');
    const ds=DROPS[S.ds],here=S.mechs.filter(m=>m.sys===S.loc&&!m.gar).sort((a,b)=>rating(b.key)-rating(a.key));
    {const pm=pcMech(),o=pm&&here.includes(pm)?[pm,...here.filter(m=>m!==pm)]:here;TR={dest:S.sel,via:(MV&&MV.via)||[],ids:new Set(o.slice(0,fleetBays()).map(m=>m.id))};}travelModal();},
  tgo(){const dest=TR.dest,P=planTrip(S.loc,dest),ds=DROPS[S.ds];if(!P||TR.ids.size>fleetBays()||P.cost-trAdv(dest,P)>S.cb)return;
    const ev=doTravel(dest,[...TR.ids]);
    modal(`<h2>Diario de viaje</h2>${reportHTML(ev)}<div class="btns last"><button class="btn pri" data-act="rtrip">Continuar ▶</button></div>`,true);},
  rtrip(){closeModal();MV=null;hubView();},
  mrbrev(){if(S.loc!==HUB())return;if(S.cb<20000)return toast('Fondos insuficientes.');S.cb-=20000;const m=S.mrb;m.rel=S.rep;m.exp=expLevel();m.rev=S.day;jlog(`Revisión de la Junta: ${EXPN[m.exp]}, fiabilidad ${relLetter(m.rel)}.`);save();hubView();
    toast(`La Junta actualiza tu calificación: ${EXPN[m.exp]}, fiabilidad ${relLetter(m.rel)}.`);},
  credits(){modal(`<h3>Créditos y licencias</h3><p class="sub"><b>Sistemas estelares:</b> posición, tipo de estrella, afiliación en 3025 y 3050, población y estaciones de recarga proceden de MegaMek Data © The MegaMek Team, licencia CC BY-NC-SA 4.0 (datos adaptados y simplificados). Uso no comercial; las adaptaciones se comparten con la misma licencia. Origen primario: BattleTechWiki (Sarna.net) y publicaciones oficiales.</p><p class="sub"><b>Naves:</b> datos de BattleTechWiki (Sarna.net); los precios son estimaciones propias.</p><p class="sub">Proyecto de aficionado, no oficial. MechWarrior, BattleMech y BattleTech son marcas de sus propietarios. Este proyecto no está respaldado por ellos.</p><div class="btns last"><button class="btn pri" data-act="close">Cerrar</button></div>`);}
});
document.addEventListener('input',e=>{const el=e.target;if(el&&el.dataset&&el.dataset.inp&&ACT[el.dataset.inp])ACT[el.dataset.inp](el.dataset,el);});
window.addEventListener('resize',()=>{if(typeof TAB!=='undefined'&&TAB==='mp'&&MV&&mapSize())mapDraw();});

