/* ====== MINIJUEGOS DE CAMPO ======
   Motores genéricos con «piel» (iconos y textos) para los encargos de campo: pulso firme y puntería (mgHold),
   esquivar (mgLane), escalada (mgClimb), rutas con coste (mgRoute), triaje (mgTriage), rastro (mgTrail),
   búsqueda con sonda (mgSearch), observación (mgObserve), reparto de recursos (mgAlloc), emboscada (mgAmbush),
   sintonía (mgTune) y cableado (mgWire). Todos devuelven {score:0…1} con mgEnd. */
const mgxOpen=(p,html)=>{const h=mgHost();h.classList.add('on');h.innerHTML=`<div class="mgb"><h3>${esc(p.title||'')}</h3><p class="sub">${esc(p.intro||'')}</p>${html}</div>`;return h;};
const mg$=id=>document.getElementById(id);
const mgxBtn=(k,a,b,t,cls)=>`<button class="btn ${cls||''}" data-act="mgx" data-k="${k}" data-a="${a}" data-b="${b}">${t}</button>`;
Object.assign(ACT,{mgx(d){MGX&&MGX.on&&MGX.on(d.k,+d.a,+d.b);}});
const mgxShuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};

/* ---------- PULSO FIRME / PUNTERÍA: un cursor deriva; corrígelo con los propulsores ---------- */
function mgHold(p,done){
  const dim=p.dim||2,shoot=p.mode==='shoot',R=p.zone||.2,N=p.shots||3,T=(p.time||14)*1000,dr=p.drift||.02,mv=!!p.moving;
  let x=(Math.random()-.5)*1.2,y=dim===2?(Math.random()-.5)*1.2:0,vx=0,vy=0,t=0,inside=0,ticks=0,shots=0,hits=0,over=false,tx=0,ty=0;
  const pad=dim===2?`<div class="mgx-pad">${mgxBtn('n',0,-1,'▲')}<div>${mgxBtn('n',-1,0,'◀')}${mgxBtn('n',0,1,'▼')}${mgxBtn('n',1,0,'▶')}</div></div>`:`<div class="mgx-pad"><div>${mgxBtn('n',-1,0,'◀')}${mgxBtn('n',1,0,'▶')}</div></div>`;
  const h=mgxOpen(p,`<div class="mgx-field ${dim===1?'one':''}" id="mxf"><i class="z" id="mxz"></i><i class="c" id="mxc">${p.icon||'✚'}</i></div><div class="mg-time"><i id="mxt"></i></div><div class="sub" id="mgs"></div>${pad}${shoot?`<div class="btns">${mgxBtn('f',0,0,p.fire||TX('Disparar','Fire','Feuer'),'pri')}</div>`:''}`);
  const f=mg$('mxf'),z=mg$('mxz'),c=mg$('mxc');
  const dims=()=>{const r=f.getBoundingClientRect();return [r.width||560,r.height||(dim===2?220:46)];};
  const rd=(fw,fh)=>dim===1?R*fw/2*.7:R*Math.min(fw,fh)/2*1.15;
  const draw=()=>{const [fw,fh]=dims(),rad=rd(fw,fh);if(dim===1){z.style.width=rad*2+'px';z.style.height='100%';z.style.top='0';z.style.borderRadius='10px';}else{z.style.width=z.style.height=rad*2+'px';z.style.top=((ty+1)/2*fh-rad)+'px';}z.style.left=((tx+1)/2*fw-rad)+'px';c.style.left=((x+1)/2*100)+'%';c.style.top=dim===2?((y+1)/2*100)+'%':'50%';};
  const hitNow=()=>{const [fw,fh]=dims(),rad=rd(fw,fh);return Math.hypot((x-tx)*fw/2,dim===2?(y-ty)*fh/2:0)<=rad;};
  const fin=()=>{if(over)return;over=true;clearInterval(MGX.iv);mgEnd(done,{score:shoot?hits/N:inside/Math.max(1,ticks),hits,shots});};
  const upd=()=>{mg$('mgs').textContent=shoot?TX('Impactos: ','Hits: ','Treffer: ')+hits+'/'+shots+' · '+N:'';};
  MGX={iv:setInterval(()=>{if(over)return;t+=50;vx+=(Math.random()-.5)*dr*2;vy+=dim===2?(Math.random()-.5)*dr*2:0;vx*=.97;vy*=.97;x+=vx;y+=vy;
      if(Math.abs(x)>1){x=Math.sign(x);vx*=-.5;}if(Math.abs(y)>1){y=Math.sign(y);vy*=-.5;}
      if(mv){tx=Math.sin(t/900)*.55;ty=dim===2?Math.cos(t/1300)*.35:0;}
      if(!shoot){ticks++;if(hitNow())inside++;mg$('mxt').style.width=(100-t/T*100)+'%';if(t>=T)fin();}
      draw();},50),
    on(k,a,b){if(over)return;if(k==='n'){vx+=a*.07;vy+=b*.07;}else if(k==='f'){shots++;if(hitNow()){hits++;c.classList.add('hit');setTimeout(()=>c.classList.remove('hit'),200);}upd();mg$('mxt').style.width=(100-shots/N*100)+'%';if(shots>=N)setTimeout(fin,500);}}};
  draw();upd();
}

/* ---------- ESQUIVAR: avanza por carriles sorteando obstáculos ---------- */
function mgLane(p,done){
  const L=p.lanes||3,T=(p.time||16)*1000,lives=p.lives||2,obs=p.obs||['🧱'],sp=p.speed||.9;let lane=Math.floor(L/2),hits=0,t=0,over=false,nx=700,os=[];
  const rows=Array.from({length:L},(_,i)=>`<div class="ln" style="top:${i/L*100}%;height:${100/L}%"></div>`).join('');
  const h=mgxOpen(p,`<div class="mgx-lane" id="mxl">${rows}<span class="me" id="mxm">${p.icon||'🏃'}</span></div><div class="mg-time"><i id="mxt"></i></div><div class="sub" id="mgs"></div><div class="mgx-pad"><div>${mgxBtn('l',0,-1,'▲')}${mgxBtn('l',0,1,'▼')}</div></div>`);
  const me=mg$('mxm'),box=mg$('mxl');
  const place=()=>{me.style.top=(lane/L*100+50/L-9)+'%';};
  const fin=ok=>{if(over)return;over=true;clearInterval(MGX.iv);mgEnd(done,{score:ok?Math.max(0,(lives+1-hits)/(lives+1)):0,hits});};
  MGX={iv:setInterval(()=>{if(over)return;t+=50;nx-=50;
      if(nx<=0&&t<T-1500){nx=Math.max(380,820-(p.lvl||0)*25)+Math.random()*500;const a=Math.floor(Math.random()*L);const set=[a];if(L>2&&Math.random()<.3)set.push((a+1+Math.floor(Math.random()*(L-1)))%L);for(const ln of set){const e=document.createElement('span');e.className='ob';e.textContent=pick(obs);e.style.top=(ln/L*100+50/L-9)+'%';box.appendChild(e);os.push({e,x:100,ln,hit:false});}}
      for(const o of os){o.x-=sp*.5;o.e.style.left=o.x+'%';if(!o.hit&&o.ln===lane&&o.x<18&&o.x>6){o.hit=true;hits++;o.e.classList.add('x');me.classList.add('hurt');setTimeout(()=>me.classList.remove('hurt'),250);mg$('mgs').textContent=TX('Golpes: ','Hits: ','Treffer: ')+hits+'/'+(lives+1);if(hits>lives)return fin(false);}}
      os=os.filter(o=>{if(o.x<-8){o.e.remove();return false;}return true;});
      mg$('mxt').style.width=(100-t/T*100)+'%';if(t>=T)fin(true);},50),
    on(k,a,b){if(k==='l'&&!over){lane=Math.max(0,Math.min(L-1,lane+b));place();}}};
  place();mg$('mgs').textContent=TX('Golpes: ','Hits: ','Treffer: ')+'0/'+(lives+1);
}

/* ---------- ESCALADA: elige agarres con la fuerza que te queda ---------- */
function mgClimb(p,done){
  const R=p.rows||7,C=p.cols||4,S0=p.stamina||11;let r=0,c=Math.floor(C/2),st=S0,over=false;
  const wk=[];for(let i=0;i<R;i++){wk.push([]);for(let j=0;j<C;j++)wk[i].push(i>0&&i<R-1&&Math.random()<.28);}
  const gone=new Set();let tests=p.hint||0;
  const h=mgxOpen(p,`<div class="mg-grid mgx-cl" id="mxg"></div><div class="sub" id="mgs"></div>`);
  const draw=()=>{let o='';for(let i=R-1;i>=0;i--)for(let j=0;j<C;j++){const me=i===r&&j===c,gn=gone.has(i+','+j),dc=Math.abs(j-c),ok=!me&&!gn&&((i===r+1&&dc<=1)||(i===r+2&&dc===0)||(i===r&&dc===1)),warn=tests>0&&wk[i][j]&&i>r&&i<=r+2;
      o+=`<button class="${ok?'adj':''}" ${ok?`data-act="mgx" data-k="g" data-a="${i}" data-b="${j}"`:''}>${me?(p.icon||'🧗'):gn?'✖':i===R-1?(p.top||'⛳'):warn?'⚠️':(i===0?'▬':'🪨')}</button>`;}
    mg$('mxg').innerHTML=o;mg$('mxg').style.gridTemplateColumns=`repeat(${C},1fr)`;mg$('mgs').textContent=TX('Fuerza: ','Stamina: ','Kraft: ')+'█'.repeat(Math.max(0,st))+' '+st;};
  const fin=ok=>{if(over)return;over=true;mgEnd(done,{score:ok?.6+.4*Math.max(0,st)/S0:Math.min(.5,r/(R-1)*.5),st});};
  MGX={iv:0,on(k,a,b){if(over||k!=='g')return;const cost=a===r+2?2:1;st-=cost;if(wk[a][b]){st-=2;gone.add(a+','+b);}else{r=a;c=b;}if(r===R-1)return draw(),setTimeout(()=>fin(true),300);if(st<=0)return draw(),setTimeout(()=>fin(false),400);draw();}};
  draw();
}

/* ---------- RUTA: llega a la meta sin gastar más de lo que tienes ---------- */
function mgRoute(p,done){
  const W=p.w||7,H=p.h||5,cost=[];for(let i=0;i<H;i++){cost.push([]);for(let j=0;j<W;j++)cost[i].push(Math.random()<.16?9:1+Math.floor(Math.random()*3));}
  const sy=Math.floor(H/2),S=[0,sy],G=[W-1,sy];cost[sy][0]=0;cost[sy][W-1]=0;
  const dj=()=>{const d=Array.from({length:H},()=>Array(W).fill(1e9)),pr={};d[sy][0]=0;const q=[[0,0,sy]];while(q.length){q.sort((a,b)=>a[0]-b[0]);const [dd,x,y]=q.shift();if(dd>d[y][x])continue;for(const [ax,ay] of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+ax,ny=y+ay;if(nx<0||ny<0||nx>=W||ny>=H)continue;const nd=dd+cost[ny][nx];if(nd<d[ny][nx]){d[ny][nx]=nd;pr[nx+','+ny]=[x,y];q.push([nd,nx,ny]);}}}return {m:d[G[1]][G[0]],pr};};
  const {m,pr}=dj(),budget=Math.ceil(m*1.3)+Math.floor((p.lvl||0)/2);let pos=[0,sy],used=0,over=false,trail=new Set(['0,'+sy]);
  const star=new Set();if((p.hint||0)>0){let k=G[0]+','+G[1],n=0;while(pr[k]&&n<14){star.add(k);k=pr[k].join(',');n++;}}
  const h=mgxOpen(p,`<div class="mg-grid mgx-rt" id="mxg"></div><div class="sub" id="mgs"></div>`);
  const draw=()=>{let o='';for(let y=0;y<H;y++)for(let x=0;x<W;x++){const me=pos[0]===x&&pos[1]===y,ad=Math.abs(pos[0]-x)+Math.abs(pos[1]-y)===1,cs=cost[y][x],isG=x===G[0]&&y===G[1],bad=cs===9;
      o+=`<button class="${ad?'adj':''} ${trail.has(x+','+y)?'vis2':''}" ${ad?`data-act="mgx" data-k="m" data-a="${x}" data-b="${y}"`:''} style="${bad?'background:#3a1a17':''}">${me?(p.icon||'🚀'):isG?(p.goal||'🎯'):bad?(p.haz||'⚠️'):`<small>${cs||''}</small>`}${star.has(x+','+y)&&!me?'<sup>★</sup>':''}</button>`;}
    mg$('mxg').innerHTML=o;mg$('mxg').style.gridTemplateColumns=`repeat(${W},1fr)`;mg$('mgs').textContent=(p.unit||TX('Coste','Cost','Kosten'))+': '+used+' / '+budget;};
  const fin=ok=>{if(over)return;over=true;const sc=ok?(used<=m*1.05?1:.5+.5*(budget-used)/Math.max(1,budget-m)):Math.min(.35,.35*(1-pos[1]/H));mgEnd(done,{score:Math.max(0,Math.min(1,ok?sc:.2)),used,best:m});};
  MGX={iv:0,on(k,a,b){if(over||k!=='m')return;used+=cost[b][a];pos=[a,b];trail.add(a+','+b);draw();if(a===G[0]&&b===G[1])setTimeout(()=>fin(true),300);else if(used>budget)setTimeout(()=>fin(false),400);}};
  draw();
}

/* ---------- TRIAJE: mantén las constantes del paciente con vida ---------- */
function mgTriage(p,done){
  const T=(p.time||18)*1000,V=p.vitals||[],tr=p.treat||[];const v=V.map(x=>({...x,val:78,rate:x.rate*(0.85+Math.random()*.3)})),cd=tr.map(()=>0);let t=0,over=false,dead=false;
  const h=mgxOpen(p,`<div class="mgx-vit">${v.map((x,i)=>`<div class="vt"><span>${x.e} ${esc(x.n)}</span><div class="mg-time"><i id="vt${i}"></i></div></div>`).join('')}</div><div class="mg-time"><i id="mxt"></i></div><div class="btns" id="mxb">${tr.map((x,i)=>mgxBtn('t',i,0,x.e+' '+esc(x.n))).join('')}</div><div class="sub" id="mgs"></div>`);
  const draw=()=>{v.forEach((x,i)=>{const b=mg$('vt'+i);b.style.width=Math.max(0,x.val)+'%';b.style.background=x.val>50?'#4dff9a':x.val>25?'#ffb23d':'#ff5a42';});[...mg$('mxb').children].forEach((b,i)=>b.disabled=cd[i]>0||over);};
  const fin=()=>{if(over)return;over=true;clearInterval(MGX.iv);const avg=v.reduce((a,x)=>a+Math.max(0,x.val),0)/v.length;mgEnd(done,{score:dead?Math.min(.4,t/T*.4):.55+.45*avg/100,avg});};
  MGX={iv:setInterval(()=>{if(over)return;t+=100;v.forEach(x=>{x.val-=x.rate*.1;if(x.val<=0){dead=true;}});for(let i=0;i<cd.length;i++)if(cd[i]>0)cd[i]=Math.max(0,cd[i]-100);mg$('mxt').style.width=(100-t/T*100)+'%';draw();if(dead){mg$('mgs').textContent=TX('Pierdes al paciente…','You are losing the patient…','Du verlierst den Patienten…');setTimeout(fin,300);over=false;}else if(t>=T)fin();},100),
    on(k,i){if(over||k!=='t'||cd[i]>0)return;const x=tr[i];x.fix.forEach(([vi,amt])=>{v[vi].val=Math.min(100,v[vi].val+amt);});if(x.cost)x.cost.forEach(([vi,amt])=>{v[vi].val-=amt;});cd[i]=x.cd||2200;draw();}};
  draw();
}

/* ---------- RASTRO: sigue las huellas, cada una apunta a la siguiente ---------- */
function mgTrail(p,done){
  const W=p.w||7,H=p.h||5,fails=p.fails||4;let cur=[0,1+Math.floor(Math.random()*(H-2))];const path=[cur.slice()];
  while(path.length<W+2&&cur[0]<W-1){const mv=[[1,0],[1,0],[0,1],[0,-1]].filter(([a,b])=>{const nx=cur[0]+a,ny=cur[1]+b;return nx>=0&&nx<W&&ny>=0&&ny<H&&!path.some(q=>q[0]===nx&&q[1]===ny)&&!(b&&path.length>1&&path[path.length-2][1]===ny&&false);});if(!mv.length)break;const [a,b]=mv[Math.floor(Math.random()*mv.length)];cur=[cur[0]+a,cur[1]+b];path.push(cur.slice());}
  const AR={'1,0':'➡️','0,1':'⬇️','0,-1':'⬆️','-1,0':'⬅️'};let idx=0,errs=0,over=false,found=[path[0]],bad=new Set();
  const h=mgxOpen(p,`<div class="mg-grid mgx-rt" id="mxg"></div><div class="sub" id="mgs"></div>`);
  const draw=()=>{let o='';for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=found.findIndex(q=>q[0]===x&&q[1]===y),last=k>=0&&k===idx&&idx<path.length-1;
      const ic=k<0?'':k===path.length-1?(p.goal||'🏁'):last?AR[(path[k+1][0]-x)+','+(path[k+1][1]-y)]:(p.mark||'🐾');
      o+=`<button class="${bad.has(x+','+y)?'vis':''}" ${!over?`data-act="mgx" data-k="c" data-a="${x}" data-b="${y}"`:''} style="cursor:pointer">${ic}${bad.has(x+','+y)?'✖':''}</button>`;}
    mg$('mxg').innerHTML=o;mg$('mxg').style.gridTemplateColumns=`repeat(${W},1fr)`;mg$('mgs').textContent=TX('Pistas falsas: ','Wrong tries: ','Fehlversuche: ')+errs+'/'+fails;};
  const fin=ok=>{if(over)return;over=true;mgEnd(done,{score:ok?Math.max(.4,1-errs/(fails+1)):Math.min(.4,idx/path.length*.5),errs});};
  MGX={iv:0,on(k,a,b){if(over||k!=='c')return;const nx=path[idx+1];if(nx&&nx[0]===a&&nx[1]===b){idx++;found.push(nx.slice());draw();if(idx>=path.length-1)setTimeout(()=>fin(true),350);}else if(!bad.has(a+','+b)&&!found.some(q=>q[0]===a&&q[1]===b)){errs++;bad.add(a+','+b);draw();if(errs>fails)setTimeout(()=>fin(false),400);}}};
  draw();
}

/* ---------- SONDEO / REGISTRO: busca lo escondido con sondas limitadas ---------- */
function mgSearch(p,done){
  const W=p.w||6,H=p.h||4,K=p.items||1,P=p.probes||8,warm=(p.hint||0)>0,cells=p.cells||['▫️'];let used=0,found=0,over=false;const tg=new Set();while(tg.size<K)tg.add(Math.floor(Math.random()*W)+','+Math.floor(Math.random()*H));
  const tgs=[...tg].map(s=>s.split(',').map(Number)),res={},look=Array.from({length:W*H},()=>pick(cells));
  const h=mgxOpen(p,`<div class="mg-grid mgx-rt" id="mxg"></div><div class="sub" id="mgs"></div>`);
  const draw=()=>{let o='';for(let y=0;y<H;y++)for(let x=0;x<W;x++){const r=res[x+','+y];o+=`<button ${r||over?'':`data-act="mgx" data-k="s" data-a="${x}" data-b="${y}"`} style="cursor:pointer;${r==='hit'?'background:#173a28':r?'opacity:.7':''}">${r==='hit'?(p.found||'✅'):r?(warm?r:'·'):look[y*W+x]}</button>`;}
    mg$('mxg').innerHTML=o;mg$('mxg').style.gridTemplateColumns=`repeat(${W},1fr)`;mg$('mgs').textContent=(p.probe||TX('Sondeos','Probes','Sonden'))+': '+(P-used)+' · '+(p.what||TX('Hallados','Found','Gefunden'))+': '+found+'/'+K;};
  const fin=()=>{if(over)return;over=true;mgEnd(done,{score:found/K*(found===K?(.7+.3*(P-used)/P):.85),found});};
  MGX={iv:0,on(k,a,b){if(over||k!=='s')return;used++;const hit=tgs.some(q=>q[0]===a&&q[1]===b&&!res[a+','+b]);if(hit){found++;res[a+','+b]='hit';}else{const d=Math.min(...tgs.filter(q=>res[q[0]+','+q[1]]!=='hit').map(q=>Math.abs(q[0]-a)+Math.abs(q[1]-b)),9);res[a+','+b]=d<=1?'🔥':d<=2?'🟧':'🟦';}draw();if(found>=K||used>=P)setTimeout(fin,450);}};
  draw();
}

/* ---------- OBSERVAR: señala a quien se delata ---------- */
function mgObserve(p,done){
  const N=p.n||8,K=p.sus||3,T=(p.time||22)*1000,noise=Math.max(.04,.16-(p.lvl||0)*.02),face=p.faces||['🧔','👩','🧑','👴','👩‍🦰','🧓','👨‍💼','👩‍💼','🧑‍🦱','👱'],tell=p.tells||[],calm=p.calm||[];
  const sus=new Set();while(sus.size<K)sus.add(Math.floor(Math.random()*N));const mk=new Set();let t=0,over=false;const cur=Array(N).fill(0).map(()=>'');
  const h=mgxOpen(p,`<div class="mgx-guests" id="mxg"></div><div class="mg-time"><i id="mxt"></i></div><div class="btns">${mgxBtn('d',0,0,p.alarm||TX('Dar aviso','Raise the alarm','Alarm geben'),'pri')}</div><div class="sub" id="mgs"></div>`);
  const draw=()=>{mg$('mxg').innerHTML=cur.map((c,i)=>`<button class="${mk.has(i)?'on':''}" data-act="mgx" data-k="m" data-a="${i}" data-b="0"><b>${face[i%face.length]}</b><span>${c}</span></button>`).join('');mg$('mgs').textContent=TX('Marcados: ','Marked: ','Markiert: ')+mk.size;};
  const tick=()=>{for(let i=0;i<N;i++){const q=sus.has(i)?.55:noise;cur[i]=Math.random()<q?pick(tell):pick(calm);}draw();};
  const fin=()=>{if(over)return;over=true;clearInterval(MGX.iv);let ok=0,bad=0;mk.forEach(i=>sus.has(i)?ok++:bad++);mgEnd(done,{score:Math.max(0,(ok-bad*.5)/K),ok,bad});};
  MGX={iv:setInterval(()=>{if(over)return;t+=1700;if(t>=T)return fin();mg$('mxt').style.width=(100-t/T*100)+'%';tick();},1700),
    on(k,a){if(over)return;if(k==='m'){mk.has(a)?mk.delete(a):mk.add(a);draw();}else if(k==='d')fin();}};
  tick();
}

/* ---------- REPARTO: distribuye tus recursos según lo que pide cada frente ---------- */
function mgAlloc(p,done){
  const it=p.items,T=p.total||10,sum=it.reduce((a,x)=>a+x.need,0),ideal=it.map(x=>T*x.need/sum),al=it.map(()=>0),show=(p.hint||0)>0;let over=false;
  const h=mgxOpen(p,`<div class="mgx-al" id="mxg"></div><div class="sub" id="mgs"></div><div class="btns">${mgxBtn('ok',0,0,p.ok||TX('Confirmar','Confirm','Bestätigen'),'pri')}</div>`);
  const draw=()=>{const left=T-al.reduce((a,b)=>a+b,0);mg$('mxg').innerHTML=it.map((x,i)=>`<div class="al"><span>${x.e} ${esc(x.n)}</span><em>${'●'.repeat(x.need)}${show?' ≈'+ideal[i].toFixed(1):''}</em>${mgxBtn('a',i,-1,'−')}<b>${al[i]}</b>${mgxBtn('a',i,1,'+')}</div>`).join('');mg$('mgs').textContent=(p.unit||TX('Disponible','Available','Verfügbar'))+': '+left;};
  MGX={iv:0,on(k,a,b){if(over)return;if(k==='a'){const left=T-al.reduce((x,y)=>x+y,0);if(b>0&&left<=0)return;if(b<0&&al[a]<=0)return;al[a]+=b;draw();}else if(k==='ok'){over=true;const err=ideal.reduce((s,x,i)=>s+Math.abs(x-al[i]),0),left=T-al.reduce((x,y)=>x+y,0);mgEnd(done,{score:Math.max(0,1-(err+left)/(T*.9)),err});}}};
  draw();
}

/* ---------- EMBOSCADA: sitúa tus pelotones para cubrir la ruta enemiga ---------- */
function mgAmbush(p,done){
  const W=7,H=5,K=p.k||3;let y=1+Math.floor(Math.random()*(H-2));const route=[[0,y]];for(let x=1;x<W;x++){if(Math.random()<.45){const ny=Math.max(0,Math.min(H-1,y+(Math.random()<.5?-1:1)));if(ny!==y){y=ny;route.push([x-1,y]);}}route.push([x,y]);}
  const rs=new Set(route.map(q=>q[0]+','+q[1])),cov=sel=>{const c=new Set();for(const [sx,sy] of sel)for(const [rx,ry] of route)if(Math.abs(rx-sx)<=1&&Math.abs(ry-sy)<=1)c.add(rx+','+ry);return c.size;};
  const free=[];for(let j=0;j<H;j++)for(let i=0;i<W;i++)if(!rs.has(i+','+j))free.push([i,j]);
  let best=0;const rec=(s,st)=>{if(s.length===K){best=Math.max(best,cov(s));return;}for(let q=st;q<free.length;q++)rec(s.concat([free[q]]),q+1);};rec([],0);
  let pl=[],over=false;
  const h=mgxOpen(p,`<div class="mg-grid mgx-rt" id="mxg"></div><div class="sub" id="mgs"></div><div class="btns">${mgxBtn('ok',0,0,p.ok||TX('Dar la orden','Give the order','Befehl geben'),'pri')}${mgxBtn('rs',0,0,TX('Reiniciar','Reset','Zurücksetzen'))}</div>`);
  const draw=()=>{let o='';for(let j=0;j<H;j++)for(let i=0;i<W;i++){const r=rs.has(i+','+j),u=pl.some(q=>q[0]===i&&q[1]===j),c=!r&&!u&&pl.length&&false;o+=`<button style="cursor:pointer;${r?'background:rgba(255,90,66,.28)':u?'background:#173a28':''}" ${over||r?'':`data-act="mgx" data-k="p" data-a="${i}" data-b="${j}"`}>${u?(p.unit||'🪖'):r?(route[0][0]===i&&route[0][1]===j?(p.foe||'👹'):'·'):''}</button>`;}
    mg$('mxg').innerHTML=o;mg$('mxg').style.gridTemplateColumns=`repeat(${W},1fr)`;mg$('mgs').textContent=TX('Pelotones: ','Squads: ','Trupps: ')+(K-pl.length)+' · '+TX('Ruta cubierta: ','Route covered: ','Route abgedeckt: ')+cov(pl)+'/'+route.length;};
  MGX={iv:0,on(k,a,b){if(over)return;if(k==='p'){const i=pl.findIndex(q=>q[0]===a&&q[1]===b);if(i>=0)pl.splice(i,1);else if(pl.length<K)pl.push([a,b]);draw();}else if(k==='rs'){pl=[];draw();}else if(k==='ok'&&pl.length){over=true;mgEnd(done,{score:Math.min(1,cov(pl)/best)});}}};
  draw();
}

/* ---------- SINTONÍA: ajusta cada dial hasta que la señal entra limpia ---------- */
function mgTune(p,done){
  const n=p.n||3,names=p.names||[],tg=Array.from({length:n},()=>15+Math.floor(Math.random()*70)),val=Array(n).fill(50);let over=false;
  const h=mgxOpen(p,`<div class="mgx-tune">${tg.map((t,i)=>`<div><span>${esc(names[i]||('#'+(i+1)))}</span><input type="range" min="0" max="100" value="50" id="tn${i}"><b id="tb${i}">▁▁▁▁▁</b></div>`).join('')}</div><div class="btns">${mgxBtn('ok',0,0,p.ok||TX('Transmitir','Transmit','Senden'),'pri')}</div><div class="sub" id="mgs"></div>`);
  const sig=i=>Math.max(0,1-Math.abs(val[i]-tg[i])/(p.range||30));
  const paint=()=>{val.forEach((v,i)=>{const s=sig(i),k=Math.round(s*5);mg$('tb'+i).textContent='▇'.repeat(k)+'▁'.repeat(5-k);mg$('tb'+i).style.color=s>.85?'#4dff9a':s>.4?'#ffb23d':'#ff5a42';});};
  tg.forEach((t,i)=>mg$('tn'+i).addEventListener('input',e=>{val[i]=+e.target.value;paint();}));
  MGX={iv:0,on(k){if(over||k!=='ok')return;over=true;mgEnd(done,{score:val.reduce((a,v,i)=>a+sig(i),0)/n});}};
  paint();
}

/* ---------- CABLEADO: conecta cada borne con su pareja antes de que se acabe el tiempo ---------- */
function mgWire(p,done){
  const n=p.n||5,T=(p.time||24)*1000,fails=p.fails||3,cols=p.cols||['#ff5a42','#ffb23d','#4dff9a','#3cd8ff','#b07aff','#ff7ac8'],lab=p.labels||[];let sel=-1,done0=new Set(),errs=0,t=0,over=false;
  const L=Array.from({length:n},(_,i)=>i),R=mgxShuf(L.slice());
  const h=mgxOpen(p,`<div class="mgx-wire"><div id="wl"></div><div id="wr"></div></div><div class="mg-time"><i id="mxt"></i></div><div class="sub" id="mgs"></div>`);
  const draw=()=>{mg$('wl').innerHTML=L.map(i=>`<button ${done0.has(i)?'disabled':`data-act="mgx" data-k="l" data-a="${i}" data-b="0"`} style="background:${cols[i%cols.length]};${sel===i?'outline:3px solid #fff':''}">${esc(lab[i]||'')}</button>`).join('');
    mg$('wr').innerHTML=R.map(i=>`<button ${done0.has(i)?'disabled':`data-act="mgx" data-k="r" data-a="${i}" data-b="0"`} style="background:${cols[i%cols.length]}">${esc(lab[i]||'')}</button>`).join('');mg$('mgs').textContent=TX('Errores: ','Errors: ','Fehler: ')+errs+'/'+fails+' · '+done0.size+'/'+n;};
  const fin=ok=>{if(over)return;over=true;clearInterval(MGX.iv);mgEnd(done,{score:ok?Math.max(.45,1-errs/(fails+1)):done0.size/n*.5,errs});};
  MGX={iv:setInterval(()=>{if(over)return;t+=100;mg$('mxt').style.width=(100-t/T*100)+'%';if(t>=T)fin(false);},100),
    on(k,a){if(over)return;if(k==='l'){sel=a;draw();}else if(k==='r'&&sel>=0){if(sel===a){done0.add(a);sel=-1;draw();if(done0.size>=n)setTimeout(()=>fin(true),300);}else{errs++;sel=-1;draw();if(errs>fails)fin(false);}}}};
  draw();
}
