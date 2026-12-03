/* ====== TRABAJOS LOCALES · COMBATE A PIE · ARMERÍA ====== */
const FW={
  pist:{n:'Pistola pesada',dm:3,rg:5,c:0,d:'Fiable. Equipo básico.'},
  stun:{n:'Aturdidor',dm:3,rg:4,nl:1,c:0,d:'No letal: deja inconscientes y captura vivos. Equipo básico.'},
  smg:{n:'Subfusil',dm:3,rg:6,sh:2,c:6000,d:'Ráfaga de 2 disparos (el segundo con +1 de dificultad).'},
  rif:{n:'Fusil de asalto',dm:4,rg:9,c:12000,d:'Buen alcance y daño.'},
  sho:{n:'Escopeta',dm:6,rg:3,sc:1,c:9000,d:'Devastadora de cerca; pierde 2 de daño a media y larga distancia.'},
  snp:{n:'Fusil de francotirador',dm:6,rg:14,c:30000,d:'Alcance enorme y mucho daño.'}
};
const FA={
  vest:{n:'Chaleco ligero',av:1,c:0,d:'Absorbe 1 de daño. Equipo básico.'},
  flk:{n:'Chaleco antifragmentación',av:2,c:8000,d:'Absorbe 2 de daño.'},
  plt:{n:'Armadura de placas',av:3,c:25000,slow:1,d:'Absorbe 3 de daño, pero mueves 1 casilla menos.'}
};
const KITC=2500,BASEKIT='esposas, comunicador, ganzúas y linterna';
function eqOf(w){if(!w.eq||typeof w.eq!=='object')w.eq={a:'pist',s:'stun',ar:'vest',kit:1};return w.eq;}
function fcMig(){S.inv=S.inv||{};[...S.warriors,...(S.recruits||[])].forEach(eqOf);}
function eqLine(w){const e=eqOf(w);return `${FW[e.a].n} · ${FW[e.s].n} · ${FA[e.ar].n} · ${e.kit} botiquín(es)`;}

/* ---- tablón de trabajos ---- */
const JK={
  bnt:{n:'Cazarrecompensas',b:32000,d:2},
  ban:{n:'Limpieza de bandidos',b:22000,d:1},
  esc:{n:'Escolta de VIP',b:26000,d:1},
  crg:{n:'Recuperar cargamento',b:34000,d:1},
  hos:{n:'Rescate de rehenes',b:42000,d:2},
  inf:{n:'Infiltración y robo de datos',b:38000,d:2},
  sab:{n:'Sabotaje',b:36000,d:2},
  def:{n:'Defensa de instalación',b:30000,d:1}
};
const JDIFF=['Rutina','Peligroso','Muy peligroso','Letal'],JM=[1,1.7,2.6,3.8];
const CLIENTS=['Alguacil del distrito','Compañía minera Vega','Oficina del Magistrado','Casa mercantil Delacroix','Cooperativa agrícola local','Hermandad de transportistas','Consejo municipal','Naviera Okada'];
function jobMake(k,df,bonus,cl){
  if(df==null){const r=Math.random();df=r<.35?0:r<.7?1:r<.9?2:3;}
  return {id:newId(),k,df,rew:Math.round(JK[k].b*JM[df]*(.85+Math.random()*.3)*(bonus||1)/500)*500,days:JK[k].d,cl:cl||pick(CLIENTS),tg:k==='bnt'?pick(FIRST)+' '+pick(LAST):null};
}
function jobGen(){
  const n=inhab(S.loc)?4+rnd(3):2+rnd(2),L=[],ks=Object.keys(JK);
  for(let i=0;i<n;i++)L.push(jobMake(pick(ks)));
  S.jobs={sys:S.loc,day:S.day,list:L};
}
const STL=k=>k==='inf'||k==='sab';
function jobsEnsure(){if(!S.jobs||S.jobs.sys!==S.loc||S.day-S.jobs.day>=7){jobGen();save();}return S.jobs.list;}
function jobDesc(j){
  switch(j.k){
    case 'bnt':return `${esc(j.cl)} ofrece recompensa por <b>${esc(j.tg)}</b>. Vivo paga el 100 %; muerto, solo el 55 %. Usa el aturdidor.`;
    case 'ban':return `Una banda se ha atrincherado cerca de ${esc(j.cl)}. Acaba con todos (o hazles rendirse).`;
    case 'esc':return `Lleva a un representante de ${esc(j.cl)} hasta la salida del otro lado de la zona. Habrá emboscadas y refuerzos.`;
    case 'crg':return `Bandidos robaron un cargamento de ${esc(j.cl)}. Recógelo y llévalo hasta tu punto de extracción.`;
    case 'inf':return `${esc(j.cl)} quiere los datos de un terminal protegido. Entra sin ser visto, hackéalo y sal por donde has venido. Si saltas la alarma, llegarán refuerzos. Sin alarma, +25 %.`;
    case 'sab':return `${esc(j.cl)} paga por inutilizar dos generadores de un rival. Sigilo, cargas y salida limpia. Sin alarma, +25 %.`;
    case 'def':return `Protege una instalación de ${esc(j.cl)} durante 9 rondas frente a oleadas de asaltantes. Si cae, el trabajo fracasa.`;
    default:return `Rehenes de ${esc(j.cl)} están retenidos. Libéralos y escóltalos hasta la salida.`;
  }
}
function jobsCard(){
  const L=jobsEnsure(),best=L.reduce((a,j)=>Math.max(a,j.rew),0);
  return `<div class="card"><div class="rowh"><div><h3>Trabajos locales</h3><div class="sub">${L.length} oferta(s) en ${esc(SYS[S.loc].n)} · hasta ${fmt(best)} C · sin viajar. Combate a pie por turnos.</div></div></div>
  <div class="btns"><button class="btn pri" data-act="jobv">Ver trabajos</button><button class="btn" data-act="armv">Armería</button></div></div>`;
}
function jobsModal(){
  const L=jobsEnsure(),pc=pcW();
  modal(`<h2>Trabajos en ${esc(SYS[S.loc].n)}</h2><p class="sub">Salen cada semana. Cada trabajo lleva 1–2 días. Cobras al cumplirlo; hay riesgo de heridas.</p>
  ${L.map(j=>`<div class="card"><div class="rowh"><div><h3>${JK[j.k].n}</h3><div class="sub">Cliente: ${esc(j.cl)} · ${j.days} día(s)</div></div><div style="text-align:right"><span class="chip">${JDIFF[j.df]}</span><div><b>${fmt(j.rew)} C</b></div></div></div><p class="sub" style="margin:6px 0">${jobDesc(j)}</p><div class="btns" style="margin-top:4px"><button class="btn pri sm" data-act="jobacc" data-id="${j.id}" ${pc&&pc.w>3?'disabled':''}>Aceptar</button></div></div>`).join('')||'<p class="sub">No hay ofertas ahora mismo.</p>'}
  ${pc&&pc.w>3?'<div class="sub bad">Estás demasiado herido para trabajar. Descansa (Esperar).</div>':''}
  <div class="btns last"><button class="btn" data-act="jobnew">Buscar más (1 día)</button><button class="btn" data-act="armv">Armería</button><button class="btn pri" data-act="close">Cerrar</button></div>`);
}
let SQ=null;
function squadModal(){
  const j=S.jobs.list.find(x=>x.id===SQ.jid);if(!j){closeModal();return;}
  const rec=[2,3,3,3][j.df];
  modal(`<h2>${JK[j.k].n}</h2><p class="sub">${jobDesc(j)}</p><div class="sub">Dificultad: <b>${JDIFF[j.df]}</b> · recomendado: ${rec} o más combatientes bien equipados.</div>
  <h3>Equipo (tú + hasta 2 compañeros)</h3>
  ${S.warriors.map(w=>{const on=SQ.ids.includes(w.id),bad=w.w>3;return `<div class="card rowh"><div><b>${esc(w.name)}</b>${w.pc?' <span class="chip">Tú</span>':''}<div class="sub">Heridas ${w.w} · Armas ligeras nv ${skillLevel(w,'arm')}</div><div class="sub">${eqLine(w)}</div></div>${w.pc?'':`<button class="btn sm ${on?'pri':''}" data-act="sqt" data-id="${w.id}" ${bad?'disabled':''}>${bad?'Herido':on?'En el equipo':'Llevar'}</button>`}</div>`;}).join('')}
  <div class="btns last"><button class="btn" data-act="jobv">Volver</button><button class="btn pri" data-act="sqgo">Empezar</button></div>`);
}

/* ---- motor táctico ---- */
let FC=null;
const FDIRS=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const fd=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
function fcMap(C,R){
  for(let tr=0;tr<40;tr++){
    const g=Array.from({length:R},()=>Array(C).fill(0));
    const nw=3+rnd(3);
    for(let i=0;i<nw;i++){const hz=Math.random()<.5,len=2+rnd(3),x=2+rnd(C-4),y=1+rnd(R-2);
      for(let k=0;k<len;k++){const xx=hz?x+k:x,yy=hz?y:y+k;if(xx>=2&&xx<=C-3&&yy>=0&&yy<R)g[yy][xx]=1;}}
    const nc=5+rnd(5);
    for(let i=0;i<nc;i++){const x=2+rnd(C-4),y=rnd(R);if(g[y][x]===0)g[y][x]=2;}
    // conectividad
    const seen=new Set(['0,'+(R>>1)]),q=[[0,R>>1]];
    while(q.length){const [x,y]=q.shift();for(const [dx,dy] of FDIRS){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(nx<0||ny<0||nx>=C||ny>=R||g[ny][nx]!==0||seen.has(k))continue;seen.add(k);q.push([nx,ny]);}}
    let fl=0;for(const r of g)for(const v of r)if(v===0)fl++;
    if(seen.size>=fl*.97&&seen.has((C-1)+','+(R>>1)))return g;
  }
  return Array.from({length:R},()=>Array(C).fill(0));
}
function fcAt(x,y){return FC.units.find(u=>u.x===x&&u.y===y&&u.st==='ok')||null;}
function fcLine(a,b){
  let x0=a.x,y0=a.y;const x1=b.x,y1=b.y,dx=Math.abs(x1-x0),dy=Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let e=dx-dy,wall=false,crate=false;
  for(let n=0;n<40;n++){if(x0===x1&&y0===y1)break;const e2=2*e;if(e2>-dy){e-=dy;x0+=sx;}if(e2<dx){e+=dx;y0+=sy;}
    if(x0===x1&&y0===y1)break;const v=FC.g[y0][x0];if(v===1)wall=true;else if(v===2)crate=true;}
  return {wall,crate};
}
function fcMv(u){return Math.max(1,3-(u.slow?1:0)-(u.carry?1:0)-(u.sn?1:0));}
function fcReach(u){
  const m=new Map([[u.x+','+u.y,0]]),q=[[u.x,u.y,0]],mv=fcMv(u);
  while(q.length){const [x,y,d]=q.shift();if(d>=mv)continue;
    for(const [dx,dy] of FDIRS){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(nx<0||ny<0||nx>=FC.C||ny>=FC.R||FC.g[ny][nx]!==0||m.has(k)||fcAt(nx,ny))continue;m.set(k,d+1);q.push([nx,ny,d+1]);}}
  m.delete(u.x+','+u.y);return m;
}
function fcLogAdd(e){FC.log.unshift(e);if(FC.log.length>80)FC.log.pop();}
const fcTxt=m=>fcLogAdd({t:'txt',m});
function fcTH(a,t,wi){
  const wid=a.wa[wi==null?a.wi:wi],fw=FW[wid];if(!fw)return {ok:false,why:'Sin arma'};
  const d=fd(a,t);if(d>fw.rg*2)return {ok:false,why:'Fuera de alcance'};
  const L=fcLine(a,t);if(L.wall)return {ok:false,why:'Sin línea de visión'};
  const parts=[];let df=0;const add=(n,v)=>{if(v){parts.push(n+' '+(v>0?'+':'')+v);df+=v;}};
  const half=Math.ceil(fw.rg/2);
  add(d<=half?'':d<=fw.rg?'alcance medio':'alcance largo',d<=half?0:d<=fw.rg?2:4);
  add('cobertura',(L.crate||t.cv)?2:0);add('objetivo en movimiento',t.mvd?1:0);add('apuntar',a.aim?-2:0);add('heridas',a.ch.w?Math.floor(a.ch.w/2):0);
  const c=rpgCheck(a.ch,'arm',df);
  return {ok:true,need:c.need,p:P2(c.need),parts:parts.join(', ')||'sin modificadores',fw,wid,d,far:d>half,mods:c.parts};
}
function fcHurt(t,dmg,nl){
  t.hp=Math.max(0,t.hp-dmg);
  if(t.hp<=0&&t.st==='ok'){
    t.st=(t.side==='p'||t.side==='c')?(t.side==='c'&&!nl?'dead':'down'):(nl?'cap':'dead');
    if(t.carry){FC.cargo={x:t.x,y:t.y};t.carry=0;fcTxt(`${esc(t.n)} suelta el cargamento.`);}
    fcTxt(`<b>${esc(t.n)}</b> ${t.st==='dead'?'cae muerto':t.st==='cap'?'queda inconsciente (capturado)':'cae herido de gravedad'}.`);
  }
}
function fcShoot(a,t){
  const th=fcTH(a,t);if(!th.ok||a.ap<1)return false;a.ap--;
  const n=th.fw.sh||1;
  for(let s=0;s<n&&t.st==='ok';s++){
    const need=clamp(th.need+s,2,13),roll=r2(),dice=LD.slice(),ok=roll>=need;let raw=0,dmg=0;
    if(ok){raw=th.fw.dm+rnd(3)-(th.fw.sc&&th.far?2:0);raw=Math.max(0,raw);dmg=Math.max(0,raw-t.av);}
    fcLogAdd({t:'atk',sd:a.side,n:a.n,tn:t.n,wp:th.fw.n+(n>1?` (disparo ${s+1})`:''),parts:th.parts+(s?`, ráfaga +${s}`:''),need,dice,roll,ok,raw,av:t.av,dmg});
    if(ok&&dmg>0)fcHurt(t,dmg,!!th.fw.nl);
  }
  a.sn=0;fcNoise(a,!!th.fw.nl);a.aim=0;return true;
}
function fcMelee(a,t){
  if(a.ap<1||fd(a,t)!==1)return false;a.ap--;
  const sneak=t.al===0,df=(t.cv?1:0)+(a.ch.w?Math.floor(a.ch.w/2):0)-(sneak?3:0),c=rpgCheck(a.ch,'arm',df),roll=r2(),dice=LD.slice(),ok=roll>=c.need;let raw=0,dmg=0;
  if(ok){raw=2+rnd(3)+Math.max(0,attrBonus(a.ch,'BOD'))+(sneak?99:0);dmg=Math.max(0,raw-Math.floor(t.av/2));}
  fcLogAdd({t:'atk',sd:a.side,n:a.n,tn:t.n,wp:'Cuerpo a cuerpo (no letal)',parts:df?`+${df}`:'sin modificadores',need:c.need,dice,roll,ok,raw,av:Math.floor(t.av/2),dmg});
  if(ok&&dmg>0)fcHurt(t,dmg,true);
  if(sneak&&t.st==='ok')fcAlert(t,'Un guardia ha notado el ataque.');
  a.sn=0;a.aim=0;return true;
}
function fcMove(u,x,y){
  const r=fcReach(u);if(u.ap<1||!r.has(x+','+y))return false;
  u.x=x;u.y=y;u.ap--;u.mvd=1;u.cv=0;u.aim=0;
  if(FC.cargo&&u.side==='p'&&!u.carry&&FC.cargo.x===x&&FC.cargo.y===y){u.carry=1;FC.cargo=null;fcTxt(`<b>${esc(u.n)}</b> recoge el cargamento. ¡Llévalo al borde izquierdo!`);}
  return true;
}
function fcHeal(u){
  if(u.ap<1||u.kit<1)return 'Sin botiquín';
  const cand=FC.units.filter(t=>t.side==='p'&&t.st==='ok'&&t.hp<t.mhp&&fd(u,t)<=1).sort((a,b)=>(a.hp/a.mhp)-(b.hp/b.mhp));
  const t=cand[0];if(!t)return 'Nadie herido a tu lado';
  u.ap--;u.kit--;const c=rpgCheck(u.ch,'med',0),roll=r2(),dice=LD.slice(),ok=roll>=c.need,h=ok?4+rnd(3):2;
  t.hp=Math.min(t.mhp,t.hp+h);
  fcLogAdd({t:'chk',n:u.n,lbl:'Primeros auxilios sobre '+t.n,need:c.need,dice,roll,ok,res:`recupera ${h} PG`});
  return null;
}
/* IA */
function fcAI(u){
  const F=FC;
  if(u.al===0){fcGuard(u);return;}
  // moral
  if(u.hp<=u.mhp*.4){
    const need=u.ob?8:7,roll=r2(),dice=LD.slice(),ok=roll>=need;
    fcLogAdd({t:'chk',n:u.n,lbl:'Moral (herido)',need,dice,roll,ok,res:ok?(u.ob||Math.random()<.5?'se rinde':'huye'):'sigue luchando'});
    if(ok){if(u.ob||Math.random()<.5){u.st='cap';fcTxt(`<b>${esc(u.n)}</b> tira el arma y se rinde.`);}else{u.st='fled';fcTxt(`<b>${esc(u.n)}</b> huye del lugar.`);}return;}
  }
  for(let i=0;i<2&&u.st==='ok'&&u.ap>0&&FC===F&&!F.over;i++){
    const tg=FC.units.filter(t=>(t.side==='p'||(t.side==='c'&&!t.bound))&&t.st==='ok');if(!tg.length)return;
    let best=null,bs=0;
    for(const t of tg){const th=fcTH(u,t);if(!th.ok)continue;const s=th.p*(1+(t.side==='c'?.4:0)+(1-t.hp/t.mhp)*.5)*(th.fw.dm+1);if(s>bs){bs=s;best=t;}}
    if(best&&bs>0.35){fcShoot(u,best);if(fcCheckSoft())return;continue;}
    // moverse
    const r=fcReach(u),tgt=tg.reduce((a,b)=>fd(u,a)<=fd(u,b)?a:b);
    let bt=null,bsc=fd(u,tgt)*2+(u.cv?0:0.1);
    for(const k of r.keys()){const [x,y]=k.split(',').map(Number),p={x,y};const los=!fcLine(p,tgt).wall,d=fd(p,tgt),rg=FW[u.wa[0]].rg;
      let sc=d*2-(los&&d<=rg?3:0)-(los?0.5:0);
      for(const [dx,dy] of FDIRS){const gx=x+dx,gy=y+dy;if(gx>=0&&gy>=0&&gx<FC.C&&gy<FC.R&&FC.g[gy][gx]===2)sc-=0.4;}
      if(sc<bsc){bsc=sc;bt=[x,y];}}
    if(bt){fcMove(u,bt[0],bt[1]);}
    else{u.ap--;u.cv=1;}
    if(u.ap>0&&u.st==='ok'){const t2=tg.find(t=>fcTH(u,t).ok);if(t2&&i===0)continue;}
  }
}
const fcCheckSoft=()=>false;
function fcClient(c){
  if(c.st!=='ok'||c.bound||c.fx)return;
  const r=fcReach(c),ex=FC.k==='esc'?FC.C-1:0,ey=FC.R>>1,foes=FC.units.filter(u=>u.side==='e'&&u.st==='ok');
  let bt=null,bs=1e9;
  for(const k of r.keys()){const [x,y]=k.split(',').map(Number);let sc=Math.abs(x-ex)*2+Math.abs(y-ey)*.4;
    foes.forEach(f=>{const d=fd(f,{x,y});if(d<=2)sc+=3;else if(d<=4)sc+=1;});
    for(const [dx,dy] of FDIRS){const gx=x+dx,gy=y+dy;if(gx>=0&&gy>=0&&gx<FC.C&&gy<FC.R&&FC.g[gy][gx]===2)sc-=.5;}
    if(sc<bs){bs=sc;bt=[x,y];}}
  const here=Math.abs(c.x-ex)*2+Math.abs(c.y-ey)*.4;
  if(bt&&bs<here){c.x=bt[0];c.y=bt[1];c.mvd=1;}
}
/* flujo de turnos */
function fcRound(){
  FC.round++;if(FC.round>FC.max){if(FC.k==='def')fcFinish('win');else fcFinish('time');return;}
  if(FC.k==='def'&&FC.round%2===1)fcSpawn(1+(FC.df>1?1:0)+(FC.round>=5?1:0),'¡Una oleada de asaltantes llega por el borde derecho!');
  if(FC.rein&&FC.round===FC.rein){FC.rein=0;fcSpawn(2+(FC.df>1?1:0),'<b>¡Refuerzos de seguridad por el borde derecho!</b>');}
  if((FC.k==='esc'&&(FC.round===2||FC.round===4))||(FC.k==='hos'&&FC.round===3)){
    const n=FC.k==='esc'?1+(FC.df>1?1:0):1,fs=[];
    for(let i=0;i<n;i++){const y=pick([0,FC.R-1,1,FC.R-2]);const spots=[[FC.C-1,y],[FC.C-2,y],[FC.C-1,y===0?1:y-1]].filter(([x,yy])=>FC.g[yy][x]===0&&!fcAt(x,yy));
      if(spots.length){const [x,yy]=spots[0];FC.units.push(fcFoe(x,yy,false));fs.push(1);}}
    if(fs.length)fcTxt('<b>¡Llegan refuerzos enemigos por el borde derecho!</b>');
  }
  const pa=r2(),pd=LD.slice(),ea=r2(),ed=LD.slice();
  FC.first=pa>=ea?'p':'e';FC.second=false;
  fcLogAdd({t:'init',pa,pd,ea,ed,first:FC.first,round:FC.round});
  fcPhase(FC.first);
}
function fcSpawn(n,msg){
  let c=0;for(let i=0;i<n;i++){const y=pick([0,FC.R-1,1,FC.R-2,FC.R>>1]);const spots=[[FC.C-1,y],[FC.C-2,y],[FC.C-1,y===0?1:y-1]].filter(([x,yy])=>FC.g[yy][x]===0&&!fcAt(x,yy));
    if(spots.length){const [x,yy]=spots[0],e=fcFoe(x,yy,false);FC.units.push(e);c++;}}
  if(c)fcTxt(msg.startsWith('<')?msg:'<b>'+msg+'</b>');
}
/* sigilo */
function fcAlert(g,why){
  if(g.al!==0)return;g.al=1;
  if(!FC.alarm){FC.alarm=true;FC.rein=FC.round+3;fcTxt('<b class="e">¡ALARMA!</b> '+why+' Llegarán refuerzos en 3 rondas.');}else fcTxt('<b>'+esc(g.n)+'</b> da la voz de alarma.');
  FC.units.forEach(o=>{if(o.side==='e'&&o.st==='ok'&&o.al===0&&fd(o,g)<=5)o.al=1;});
}
function fcNoise(a,nl){
  if(!FC.stealth||nl)return;
  const gs=FC.units.filter(o=>o.side==='e'&&o.st==='ok'&&o.al===0&&fd(o,a)<=7);
  if(gs.length)fcAlert(gs[0],'El disparo ha alertado a los guardias.');
}
function fcDetect(){
  if(!FC.stealth||FC.round<2)return;
  const ps=FC.units.filter(u=>u.side==='p'&&u.st==='ok');
  FC.units.filter(g=>g.side==='e'&&g.st==='ok'&&g.al===0).forEach(g=>{
    if(g.al!==0)return;
    let vis=null,bd=99;for(const p of ps){const d=fd(g,p);if(d<=5&&d<bd&&!fcLine(g,p).wall){bd=d;vis=p;}}
    if(!vis)return;
    let df=(bd<=2?1:bd<=3?0:bd<=4?-1:-2)+(vis.sn?-2:0)+(vis.mvd&&!vis.sn?1:0)+(vis.cv?-1:0)+(vis.av>=3?1:0);
    const c=rpgCheck(vis.ch,'sig',df),roll=r2(),dice=LD.slice(),ok=roll>=c.need;
    fcLogAdd({t:'chk',n:vis.n,lbl:'Sigilo ante '+g.n,need:c.need,dice,roll,ok,res:ok?'pasa inadvertido':'¡le han visto!'});
    if(!ok)fcAlert(g,esc(vis.n)+' ha sido descubierto.');
  });
}
function fcGuard(u){
  const r=fcReach(u);if(Math.random()<.5&&r.size){const k=pick([...r.keys()].filter(q=>{const [x,y]=q.split(',').map(Number);return Math.abs(x-u.x)<=1&&Math.abs(y-u.y)<=1;}));if(k){const [x,y]=k.split(',').map(Number);u.x=x;u.y=y;}}
}
function fcHack(u){
  const tm=FC.terms.find(t=>!t.done&&Math.max(Math.abs(t.x-u.x),Math.abs(t.y-u.y))<=1);
  if(!tm||u.ap<1)return 'Sin objetivo a tu lado';
  u.ap--;const sab=FC.k==='sab',c=rpgCheck(u.ch,sab?'arm':'tec',sab?0:(FC.df>1?1:0)),roll=r2(),dice=LD.slice(),ok=roll>=c.need;
  fcLogAdd({t:'chk',n:u.n,lbl:sab?'Colocar la carga':'Hackear el terminal',need:c.need,dice,roll,ok,res:ok?(sab?'carga colocada':'datos copiados'):'falla y hace ruido'});
  if(ok){tm.done=true;fcTxt(`<b>${esc(u.n)}</b> ${sab?'coloca la carga en un generador':'copia los datos del terminal'}.`+(FC.terms.every(t=>t.done)?' <b>¡Objetivo completo! Sal por el borde izquierdo.</b>':''));}
  else{const g=FC.units.filter(o=>o.side==='e'&&o.st==='ok'&&o.al===0&&fd(o,u)<=6)[0];if(g)fcAlert(g,'Un ruido ha delatado a '+esc(u.n)+'.');}
  return null;
}
function fcPhase(side){
  if(FC.over)return;
  if(side==='p'){
    FC.phase='p';FC.busy=false;
    FC.units.filter(u=>u.side==='p'&&u.st==='ok').forEach(u=>{u.ap=2;u.aim=0;u.cv=0;u.mvd=0;});
    const s=FC.units.find(u=>u.id===FC.sel&&u.st==='ok')||FC.units.find(u=>u.side==='p'&&u.st==='ok');FC.sel=s?s.id:null;FC.mode=null;
    fcRender();
  }else fcEnemyPhase();
}
function fcPhaseDone(side){
  if(FC.over)return;
  if(FC.second){fcRound();}else{FC.second=true;fcPhase(side==='p'?'e':'p');}
}
function fcEnemyPhase(){
  const F=FC;F.phase='e';F.busy=true;
  fcDetect();
  const q=F.units.filter(u=>u.side==='e'&&u.st==='ok');q.forEach(u=>{u.ap=2;u.aim=0;u.cv=0;u.mvd=0;});
  const step=i=>{if(FC!==F||F.over)return;
    if(i>=q.length){F.busy=false;fcPhaseDone('e');return;}
    const u=q[i];if(u.st==='ok')fcAI(u);if(FC!==F||fcCheck())return;fcRender();
    window.FCFAST?step(i+1):setTimeout(()=>step(i+1),380);};
  fcRender();window.FCFAST?step(0):setTimeout(()=>step(0),300);
}
function fcAfter(){
  if(fcCheck())return;
  fcRender();
  if(!FC.units.some(u=>u.side==='p'&&u.st==='ok'&&u.ap>0)){const F=FC;F.busy=true;if(window.FCFAST)fxEnd();else setTimeout(()=>{if(FC===F)fxEnd();},450);}
}
function fxEnd(){
  if(!FC||FC.over||FC.phase!=='p')return;
  FC.busy=false;
  FC.units.filter(u=>u.side==='c').forEach(fcClient);
  FC.sel=null;FC.mode=null;
  if(fcCheck())return;
  fcPhaseDone('p');
}
function fcCheck(){
  if(!FC||FC.over)return true;
  const ps=FC.units.filter(u=>u.side==='p'),cl=FC.units.find(u=>u.side==='c');
  if(!ps.some(u=>u.st==='ok')){fcFinish('lose');return true;}
  if(FC.k==='def'&&cl.st!=='ok'){fcFinish('lose','client');return true;}
  if(STL(FC.k)&&FC.terms.every(t=>t.done)&&ps.some(u=>u.st==='ok'&&u.x<=0)){fcFinish('win');return true;}
  if(FC.k==='esc'||FC.k==='hos'){
    if(cl.st!=='ok'){fcFinish('lose','client');return true;}
    if(!cl.bound&&(FC.k==='esc'?cl.x>=FC.C-1:cl.x<=0)){fcFinish('win');return true;}
  }
  if(FC.k==='bnt'&&FC.obj.st!=='ok'){fcFinish('win');return true;}
  if(FC.k==='ban'&&!FC.units.some(u=>u.side==='e'&&u.st==='ok')){fcFinish('win');return true;}
  if(FC.k==='crg'){const c=ps.find(u=>u.carry&&u.st==='ok');if(c&&c.x<=0){fcFinish('win');return true;}}
  return false;
}
/* creación de unidades y escenario */
function fcFoe(x,y,ob){
  const df=FC.df,pool=df===0?['pist','pist','smg']:df===1?['pist','smg','rif','sho']:['smg','rif','sho','snp','rif'];
  const L=df+(ob?1:0),nm=pick(['Matón','Bandido','Saqueador','Pistolero','Mercenario renegado','Contrabandista'])+' '+(FC.units.filter(u=>u.side==='e').length+1);
  const ch={name:ob?FC.job.tg:nm,at:{DEX:5+(ob?1:0)+(df>2?1:0),BOD:5},sk:{arm:L},tr:[],w:0};
  const hp=4+df+rnd(3)+(ob?3:0);
  return {id:++FC.uid,side:'e',ch,n:ch.name,x,y,ap:0,st:'ok',aim:0,cv:0,mvd:0,wi:0,carry:0,hp,mhp:hp,av:df>=2?(ob||df>2&&Math.random()<.4?1:0)+(df>2?1:0):0,wa:[pick(pool)],ob:!!ob};
}
function fcStart(job,ids){
  const C=11,R=9;
  FC={job,k:job.k,df:job.df,C,R,g:fcMap(C,R),round:0,log:[],uid:0,units:[],phase:null,sel:null,mode:null,over:false,cargo:null,max:job.k==='esc'||job.k==='hos'?14:job.k==='def'?9:STL(job.k)?22:20,busy:false,stealth:STL(job.k),alarm:false,terms:[],rein:0};
  const ws=ids.map(id=>S.warriors.find(w=>w.id===id)).filter(Boolean),ys=[R>>1,(R>>1)-2,(R>>1)+2,1,R-2];
  ws.forEach((w,i)=>{const e=eqOf(w),mhp=6+((w.at&&w.at.BOD)||5),hp=Math.max(3,mhp-w.w);
    FC.units.push({id:++FC.uid,side:'p',ch:w,wr:w,n:w.name.split(' ')[0],x:i%2?1:0,y:ys[i],ap:0,st:'ok',aim:0,cv:0,mvd:0,wi:0,carry:0,hp,hp0:hp,mhp,av:FA[e.ar].av,slow:FA[e.ar].slow||0,wa:[e.a,e.s],kit:e.kit});});
  const free=(x0,x1)=>{const L=[];for(let x=x0;x<=x1;x++)for(let y=0;y<R;y++)if(FC.g[y][x]===0&&!fcAt(x,y))L.push([x,y]);return L;};
  const take=(x0,x1)=>{const L=free(x0,x1);if(!L.length)return [x1,R>>1];const p=pick(L);return p;};
  const k=job.k,df=job.df;
  if(k==='bnt'){const [x,y]=take(C-3,C-1);FC.obj=fcFoe(x,y,true);FC.units.push(FC.obj);for(let i=0;i<1+Math.floor(df*.7);i++){const [a,b]=take(C-5,C-1);FC.units.push(fcFoe(a,b,false));}}
  else if(k==='ban'){const n=2+df;for(let i=0;i<n;i++){const [a,b]=take(C-5,C-1);FC.units.push(fcFoe(a,b,false));}}
  else if(k==='esc'||k==='hos'){
    const n=k==='esc'?2+(df>1?1:0):2+Math.floor(df*.7);
    for(let i=0;i<n;i++){const [a,b]=take(k==='esc'?5:C-4,C-2);FC.units.push(fcFoe(a,b,false));}
    const ch={name:k==='esc'?'VIP de '+job.cl:'Rehén',at:{DEX:5,BOD:4},sk:{},tr:[],w:0};
    if(k==='esc'){FC.units.push({id:++FC.uid,side:'c',ch,n:'VIP',x:0,y:R>>1,ap:0,st:'ok',aim:0,cv:0,mvd:0,wi:0,carry:0,hp:8,mhp:8,av:0,wa:['pist'],bound:false});const c=FC.units[FC.units.length-1];
      if(fcAt(0,R>>1)!==c){c.x=1;c.y=(R>>1)+1;}}
    else{const y=R>>1;FC.g[y][C-2]=0;FC.units.push({id:++FC.uid,side:'c',ch,n:'Rehén',x:C-2,y,ap:0,st:'ok',aim:0,cv:0,mvd:0,wi:0,carry:0,hp:8,mhp:8,av:0,wa:['pist'],bound:true});}
  }
  else if(k==='crg'){
    const n=2+Math.floor(df*.7);for(let i=0;i<n;i++){const [a,b]=take(C-5,C-1);FC.units.push(fcFoe(a,b,false));}
    let cp=null;for(let t=0;t<30&&!cp;t++){const [x,y]=take(C-4,C-2);if(!fcAt(x,y))cp=[x,y];}
    cp=cp||[C-2,R>>1];FC.g[cp[1]][cp[0]]=0;FC.cargo={x:cp[0],y:cp[1]};
  }
  else if(STL(k)){
    const n=3+Math.floor(df*.7);
    for(let i=0;i<n;i++){const [a,b]=take(6,C-1);const e=fcFoe(a,b,false);e.al=0;FC.units.push(e);}
    const nt=k==='sab'?2:1;
    for(let i=0;i<nt;i++){let tp=null;for(let t=0;t<40&&!tp;t++){const [x,y]=take(C-4,C-2);if(!fcAt(x,y)&&!FC.terms.some(q=>q.x===x&&q.y===y))tp=[x,y];}tp=tp||[C-2,(R>>1)+i];FC.g[tp[1]][tp[0]]=0;FC.terms.push({x:tp[0],y:tp[1],done:false});}
  }
  else if(k==='def'){
    const y=R>>1;FC.g[y][1]=0;FC.g[y][2]=0;
    FC.units.push({id:++FC.uid,side:'c',ch:{name:'Instalación de '+job.cl,at:{DEX:5,BOD:4},sk:{},tr:[],w:0},n:'Instalación',ic:'⚙',fx:1,x:1,y,ap:0,st:'ok',aim:0,cv:0,mvd:0,wi:0,carry:0,hp:14+df*2,mhp:14+df*2,av:1,wa:['pist'],bound:false});
    FC.units.filter(u=>u.side==='p').forEach((u,i)=>{u.x=3;u.y=[y,y-1,y+1][i]!=null?[y,y-1,y+1][i]:y;FC.g[u.y][3]=0;});
    for(let i=0;i<2+Math.floor(df*.7);i++){const [a,b]=take(C-4,C-1);FC.units.push(fcFoe(a,b,false));}
  }
  // las posiciones de unidades no pueden solaparse
  const occ=new Set();FC.units.forEach(u=>{let key=u.x+','+u.y;while(occ.has(key)){u.y=(u.y+1)%R;key=u.x+','+u.y;}occ.add(key);});
  closeModal();
  fcTxt(`<b>${JK[k].n}</b> — ${esc(job.cl)}. ${fcObjective()}`);
  fcRound();
}
const fcObjective=()=>({
  bnt:`Objetivo: reducir o capturar a <b>${FC&&FC.job.tg?esc(FC.job.tg):''}</b> (marcado con anillo).`,
  ban:'Objetivo: neutralizar a todos los bandidos.',
  esc:'Objetivo: que el VIP (amarillo) llegue vivo al borde derecho.',
  crg:'Objetivo: recoger el cargamento (▣) y llevarlo al borde izquierdo.',
  hos:'Objetivo: libera al rehén (amarillo, adyacente) y escóltalo al borde izquierdo.',
  inf:'Objetivo: llega sin ser visto al terminal (◈), hackéalo y vuelve al borde izquierdo. Los guardias duermen (z) hasta que te detecten.',
  sab:'Objetivo: coloca cargas en los dos generadores (◈) y vuelve al borde izquierdo. Evita la alarma.',
  def:'Objetivo: resiste 9 rondas y que la instalación (⚙) siga en pie.'
}[FC.k]);
/* final */
function fcFinish(res,why){
  if(HOOK.first('fc:finish',res,why))return;
  if(!FC||FC.over)return;FC.over=true;
  const job=FC.job,k=FC.k,lines=[];let pay=0;
  const ps=FC.units.filter(u=>u.side==='p');
  if(res==='win'){
    if(k==='bnt'){const alive=FC.obj.st==='cap';pay=Math.round(job.rew*(alive?1:.55)/500)*500;lines.push(`${esc(job.tg)} ${alive?'entregado <b>vivo</b>: cobras la recompensa completa':'abatido: cobras el 55 % de la recompensa'}.`);}
    else pay=job.rew;
    if(STL(k)&&!FC.alarm){pay=Math.round(pay*1.25/500)*500;lines.push('<span class="ok">Sin dar la alarma: +25 % de bonificación.</span>');ps.forEach(u=>{if(u.wr&&u.st==='ok')u.wr.xp=(u.wr.xp||0)+2;});}
    S.cb+=pay;lines.unshift(`<span class="ok">Trabajo cumplido.</span> ${esc(job.cl)} te paga <b>${fmt(pay)} C</b>.`);
    if(Math.random()<.5){const pool=[...Object.keys(FW).filter(x=>FW[x].c>0).map(x=>['w',x]),...Object.keys(FA).filter(x=>FA[x].c>0).map(x=>['a',x])],[t,it]=pick(pool);S.inv=S.inv||{};S.inv[it]=(S.inv[it]||0)+1;lines.push(`Botín: <b>${esc((t==='w'?FW:FA)[it].n)}</b> (a la Armería).`);}
  }else if(res==='lose'){
    const lost=Math.min(S.cb,(3+rnd(6))*1000);S.cb-=lost;
    lines.push(why==='client'?'<span class="bad">El cliente ha muerto.</span> El trabajo fracasa y no cobras.':'<span class="bad">Tu equipo ha caído.</span> Os dan por muertos y os despojan de '+fmt(lost)+' C.');
  }else if(res==='time')lines.push('<span class="bad">Se agota el tiempo.</span> El cliente da el trabajo por fracasado.');
  else lines.push('Abandonas el trabajo sin cobrar.');
  // heridas y bajas
  const dead=[];
  ps.forEach(u=>{const w=u.wr;if(!w)return;const e=eqOf(w);e.kit=u.kit;
    if(u.st==='down'){
      if(w.pc){w.w=Math.min(5,Math.max(w.w+2,4));lines.push(`${esc(w.name)} queda gravemente herido pero sobrevive.`);}
      else if(r2()<=4){w.w=6;dead.push(w);lines.push(`<span class="bad">${esc(w.name)} ha muerto.</span>`);}
      else{w.w=Math.min(5,Math.max(w.w+2,4));lines.push(`${esc(w.name)} queda gravemente herido.`);}
    }else{const add=Math.min(2,Math.floor((u.hp0-u.hp)*3/Math.max(1,u.mhp)));if(add>0){w.w=Math.min(w.pc?5:5,w.w+add);lines.push(`${esc(w.name)}: +${add} herida(s).`);}}
    if(res==='win'&&u.st==='ok')w.xp=(w.xp||0)+2;else if(u.st==='ok')w.xp=(w.xp||0)+1;
  });
  if(dead.length){dead.forEach(w=>{const mm=S.mechs.find(m=>m.pilot===w.id);if(mm)mm.pilot=null;});S.warriors=S.warriors.filter(w=>w.w<6);if(typeof autoRoles==='function')autoRoles(false);}
  S.jobs.list=S.jobs.list.filter(j=>j.id!==job.id);
  jlog(`Trabajo local (${JK[k].n}): ${res==='win'?'cumplido, +'+fmt(pay)+' C':res==='lose'?'fracaso':res==='time'?'tiempo agotado':'abandonado'}.`);
  const root=$('#fcroot');if(root)root.remove();
  FC=null;
  addDays(job.days);save();topBar();hubView();
  modal(`<h2>${JK[k].n}</h2>${lines.map(t=>`<p>${t}</p>`).join('')}<p class="sub">Pasan ${job.days} día(s).</p><div class="btns last"><button class="btn pri" data-act="close">Aceptar</button></div>`,true);
}
/* ---- interfaz ---- */
function fcLogH(e){
  if(e.t==='txt')return `<div class="fl">${e.m}</div>`;
  if(e.t==='init')return `<div class="fl"><b>Ronda ${e.round}</b> · iniciativa: tú ${diceH(e.pd)} = ${e.pa}, enemigos ${diceH(e.ed)} = ${e.ea} → empieza ${e.first==='p'?'<b class="p">tu equipo</b>':'<b class="e">el enemigo</b>'}.</div>`;
  if(e.t==='chk')return `<div class="fl"><b>${esc(e.n)}</b>: ${esc(e.lbl)} · necesita ${e.need}+ ${diceH(e.dice)} = <b>${e.roll}</b> ${e.ok?'<span class="ok">éxito</span>':'<span class="bad">fallo</span>'} (${esc(e.res)})</div>`;
  return `<div class="fl"><b style="color:var(--${e.sd==='p'?'friend':'enemy'})">${esc(e.n)}</b> → ${esc(e.tn)} · ${esc(e.wp)}<br><span class="sub">${esc(e.parts)} · necesita <b>${e.need}+</b></span> ${diceH(e.dice)} = <b>${e.roll}</b> ${e.ok?(e.dmg>0?`<span class="ok">impacto</span> daño ${e.raw}${e.av?'−'+e.av+' blindaje':''} = <b>${e.dmg}</b>`:'<span class="warn">impacto absorbido por el blindaje</span>'):'<span class="bad">fallo</span>'}</div>`;
}
function fcRender(){
  if(!FC)return;
  let r=$('#fcroot');if(!r){r=document.createElement('div');r.id='fcroot';r.className='fc';document.body.appendChild(r);}
  const sel=FC.units.find(u=>u.id===FC.sel&&u.st==='ok'),mine=FC.phase==='p'&&!FC.busy&&sel&&sel.ap>0;
  const reach=mine?fcReach(sel):new Map(),tg=new Map();
  if(mine){FC.units.forEach(t=>{if(t.side==='e'&&t.st==='ok'){if(FC.mode==='melee'){if(fd(sel,t)===1)tg.set(t.id,'cc');}else{const th=fcTH(sel,t);if(th.ok)tg.set(t.id,Math.round(th.p*100)+'%');}}});}
  const S0=Math.floor(Math.min(46,(Math.min(window.innerWidth||400,620)-20)/FC.C));
  let grid='';
  for(let y=0;y<FC.R;y++)for(let x=0;x<FC.C;x++){
    const v=FC.g[y][x],u=FC.units.find(q=>q.x===x&&q.y===y&&q.st==='ok'),dead=!u&&FC.units.find(q=>q.x===x&&q.y===y&&q.st!=='ok'&&q.st!=='fled');
    let c='ft k'+v;
    const ex=(FC.k==='esc'&&x===FC.C-1)||((FC.k==='crg'||FC.k==='hos')&&x===0)||(STL(FC.k)&&x===0&&FC.terms.every(t=>t.done));if(ex)c+=' ex';
    if(reach.has(x+','+y)&&!u)c+=' rc';if(sel&&sel.x===x&&sel.y===y)c+=' sl';if(u&&tg.has(u.id))c+=' tg';
    let inner='';
    if(FC.cargo&&FC.cargo.x===x&&FC.cargo.y===y)inner+='<span class="fcg2">▣</span>';
    const tm=FC.terms&&FC.terms.find(q=>q.x===x&&q.y===y);if(tm)inner+=`<span class="fcg2 tm${tm.done?' dn':''}">${tm.done?'✔':'◈'}</span>`;
    if(dead)inner+=`<i class="fu x">${dead.st==='cap'?'⛓':'✕'}</i>`;
    if(u){inner+=`<i class="fu ${u.side}${u.ob?' ob':''}${u.cv?' cv':''}">${u.ic?`<b class="fic">${u.ic}</b>`:u.bound?'⛓':avW(u.ch||{name:u.n+'#'+u.id},44)}</i>${FC.stealth&&u.side==='e'?`<span class="fal ${u.al===0?'z':'a'}">${u.al===0?'z':'!'}</span>`:''}<s class="fhb"><b style="width:${Math.round(100*u.hp/u.mhp)}%"></b></s>${u.carry?'<em style="left:1px;right:auto">▣</em>':''}${tg.has(u.id)?`<em>${tg.get(u.id)}</em>`:''}`;}
    grid+=`<div class="${c}" data-act="fxt" data-x="${x}" data-y="${y}" style="width:${S0}px;height:${S0}px">${inner}</div>`;
  }
  const wi=sel?sel.wi:0,fw=sel?FW[sel.wa[wi]]:null;
  const panel=sel?`<div class="card fcpanel" style="margin:6px 0"><div class="rowh"><div><b>${esc(sel.n)}</b> <span class="sub">PG ${sel.hp}/${sel.mhp} · blindaje ${sel.av} · PA ${sel.ap}/2${sel.cv?' · en cobertura':''}${sel.aim?' · apuntando':''}${sel.carry?' · lleva carga':''}${sel.sn?' · en sigilo':''}</span></div></div>
  <div class="btns" style="margin-top:6px">${sel.wa.map((w,i)=>`<button class="btn sm ${i===wi?'on':''}" data-act="fxw" data-i="${i}">${esc(FW[w].n)}</button>`).join('')}</div>
  <div class="btns" style="margin-top:6px"><button class="btn sm" data-act="fxaim" ${mine?'':'disabled'}>Apuntar</button><button class="btn sm" data-act="fxcov" ${mine?'':'disabled'}>Cobertura</button><button class="btn sm ${FC.mode==='melee'?'on':''}" data-act="fxmel" ${mine?'':'disabled'}>Cuerpo a cuerpo</button><button class="btn sm" data-act="fxkit" ${mine&&sel.kit>0?'':'disabled'}>Botiquín (${sel.kit})</button>${FC.units.some(c=>c.bound&&fd(sel,c)<=1)?`<button class="btn sm pri" data-act="fxfree" ${mine?'':'disabled'}>Liberar</button>`:''}${FC.stealth?`<button class="btn sm ${sel.sn?'on':''}" data-act="fxsn" ${mine?'':'disabled'}>Sigilo</button>${FC.terms.some(t=>!t.done&&fd(sel,t)<=1)?`<button class="btn sm pri" data-act="fxhack" ${mine?'':'disabled'}>${FC.k==='sab'?'Colocar carga':'Hackear'}</button>`:''}`:''}<button class="btn sm" data-act="fxskip" ${mine?'':'disabled'}>Pasar</button></div>
  <div class="sub" style="margin-top:6px">${FC.mode==='melee'?'Toca un enemigo adyacente (daño no letal).':'Toca una casilla azul para moverte (hasta '+fcMv(sel)+') o un enemigo con % para disparar con '+esc(fw.n)+'.'}</div></div>`:'';
  const alive=FC.units.filter(u=>u.side==='p');
  r.innerHTML=`<div class="fch"><div><b>${JK[FC.k].n}</b> <span class="chip">${JDIFF[FC.df]}</span><div class="sub">Ronda ${FC.round}/${FC.max}${FC.stealth?(FC.alarm?' · <b class="e">ALARMA</b>':' · <b class="p">Sin alarma</b>'):''} · ${FC.phase==='p'?'<b class="p">Tu turno</b>':'<b class="e">Turno enemigo…</b>'}</div></div><div style="display:flex;gap:6px"><button class="btn sm" data-act="fxlog">Tiradas</button><button class="btn sm dan" data-act="fxab">${FC.confAb?'¿Seguro?':'Abandonar'}</button></div></div>
  <div class="sub" style="margin-bottom:6px">${fcObjective()}</div><div class="fcg" style="grid-template-columns:repeat(${FC.C},${S0}px)">${grid}</div>${panel}
  <div class="btns" style="margin:6px 0"><button class="btn pri" data-act="fxend" ${FC.phase==='p'&&!FC.busy?'':'disabled'}>Terminar turno</button>${alive.map(u=>`<button class="btn sm ${FC.sel===u.id?'on':''}" data-act="fxsel" data-id="${u.id}" ${u.st==='ok'?'':'disabled'}>${esc(u.n)} ${u.hp}/${u.mhp}</button>`).join('')}</div>
  <div class="fllog">${FC.log.slice(0,7).map(fcLogH).join('')}</div>`;
}
function fcLogModal(){modal(`<h2>Registro de tiradas</h2>${FC.log.slice(0,60).map(fcLogH).join('')}<div class="btns last"><button class="btn pri" data-act="close">Cerrar</button></div>`);}
/* ---- armería ---- */
let ARM=null;
function armModal(){
  const w=S.warriors.find(x=>x.id===ARM)||pcW(),e=eqOf(w);ARM=w.id;S.inv=S.inv||{};
  const inv=Object.entries(S.inv).filter(([,n])=>n>0);
  const wl=Object.keys(FW),al=Object.keys(FA);
  modal(`<h2>Armería</h2><p class="sub">Fondos: <b>${fmt(S.cb)} C</b>. Todo personaje lleva el equipo básico de cazarrecompensas: ${BASEKIT}.</p>
  <div class="btns" style="margin-top:0">${S.warriors.map(x=>`<button class="btn sm ${x.id===w.id?'on':''}" data-act="arms" data-id="${x.id}">${esc(x.name.split(' ')[0])}</button>`).join('')}</div>
  <div class="card" style="margin-top:8px"><b>${esc(w.name)}</b><div class="sub">Principal: <b>${FW[e.a].n}</b> · Secundaria: <b>${FW[e.s].n}</b> · Armadura: <b>${FA[e.ar].n}</b> · Botiquines: <b>${e.kit}</b></div>
  <div class="btns"><button class="btn sm" data-act="armk" ${S.cb>=KITC&&e.kit<4?'':'disabled'}>Botiquín +1 (${fmt(KITC)} C)</button></div></div>
  <h3>Inventario (equipar a ${esc(w.name.split(' ')[0])})</h3>
  ${inv.map(([it,n])=>{const f=FW[it]||FA[it],isW=!!FW[it];return `<div class="card rowh"><div><b>${f.n}</b> ×${n}<div class="sub">${f.d}</div></div><div class="btns" style="margin:0">${isW?`<button class="btn sm" data-act="arme" data-it="${it}" data-sl="a">Principal</button><button class="btn sm" data-act="arme" data-it="${it}" data-sl="s">Secundaria</button>`:`<button class="btn sm" data-act="arme" data-it="${it}" data-sl="ar">Vestir</button>`}</div></div>`;}).join('')||'<div class="sub">Vacío. Compra equipo abajo o consigue botín en los trabajos.</div>'}
  <h3>Tienda</h3>
  ${[...wl,...al].filter(it=>(FW[it]||FA[it]).c>0).map(it=>{const f=FW[it]||FA[it];return `<div class="card rowh"><div><b>${f.n}</b><div class="sub">${FW[it]?`Daño ${f.dm} · alcance ${f.rg}`:`Blindaje ${f.av}`} · ${f.d}</div></div><button class="btn sm" data-act="armb" data-it="${it}" ${S.cb>=f.c?'':'disabled'}>${fmt(f.c)} C</button></div>`;}).join('')}
  <div class="btns last"><button class="btn" data-act="jobv">Trabajos</button><button class="btn pri" data-act="close">Cerrar</button></div>`);
}
function eqCard(w){const e=eqOf(w);return `<div class="card"><h3>Equipo</h3><div class="sub">${eqLine(w)}</div><div class="sub">Básico: ${BASEKIT}.</div></div>`;}
(function(){
  const _sh=sheetHTML;sheetHTML=function(w,r){return _sh(w,r)+(r?'':eqCard(w));};
  HOOK.on('view:contracts',h=>h.replace('<h2>Contratos</h2>','<h2>Contratos</h2>'+jobsCard()));
  HOOK.on('view:company',h=>h+jobsCard());
  const _mg=migrate;migrate=function(){_mg();fcMig();};
})();
Object.assign(ACT,{
  jobv(){jobsModal();},
  jobnew(){addDays(1);jobGen();save();topBar();hubView();jobsModal();},
  jobacc(d){const j=S.jobs.list.find(x=>x.id==d.id),pc=pcW();if(!j||!pc)return;SQ={jid:j.id,ids:[pc.id]};squadModal();},
  sqt(d){const id=+d.id,i=SQ.ids.indexOf(id);if(i>=0)SQ.ids.splice(i,1);else if(SQ.ids.length<3)SQ.ids.push(id);squadModal();},
  sqgo(){const j=S.jobs.list.find(x=>x.id===SQ.jid);if(!j||B||SB||FC)return;fcStart(j,SQ.ids);},
  fxt(d){
    if(!FC||FC.over||FC.phase!=='p'||FC.busy)return;
    const x=+d.x,y=+d.y,at=fcAt(x,y),sel=FC.units.find(u=>u.id===FC.sel&&u.st==='ok');
    if(at&&at.side==='p'){FC.sel=at.id;FC.mode=null;fcRender();return;}
    if(!sel||sel.ap<1){fcRender();return;}
    if(at&&at.side==='e'){const ok=FC.mode==='melee'?fcMelee(sel,at):fcShoot(sel,at);if(ok){FC.mode=null;fcAfter();}else fcRender();return;}
    if(at&&at.bound&&fd(sel,at)<=1){ACT.fxfree();return;}
    if(!at&&fcMove(sel,x,y)){fcAfter();return;}
    fcRender();
  },
  fxsel(d){if(!FC||FC.busy)return;FC.sel=+d.id;FC.mode=null;fcRender();},
  fxw(d){const u=FC&&FC.units.find(q=>q.id===FC.sel);if(u){u.wi=+d.i;fcRender();}},
  fxaim(){const u=FC&&FC.units.find(q=>q.id===FC.sel);if(u&&u.ap>0){u.ap--;u.aim=1;fcTxt(`<b>${esc(u.n)}</b> apunta con cuidado (−2 a la dificultad del siguiente disparo).`);fcAfter();}},
  fxcov(){const u=FC&&FC.units.find(q=>q.id===FC.sel);if(u&&u.ap>0){u.ap--;u.cv=1;fcTxt(`<b>${esc(u.n)}</b> se pone a cubierto (+2 para quien le dispare).`);fcAfter();}},
  fxmel(){if(FC){FC.mode=FC.mode==='melee'?null:'melee';fcRender();}},
  fxkit(){const u=FC&&FC.units.find(q=>q.id===FC.sel);if(!u)return;const m=fcHeal(u);if(m){fcTxt(m+'.');fcRender();}else fcAfter();},
  fxsn(){const u=FC&&FC.units.find(q=>q.id===FC.sel);if(u&&FC.stealth){u.sn=!u.sn;fcRender();}},
  fxhack(){const u=FC&&FC.units.find(q=>q.id===FC.sel);if(!u)return;const m=fcHack(u);if(m){fcTxt(m+'.');fcRender();}else fcAfter();},
  fxfree(){const u=FC&&FC.units.find(q=>q.id===FC.sel),c=FC&&FC.units.find(q=>q.bound&&u&&fd(u,q)<=1);if(u&&c&&u.ap>0){u.ap--;c.bound=false;fcTxt(`<b>${esc(u.n)}</b> libera al rehén. ¡Que llegue al borde izquierdo!`);fcAfter();}},
  fxskip(){const u=FC&&FC.units.find(q=>q.id===FC.sel);if(u){u.ap=0;fcAfter();}},
  fxend(){fxEnd();},
  fxlog(){if(FC)fcLogModal();},
  fxab(){if(!FC)return;if(FC.confAb)fcFinish('abort');else{FC.confAb=true;fcRender();}},
  armv(){ARM=ARM||(pcW()||{}).id;armModal();},
  arms(d){ARM=+d.id;armModal();},
  armb(d){const f=FW[d.it]||FA[d.it];if(!f||S.cb<f.c)return;S.cb-=f.c;S.inv[d.it]=(S.inv[d.it]||0)+1;save();topBar();armModal();},
  armk(){const w=S.warriors.find(x=>x.id===ARM),e=w&&eqOf(w);if(!e||S.cb<KITC||e.kit>=4)return;S.cb-=KITC;e.kit++;save();topBar();armModal();},
  arme(d){const w=S.warriors.find(x=>x.id===ARM),e=w&&eqOf(w);if(!e||!(S.inv[d.it]>0))return;S.inv[d.it]--;const old=e[d.sl];if(old)S.inv[old]=(S.inv[old]||0)+1;e[d.sl]=d.it;save();armModal();}
});

