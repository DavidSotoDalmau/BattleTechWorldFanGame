/* ====== INCURSIONES EN LA CIUDAD (ground game) ====== */
/* Con cierta probabilidad, la ciudad donde estás sufre una incursión pirata o una ofensiva de otra Casa. Cruzas un mapa urbano aleatorio a pie (con patrullas enemigas) hasta el hangar, tu DropShip o el centro de control; según cuál alcances, combates con tus mechs, tu lanza o tus tropas CityTech. */
const RW=26,RH=17;
let RC=null;
const RDIRS=[[1,0],[-1,0],[0,1],[0,-1]];
const RKN={hg:'Hangar',ds:'DropShip',cc:'Centro de control'};
const RKD={hg:'Pilotas tus mechs en tierra (hasta 2).',ds:'Despliegas tu lanza completa (hasta 4 mechs).',cc:'Desplegas tus tropas CityTech (hasta 4).'};
const RKC={hg:'#d2b25f',ds:'#5d9be0',cc:'#b07ad6'};
const rcPass=(g,x,y)=>x>=0&&y>=0&&x<RW&&y<RH&&(g[y][x]===0||g[y][x]===2||g[y][x]===4);
function rcBfs(g,sx,sy){
  const d=Array.from({length:RH},()=>Array(RW).fill(-1)),pv=Array.from({length:RH},()=>Array(RW).fill(null)),q=[[sx,sy]];d[sy][sx]=0;
  for(let i=0;i<q.length;i++){const [x,y]=q[i];for(const [dx,dy] of RDIRS){const a=x+dx,b=y+dy;if(rcPass(g,a,b)&&d[b][a]<0){d[b][a]=d[y][x]+1;pv[b][a]=[x,y];q.push([a,b]);}}}
  return {d,pv};
}
function rcGen(df,kind){
  for(let att=0;att<80;att++){
    const g=Array.from({length:RH},()=>Array(RW).fill(1)),bk=Array.from({length:RH},()=>Array(RW).fill(0));
    const vx=[],hy=[];let x=1+rnd(2);while(x<RW-1){vx.push(x);x+=4+rnd(3);}let y=1+rnd(2);while(y<RH-1){hy.push(y);y+=4+rnd(2);}
    vx.forEach(xx=>{for(let yy=0;yy<RH;yy++)g[yy][xx]=0;});hy.forEach(yy=>{for(let xx=0;xx<RW;xx++)g[yy][xx]=0;});
    const xs=[-1,...vx,RW],ys=[-1,...hy,RH],blocks=[];
    for(let i=0;i<xs.length-1;i++)for(let j=0;j<ys.length-1;j++){const x0=xs[i]+1,x1=xs[i+1]-1,y0=ys[j]+1,y1=ys[j+1]-1;if(x1<x0||y1<y0)continue;blocks.push({x0,x1,y0,y1,w:x1-x0+1,h:y1-y0+1,park:false});}
    blocks.forEach(b=>{const r=Math.random(),st=rnd(4);
      if(r<.14){b.park=true;for(let yy=b.y0;yy<=b.y1;yy++)for(let xx=b.x0;xx<=b.x1;xx++)g[yy][xx]=2;}
      else if(r<.2){b.park=true;for(let yy=b.y0;yy<=b.y1;yy++)for(let xx=b.x0;xx<=b.x1;xx++)g[yy][xx]=4;}
      else for(let yy=b.y0;yy<=b.y1;yy++)for(let xx=b.x0;xx<=b.x1;xx++)bk[yy][xx]=st;});
    const cand=blocks.filter(b=>!b.park&&b.w>=3&&b.h>=3);if(cand.length<3)continue;
    let pick3=null;
    for(let t=0;t<40&&!pick3;t++){const s=cand.slice().sort(()=>Math.random()-.5).slice(0,3),c=s.map(b=>[(b.x0+b.x1)/2,(b.y0+b.y1)/2]);
      let ok=true;for(let i=0;i<3;i++)for(let j=i+1;j<3;j++)if(Math.abs(c[i][0]-c[j][0])+Math.abs(c[i][1]-c[j][1])<9)ok=false;if(ok)pick3=s;}
    if(!pick3)continue;
    const doors={},kinds=['hg','ds','cc'];let bad=false;
    pick3.forEach((b,i)=>{const k=kinds[i],val=5+i;
      for(let yy=b.y0;yy<=b.y1;yy++)for(let xx=b.x0;xx<=b.x1;xx++)g[yy][xx]=val;
      const adj=[];for(let yy=b.y0-1;yy<=b.y1+1;yy++)for(let xx=b.x0-1;xx<=b.x1+1;xx++){if(xx>=b.x0&&xx<=b.x1&&yy>=b.y0&&yy<=b.y1)continue;if(xx!==b.x0-1&&xx!==b.x1+1&&yy!==b.y0-1&&yy!==b.y1+1)continue;
        if((xx<b.x0||xx>b.x1)&&(yy<b.y0||yy>b.y1))continue;if(xx>=0&&yy>=0&&xx<RW&&yy<RH&&g[yy][xx]===0)adj.push([xx,yy]);}
      if(!adj.length){bad=true;return;}const dd=pick(adj);doors[k]={x:dd[0],y:dd[1],b};});
    if(bad)continue;
    const isDoor=(a,b)=>kinds.some(k=>doors[k].x===a&&doors[k].y===b);
    const streets=[];for(let yy=0;yy<RH;yy++)for(let xx=0;xx<RW;xx++)if(g[yy][xx]===0&&!isDoor(xx,yy))streets.push([xx,yy]);
    const far=streets.filter(([a,b])=>kinds.every(k=>Math.abs(doors[k].x-a)+Math.abs(doors[k].y-b)>=7));if(!far.length)continue;
    const st=pick(far);
    let nb=8+rnd(5);while(nb-->0){const c=pick(streets);if(isDoor(c[0],c[1])||(c[0]===st[0]&&c[1]===st[1]))continue;if(Math.abs(c[0]-st[0])+Math.abs(c[1]-st[1])<2)continue;g[c[1]][c[0]]=3;}
    const bf=rcBfs(g,st[0],st[1]),reach=kinds.filter(k=>bf.d[doors[k].y][doors[k].x]>=0);
    if(reach.length<1||(reach.length<2&&Math.random()<.85))continue;
    const cells=[];for(let yy=0;yy<RH;yy++)for(let xx=0;xx<RW;xx++)if(bf.d[yy][xx]>=9&&g[yy][xx]===0&&!isDoor(xx,yy))cells.push([xx,yy]);
    const n=(kind==='house'?4:3)+(df>=2?1:0);if(cells.length<n)continue;
    const pats=[],used=new Set();while(pats.length<n){const c=pick(cells),key=c[0]+','+c[1];if(used.has(key))continue;used.add(key);pats.push({id:pats.length+1,x:c[0],y:c[1]});}
    return {g,bk,doors,pl:{x:st[0],y:st[1]},st:{x:st[0],y:st[1]},pats,turn:1,max:28,mp:5,dest:null,df,kind,over:false,fight:null};
  }
  return null;
}
const rcDoorAt=(x,y)=>['hg','ds','cc'].find(k=>RC.doors[k].x===x&&RC.doors[k].y===y)||null;
const rcContact=()=>RC.pats.find(p=>Math.abs(p.x-RC.pl.x)+Math.abs(p.y-RC.pl.y)<=1)||null;
const raidName=R=>R.kind==='pir'?`Incursión pirata en ${SYS[R.sys].n}`:`Ofensiva de ${FAC[R.foe].n} en ${SYS[R.sys].n}`;
function raidCard(){
  const R=S&&S.raid;if(!R||R.sys!==S.loc)return '';const left=Math.max(0,R.exp-S.day)+1;
  return `<div class="card" style="border-color:var(--bad,#c0504d)"><h3>⚠ <span>${esc(raidName(R))}</span></h3><div class="sub">Intensidad: ${JDIFF[R.df]} · quedan ${left} día(s). Cruza la ciudad hasta el hangar, tu DropShip o el centro de control.</div><div class="btns"><button class="btn pri" data-act="raidgo">Acudir</button><button class="btn" data-act="raidign">Ignorar</button></div></div>`;
}
function raidAlert(){
  const R=S.raid;if(!R||R.seen)return;R.seen=true;save();
  modal(`<h2>¡Alarma en ${esc(SYS[R.sys].n)}!</h2><p>${R.kind==='pir'?'Piratas han irrumpido en la ciudad.':esc(FAC[R.foe].n)+' ha lanzado una ofensiva sobre la ciudad.'} Hay combates en las calles.</p><div class="sub">Tienes unos días para responder. Cruza la ciudad a pie, esquivando patrullas, hasta uno de tres puntos: el <b>hangar</b> (pilotas tus mechs), tu <b>DropShip</b> (despliegas tu lanza) o el <b>centro de control</b> (despliegas tu apoyo CityTech). Alguna calle puede estar cortada.</div><div class="btns last"><button class="btn pri" data-act="raidgo">Acudir</button><button class="btn" data-act="close">Más tarde</button></div>`);
}
function raidRoll(days){
  if(!S||!S.loc||typeof TRV!=='undefined'&&TRV)return;
  if(S.raid){if(S.day>S.raid.exp||S.raid.sys!==S.loc)raidEnd('ignored');return;}
  if(!inhab(S.loc)||S.day-(S.raidLast==null?-99:S.raidLast)<12)return;
  for(let i=0;i<days;i++){if(Math.random()<.04){
    const own=OWN(S.loc),rivals=['DC','LC','FWL','CC','FS'].filter(c=>c!==own&&FAC[c]),pir=Math.random()<.6||!rivals.length,r=Math.random();
    S.raid={id:newId(),kind:pir?'pir':'house',foe:pir?null:pick(rivals),df:r<.5?0:r<.85?1:2,sys:S.loc,day:S.day,exp:S.day+3,seen:false};
    jlog(`Alarma: ${raidName(S.raid)}.`);return;}}
}
/* --- generación y vista del mapa urbano --- */
function raidStart(){
  const R=S.raid,pc=pcW();if(!R||!pc)return;
  if(pc.w>3)return toast('Estás demasiado herido para salir a la calle.');
  const m=rcGen(R.df,R.kind);if(!m)return toast('No se pudo generar el mapa. Inténtalo de nuevo.');
  RC=m;closeModal();rcBuildView();
}
function rcBuildView(){
  $('#top').style.display='none';$('#nav').style.display='none';const v=$('#view');v.className='bt';
  v.innerHTML=`<div class="battle"><div class="hud"><b id="rh1"></b><span id="rh2"></span><button class="btn sm" data-act="rcmenu">Menú</button></div><div class="cvw" id="rcvw"><canvas id="rcv"></canvas></div><div class="sheet" id="rsheet"></div></div>`;
  RC.cv=$('#rcv');
  RC.cv.addEventListener('click',e=>{const r=RC.cv.getBoundingClientRect();rcTap(e.clientX-r.left,e.clientY-r.top);});
  if(window.ResizeObserver)new ResizeObserver(()=>rcResize()).observe($('#rcvw'));
  rcUI();
  requestAnimationFrame(()=>{if(!RC)return;rcResize();rcUI();rcDraw();});
}
function rcResize(){if(!RC||!RC.cv||!RC.cv.isConnected)return;const p=RC.cv.parentElement,w=p.clientWidth,h=p.clientHeight,dpr=window.devicePixelRatio||1;RC.cv.width=w*dpr;RC.cv.height=h*dpr;RC.cv.style.width=w+'px';RC.cv.style.height=h+'px';RC.dpr=dpr;RC.cw=w;RC.ch=h;RC.cs=Math.max(8,Math.floor(Math.min(w/RW,h/RH)));RC.ox=Math.floor((w-RC.cs*RW)/2);RC.oy=Math.floor((h-RC.cs*RH)/2);rcDraw();}
function rcPath(){
  if(!RC.dest)return null;const {d,pv}=rcBfs(RC.g,RC.pl.x,RC.pl.y),t=RC.dest;if(d[t.y][t.x]<=0)return null;
  const path=[];let c=[t.x,t.y];while(c&&!(c[0]===RC.pl.x&&c[1]===RC.pl.y)){path.unshift(c);c=pv[c[1]][c[0]];}return path;
}
function rcTap(px,py){
  if(!RC||RC.over||RC.busy||!RC.cs)return;
  const x=Math.floor((px-RC.ox)/RC.cs),y=Math.floor((py-RC.oy)/RC.cs);
  if(x<0||y<0||x>=RW||y>=RH)return;
  if(!rcPass(RC.g,x,y)){RC.dest=null;rcUI();rcDraw();return;}
  const bf=rcBfs(RC.g,RC.pl.x,RC.pl.y);if(bf.d[y][x]<0){toast('No hay ruta hasta ahí.');return;}
  if(RC.dest&&RC.dest.x===x&&RC.dest.y===y){rcMove();return;}
  RC.dest={x,y};rcUI();rcDraw();
}
function rcDraw(){
  if(!RC||!RC.cv||!RC.cv.isConnected||!RC.cw)return;
  const cx=RC.cv.getContext('2d');if(!cx)return;const dpr=RC.dpr||1,cs=RC.cs;
  cx.setTransform(dpr,0,0,dpr,0,0);cx.fillStyle='#0f1417';cx.fillRect(0,0,RC.cw,RC.ch);cx.save();cx.translate(RC.ox,RC.oy);
  const roof=['#5b646e','#6d645a','#4f5b6b','#63585a'],bf=rcBfs(RC.g,RC.pl.x,RC.pl.y),pth=rcPath(),onp=new Set((pth||[]).slice(0,RC.mp).map(c=>c[0]+','+c[1])),farp=new Set((pth||[]).slice(RC.mp).map(c=>c[0]+','+c[1]));
  for(let y=0;y<RH;y++)for(let x=0;x<RW;x++){const t=RC.g[y][x],X=x*cs,Y=y*cs;
    cx.fillStyle=t===0?'#3a4047':t===1?roof[RC.bk[y][x]]:t===2?'#3f6b45':t===4?'#4d5560':t===3?'#3a4047':t===5?'#7a6a35':t===6?'#2f5a8a':'#6a4a86';
    const ct=GFX.cityTile(t,RC.bk[y][x]||0,cs);if(ct)cx.drawImage(ct,X,Y,cs,cs);else cx.fillRect(X,Y,cs,cs);
    if(t===1&&!ct){cx.fillStyle='rgba(0,0,0,.22)';cx.fillRect(X+1,Y+1,cs-2,cs-2);cx.fillStyle=roof[RC.bk[y][x]];cx.fillRect(X+2,Y+2,cs-4,cs-4);}
    if(t===3&&!ct){cx.strokeStyle='#d0782f';cx.lineWidth=2;cx.beginPath();cx.moveTo(X+2,Y+2);cx.lineTo(X+cs-2,Y+cs-2);cx.moveTo(X+cs-2,Y+2);cx.lineTo(X+2,Y+cs-2);cx.stroke();}
    if(!ct&&(t===0||t===2||t===4)){cx.strokeStyle='rgba(255,255,255,.04)';cx.strokeRect(X,Y,cs,cs);}
    const k=x+','+y;if(onp.has(k)){cx.fillStyle='rgba(210,178,95,.55)';cx.fillRect(X+1,Y+1,cs-2,cs-2);}else if(farp.has(k)){cx.fillStyle='rgba(210,178,95,.22)';cx.fillRect(X+1,Y+1,cs-2,cs-2);}}
  for(const k of ['hg','ds','cc']){const d=RC.doors[k],b=d.b,col=RKC[k];
    cx.fillStyle='#fff';cx.font=`bold ${Math.max(9,Math.floor(cs*.6))}px sans-serif`;cx.textAlign='center';cx.textBaseline='middle';
    cx.fillText(k==='hg'?'H':k==='ds'?'▲':'C',((b.x0+b.x1+1)/2)*cs,((b.y0+b.y1+1)/2)*cs);
    cx.strokeStyle=col;cx.lineWidth=2;cx.strokeRect(b.x0*cs+1,b.y0*cs+1,(b.x1-b.x0+1)*cs-2,(b.y1-b.y0+1)*cs-2);
    cx.beginPath();cx.arc((d.x+.5)*cs,(d.y+.5)*cs,cs*.38,0,7);cx.strokeStyle=col;cx.lineWidth=2.5;cx.stroke();
    if(bf.d[d.y][d.x]<0){cx.fillStyle='rgba(224,103,92,.8)';cx.fillRect((d.x+.5)*cs-cs*.3,(d.y+.5)*cs-1,cs*.6,2);}}
  for(const p of RC.pats){cx.fillStyle='#e0675c';cx.beginPath();cx.arc((p.x+.5)*cs,(p.y+.5)*cs,cs*.36,0,7);cx.fill();cx.fillStyle='#fff';cx.font=`bold ${Math.max(8,Math.floor(cs*.55))}px sans-serif`;cx.fillText('!',(p.x+.5)*cs,(p.y+.55)*cs);}
  if(RC.dest){cx.strokeStyle='#e0a24a';cx.lineWidth=2;cx.strokeRect(RC.dest.x*cs+1,RC.dest.y*cs+1,cs-2,cs-2);}
  cx.fillStyle='#5d9be0';cx.beginPath();cx.arc((RC.pl.x+.5)*cs,(RC.pl.y+.5)*cs,cs*.4,0,7);cx.fill();cx.strokeStyle='#fff';cx.lineWidth=2;cx.stroke();
  cx.restore();
}
function rcUI(){
  if(!RC)return;const R=S.raid,bf=rcBfs(RC.g,RC.pl.x,RC.pl.y),path=rcPath(),pc=pcW();
  const h1=$('#rh1'),h2=$('#rh2');if(h1)h1.textContent='Incursión · turno '+RC.turn+'/'+RC.max;if(h2)h2.textContent=R.kind==='pir'?'Piratas':FAC[R.foe].n;
  const here=rcDoorAt(RC.pl.x,RC.pl.y);
  let h=`<div class="sub">Llega a uno de los tres puntos marcados. Los círculos rojos son patrullas enemigas: si te alcanzan, hay combate a pie. Cada turno avanzas hasta ${RC.mp} casillas.</div>`;
  h+=['hg','ds','cc'].map(k=>{const d=RC.doors[k],n=bf.d[d.y][d.x];return `<div class="card rowh" style="border-left:4px solid ${RKC[k]}"><div><b>${RKN[k]}</b><div class="sub">${RKD[k]}</div></div><span class="${n<0?'bad':'sub'}">${n<0?'sin ruta':'a '+n+' casilla(s)'}</span></div>`;}).join('');
  h+=`<div class="sub" style="margin-top:6px">Patrullas: ${RC.pats.length} · ${esc(pc.name)}${pc.w?' · '+pc.w+' herida(s)':''}</div>`;
  h+=path?`<div class="sub">Destino a ${path.length} casilla(s) · ${Math.ceil(path.length/RC.mp)} turno(s). Toca de nuevo el destino o pulsa Mover.</div>`:'<div class="sub">Toca una casilla de la calle para elegir destino.</div>';
  h+=`<div class="btns last"><button class="btn pri" data-act="rcmove" ${path?'':'disabled'}>Mover</button><button class="btn" data-act="rcwait">Esperar</button>${here?'<button class="btn" data-act="rcenter">Entrar: '+RKN[here]+'</button>':''}</div>`;
  const s_=$('#rsheet');if(s_)s_.innerHTML=h;
}
/* --- turnos --- */
function rcMove(){
  const path=rcPath();if(!path||RC.over)return;
  let steps=0;
  for(const [x,y] of path){if(steps>=RC.mp)break;RC.pl={x,y};steps++;const p=rcContact();if(p){RC.dest=null;return rcFight(p);}}
  if(RC.dest&&RC.pl.x===RC.dest.x&&RC.pl.y===RC.dest.y)RC.dest=null;
  const k=rcDoorAt(RC.pl.x,RC.pl.y);
  if(k){rcEnemyPhase(true);if(RC&&!RC.over&&!RC.fight)return rcDoor(k);return;}
  rcEnemyPhase();
}
function rcEnemyPhase(skipUI){
  const bf=rcBfs(RC.g,RC.pl.x,RC.pl.y);
  for(const p of RC.pats){
    const dm=bf.d[p.y][p.x];
    if(dm>=0&&dm<=10){for(let s=0;s<2;s++){if(bf.d[p.y][p.x]<=1)break;const n=bf.pv[p.y][p.x];if(!n)break;p.x=n[0];p.y=n[1];}}
    else if(Math.random()<.5){const opts=RDIRS.map(([dx,dy])=>[p.x+dx,p.y+dy]).filter(([a,b])=>rcPass(RC.g,a,b));if(opts.length){const o=pick(opts);p.x=o[0];p.y=o[1];}}
  }
  const c=rcContact();if(c)return rcFight(c);
  RC.turn++;
  if(RC.turn>RC.max)return raidEnd('time');
  if(!skipUI){rcUI();rcDraw();}
}
function rcFight(p){
  RC.fight=p;
  const pc=pcW(),others=S.warriors.filter(w=>!w.pc&&w.w<=2).sort((a,b)=>(b.g+b.p)-(a.g+a.p)).slice(0,2);
  const ids=[pc.id,...others.map(w=>w.id)];
  S.jobs=S.jobs||{sys:S.loc,day:S.day,list:[]};
  const job={id:newId(),k:'ban',df:RC.df,rew:0,days:0,cl:S.raid.kind==='pir'?'Incursores piratas':'Tropas de '+FAC[S.raid.foe].n,raid:1};
  fcStart(job,ids);
}
HOOK.on('fc:finish',(res,why)=>{if(FC&&!FC.over&&FC.job&&FC.job.raid){raidFootEnd(res,why);return true;}});
function raidFootEnd(res,why){
  if(!FC||FC.over)return;FC.over=true;
  const lines=[],dead=[],ps=FC.units.filter(u=>u.side==='p');
  ps.forEach(u=>{const w=u.wr;if(!w)return;const e=eqOf(w);e.kit=u.kit;
    if(u.st==='down'){
      if(w.pc){w.w=Math.min(5,Math.max(w.w+2,4));lines.push(`${esc(w.name)} queda gravemente herido pero sobrevive.`);}
      else if(r2()<=4){w.w=6;dead.push(w);lines.push(`<span class="bad">${esc(w.name)} ha muerto.</span>`);}
      else{w.w=Math.min(5,Math.max(w.w+2,4));lines.push(`${esc(w.name)} queda gravemente herido.`);}
    }else{const add=Math.min(2,Math.floor((u.hp0-u.hp)*3/Math.max(1,u.mhp)));if(add>0){w.w=Math.min(5,w.w+add);lines.push(`${esc(w.name)}: +${add} herida(s).`);}}
    if(res==='win'&&u.st==='ok')w.xp=(w.xp||0)+2;});
  if(dead.length){dead.forEach(w=>{const mm=S.mechs.find(m=>m.pilot===w.id);if(mm)mm.pilot=null;});S.warriors=S.warriors.filter(w=>w.w<6);if(typeof autoRoles==='function')autoRoles(false);}
  const root=$('#fcroot');if(root)root.remove();FC=null;save();
  const pc=pcW();
  if(res==='win'&&pc&&pc.w<=3){
    RC.pats=RC.pats.filter(p=>p!==RC.fight);RC.fight=null;
    modal(`<h2>Patrulla neutralizada</h2>${lines.map(t=>`<p>${t}</p>`).join('')||'<p>Sales sin un rasguño.</p>'}<div class="btns last"><button class="btn pri" data-act="rccont">Seguir ▶</button></div>`,true);
  }else raidEnd(res==='win'?'hurt':res==='lose'?'down':'flee',lines);
}
/* --- puntos de destino --- */
function raidMechs(n){
  const pm=pcMech(),all=S.mechs.filter(m=>m.pilot&&m.sys===S.loc&&stHp(m.st,m.key)>.15&&(S.warriors.find(w=>w.id===m.pilot)||{w:9}).w<=3);
  const o=pm&&all.includes(pm)?[pm,...all.filter(m=>m!==pm)]:all;return o.slice(0,n);
}
function raidSup(){S.sup=S.sup||[];return S.sup.filter(s=>supCond(s)>.1).slice(0,4);}
function rcDoor(k){
  RC.at=k;let list='',can=false,extra='';
  if(k==='cc'){const sp=raidSup();can=sp.length>0;list=sp.map(s=>{const d=supDef(s);return `<div class="card"><b>${d.n}</b> <span class="sub">${d.v}</span></div>`;}).join('');
    if(!can)extra='<div class="sub">No tienes tropas CityTech. Solo puedes coordinar a la milicia local (resultado por dados, pago reducido).</div>';}
  else{const ms=raidMechs(k==='hg'?2:Math.min(4,DROPS[S.ds||'LEO'].bays));can=ms.length>0;
    list=ms.map(m=>{const w=S.warriors.find(x=>x.id===m.pilot);return `<div class="card"><b>${mechName(m)}</b><div class="sub">${esc(w.name)} · ${pct(stHp(m.st,m.key))}</div></div>`;}).join('');
    if(!can)extra='<div class="sub">No hay mechs listos aquí.</div>';}
  modal(`<h2>${RKN[k]}</h2><p>${RKD[k]}</p>${list}${extra}<div class="btns last">${can?'<button class="btn pri" data-act="rcdep">Desplegar</button>':k==='cc'?'<button class="btn pri" data-act="rcmil">Coordinar la milicia</button>':''}<button class="btn" data-act="close">Seguir moviéndome</button></div>`);
}
/* --- batalla en la ciudad --- */
function raidBattle(rk){
  const R=S.raid,df=R.df,mt=MTYPES.find(t=>t.id===(rk==='hg'?'cdef':'urb'));
  const map=genCity(15,17),units=[];let uid=0;
  const mine=rk==='cc'?[]:raidMechs(rk==='hg'?2:Math.min(4,DROPS[S.ds||'LEO'].bays));
  mine.forEach(m=>units.push(mkUnit(++uid,'p',m,S.warriors.find(w=>w.id===m.pilot),m.key,m.st)));
  let sup=[];if(rk==='cc'){const old=window.DEPS;window.DEPS=new Set(raidSup().map(s=>s.id));sup=supUnits();window.DEPS=old;sup.forEach(u=>{u.id=++uid;units.push(u);});}
  const f=[.7,.95,1.2][df]*(R.kind==='house'?1.1:1),target=(mine.reduce((a,m)=>a+rating(m.key),0)+sup.reduce((a,u)=>a+kRating(u.d,u.kind),0))*f;
  const sk=[[5,6],[4,5],[4,5],[3,4]][Math.min(3,df+rnd(2)+(R.kind==='house'?1:0))];
  const crewOf=()=>({name:R.kind==='pir'?'Pirata':'Soldado enemigo',g:clamp(sk[0]+rnd(2),2,6),p:clamp(sk[1]+rnd(2),3,6),w:0});
  urbanForce(target).forEach(e=>units.push(e.kind==='veh'?mkVeh(++uid,'e',e.k,crewOf()):e.kind==='inf'?mkInf(++uid,'e',e.k,crewOf()):mkUnit(++uid,'e',null,crewOf(),e.k,freshState(e.k))));
  const place=(list,rows,fc)=>{const taken=new Set();for(const u of list){let tries=0,x,y,k;do{x=1+rnd(map.W-2);y=rows[rnd(rows.length)];k=x+','+y;tries++;}while((taken.has(k)||BLD[map.t[hk(fromOff(x,y).q,fromOff(x,y).r)]])&&tries<80);taken.add(k);const h=fromOff(x,y);u.q=h.q;u.r=h.r;u.f=fc;}};
  place(units.filter(u=>u.side==='p'),[map.H-1,map.H-2],0);
  place(units.filter(u=>u.side==='e'),rk==='hg'?[3,4,5]:[0,1],3);
  B={map,units,turn:0,phase:'move',first:'p',init:{p:0,e:0},decl:[],pdecl:[],log:[],ev:[],quick:false,pendingAI:false,mission:{...mt,raid:true,rk},ui:{sel:null,reach:null,mode:null,tgt:null,ws:new Set(),info:null,pt:'kick'},v:{x:0,y:0,s:1},uid};
  B.clanFoe=false;B.zell=false;B.dezgra=false;B.clanCode=null;
  blog(rk==='hg'?`${raidName(R)}: defiendes el hangar.`:rk==='ds'?`${raidName(R)}: despliegas tu lanza desde la DropShip.`:`${raidName(R)}: defiendes el centro de control con tu apoyo CityTech.`);
  blog('Combate urbano: los edificios (con su factor de construcción, FC) bloquean la línea de visión y pueden destruirse a disparos.');
  RC=null;newTurn();buildBattle();flushReport();
}
HOOK.on('battle:result',res=>{if(B&&B.mission&&B.mission.raid){raidResult(res);return true;}});
function raidResult(res){
  const R=S.raid,lines=[],ps=B.units.filter(u=>u.side==='p'),es=B.units.filter(u=>u.side==='e');
  const eRating=es.reduce((a,u)=>a+uRating(u),0);let pay=0;
  for(const u of ps){
    if(u.kind){supAfter(u,lines);continue;}
    const w=u.pilot,mech=u.mech;
    if(u.dead){S.mechs=S.mechs.filter(m=>m!==mech);lines.push(`<span class="bad">Perdido:</span> ${esc(uname(u))}.`);
      if(w.pc){w.w=5;lines.push(`${esc(w.name)} sobrevive al derribo, gravemente herido.`);}else if(w.w<6){if(r2()>=7){w.w=Math.min(5,w.w+1);lines.push(`${esc(w.name)} logró eyectarse.`);}else{w.w=6;lines.push(`${esc(w.name)} murió con su mech.`);}}}
    else{mech.st={ar:u.ar,is:u.is,gone:u.gone,crit:u.crit,ammo:u.ammo};}
    w.m++;w.xp+=res==='win'?10:3;
  }
  const pcw=S.warriors.find(w=>w.pc);if(pcw&&pcw.w>=6){pcw.w=5;lines.push(`${esc(pcw.name)} es evacuado con vida in extremis.`);}
  S.warriors.filter(w=>w.w>=6).forEach(w=>{jlog(`${w.name} ha muerto en combate.`);const mm=S.mechs.find(m=>m.pilot===w.id);if(mm)mm.pilot=null;});
  S.warriors=S.warriors.filter(w=>w.w<6);
  if(res==='win'){
    pay=Math.max(20000,Math.round(eRating*600*repMul()*(1+.15*R.df)/1000)*1000);S.cb+=pay;S.rep=Math.min(100,S.rep+4);
    lines.unshift(`<span class="ok">¡Ciudad defendida!</span> El consejo municipal te paga ${fmt(pay)} C y tu reputación sube.`);
    es.filter(u=>u.dead&&!u.kind&&!u.gone.CT&&!u.gone.H).forEach(u=>{if(Math.random()<.35){S.mechs.push({id:newId(),key:u.key,pilot:null,sys:S.loc,st:{ar:u.ar,is:u.is,gone:u.gone,crit:u.crit,ammo:u.ammo}});lines.push(`Recuperado: ${esc(uname(u))} (dañado).`);}});
    const sc=Math.round(es.filter(u=>u.dead).reduce((a,u)=>a+(u.kind?(u.d.c||0):MECHS[u.key].c)*.05,0)*.5);if(sc){S.cb+=sc;lines.push(`Chatarra vendida: ${fmt(sc)} C.`);}
  }else{S.rep=Math.max(0,S.rep-4);lines.unshift(`<span class="bad">${res==='retreat'?'Retirada.':res==='lose'?'Derrota.':'Tiempo agotado.'}</span> Los atacantes se hacen con parte de la ciudad y tu reputación baja.`);}
  jlog(res==='win'?`${raidName(R)}: defendida (+${fmt(pay)} C).`:`${raidName(R)}: perdida.`);
  S.raid=null;S.raidLast=S.day;RC=null;addDays(1);save();
  modal(`<h2>Informe de la incursión</h2><div class="lg">${lines.map(l=>`<div>${l}</div>`).join('')}</div><div class="btns"><button class="btn pri" data-act="home">Volver a la base</button></div>`,true);
}
function raidEnd(why,lines){
  const R=S.raid;if(!R)return;lines=lines||[];let t;
  if(why==='ignored'){S.rep=Math.max(0,S.rep-2);jlog(`${raidName(R)}: no acudes a tiempo y la ciudad sufre pérdidas.`);S.raid=null;S.raidLast=S.day;save();return;}
  if(why==='time'){S.rep=Math.max(0,S.rep-3);t='<span class="bad">Se te acaba el tiempo.</span> Los atacantes toman la zona antes de que llegues.';}
  else if(why==='down'){const lost=Math.min(S.cb,(3+rnd(6))*1000);S.cb-=lost;S.rep=Math.max(0,S.rep-3);t=`<span class="bad">Tu equipo cae en la calle.</span> Os despojan de ${fmt(lost)} C y la ciudad sufre.`;}
  else if(why==='hurt'){S.rep=Math.max(0,S.rep-2);t='<span class="bad">Sales demasiado herido para continuar.</span> Te evacúan y la ciudad se defiende como puede.';}
  else if(why==='abort'){S.rep=Math.max(0,S.rep-2);t='Abandonas la misión y te retiras a un lugar seguro.';}
  else{S.rep=Math.max(0,S.rep-2);t='<span class="bad">Abandonas el combate.</span> La ciudad sufre pérdidas.';}
  jlog(`${raidName(R)}: no se frena el ataque.`);
  S.raid=null;S.raidLast=S.day;const was=!!RC;RC=null;
  if(was){addDays(1);}save();
  if(typeof topBar==='function'&&$('#top'))$('#top').style.display='';
  const nav=$('#nav');if(nav)nav.style.display='';
  hubView();
  modal(`<h2>${esc(raidName(R))}</h2><p>${t}</p>${lines.map(l=>`<p>${l}</p>`).join('')}<div class="btns last"><button class="btn pri" data-act="close">Aceptar</button></div>`,true);
}
Object.assign(ACT,{
  raidgo(){raidStart();},
  raidign(){raidEnd('ignored');},
  rcmove(){rcMove();},
  rcwait(){if(!RC||RC.over)return;RC.dest=null;rcEnemyPhase();},
  rcenter(){const k=rcDoorAt(RC.pl.x,RC.pl.y);if(k)rcDoor(k);},
  rccont(){closeModal();rcBuildView();rcEnemyPhase();},
  rcdep(){const k=RC.at;closeModal();raidBattle(k);},
  rcmil(){
    closeModal();const R=S.raid,p=clamp(.62-.12*R.df+(S.rep-50)/400,.2,.85),win=Math.random()<p;
    if(win){const pay=Math.round(25000*(1+R.df*.5)/1000)*1000;S.cb+=pay;S.rep=Math.min(100,S.rep+1);jlog(`${raidName(R)}: la milicia rechaza el ataque (+${fmt(pay)} C).`);
      S.raid=null;S.raidLast=S.day;RC=null;addDays(1);save();$('#top').style.display='';$('#nav').style.display='';hubView();
      modal(`<h2>Centro de control</h2><p><span class="ok">La milicia local, bien coordinada, rechaza el ataque.</span> Cobras ${fmt(pay)} C.</p><div class="btns last"><button class="btn pri" data-act="close">Aceptar</button></div>`,true);}
    else raidEnd('flee',['La milicia, mal armada, no logra contener a los atacantes.']);
  },
  rcmenu(){modal(`<h3>Menú de la incursión</h3>${LANGH()}<div class="btns"><button class="btn dan" data-act="rcabort">Abandonar la misión</button><button class="btn" data-act="close">Seguir</button></div>`);},
  rcabort(){closeModal();raidEnd('abort');}
});
(function(){
  HOOK.on('days',n=>raidRoll(n));
  HOOK.on('view:company',h=>raidCard()+h);
  HOOK.on('view:contracts',h=>h.replace('<h2>Contratos</h2>','<h2>Contratos</h2>'+raidCard()));
  HOOK.on('hub:after',()=>{if(S&&S.raid&&!S.raid.seen&&S.raid.sys===S.loc&&!B&&!RC&&!$('#mroot').innerHTML)raidAlert();});
})();


