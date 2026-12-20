/* ====== Minijuegos 3D, tanda 4: registros, ruta, triaje, reparto y subasta ====== */
function mg3Run(G,fn){let last=performance.now();const t=G.tick;G.tick=()=>{const n=performance.now(),dt=Math.min(.2,(n-last)/1000);last=n;if(!G.stop)fn(dt);t();};}
const mg3Bar=(g,x,y,w,h,k,col)=>{g.fillStyle='#223';g.fillRect(x,y,w,h);g.fillStyle=col||(k<.25?'#ff5a42':k<.5?'#ffb23d':'#4dff9a');g.fillRect(x,y,w*Math.max(0,Math.min(1,k)),h);};
const mg3Intro=p=>p.intro||p.sub||'';

/* --- REGISTROS --- */
const _mgLogs2D=mgLogs;
mgLogs=function(p,done){
  if(!mg3OK())return _mgLogs2D(p,done);const host=mgHost();if(host){host.innerHTML='';host.classList.remove('on');}
  const n=p.n||4,me='USR-'+(1000+Math.floor(Math.random()*8999)),tot=12,idx=new Set();while(idx.size<n)idx.add(Math.floor(Math.random()*tot));
  const lines=Array.from({length:tot},(_,i)=>{const t=String(1+Math.floor(Math.random()*5)).padStart(2,'0')+':'+String(Math.floor(Math.random()*60)).padStart(2,'0'),u=idx.has(i)?me:'USR-'+(1000+Math.floor(Math.random()*8999)),a=pick(['acceso /srv/datos','lectura /etc/red','login consola','copia /backup','consulta nómina']);return `${t}  ${u}  ${a}`;});
  let left=(p.time||22)*1000,over=false;const t0=left,found=new Set(),bad=new Set(),to=[];
  const G=mg3Game(4.2,2.9,1024,704,(g)=>{mg3Head(g,p.title||'Borrar los registros',TX('Tu identificador es ','Your ID is ','Deine Kennung: ')+me+TX('. Borra todas las líneas que lo contienen.','. Delete every line that contains it.','. Lösche alle Zeilen damit.'));
    mg3Bar(g,0,104,1024,14,left/t0);g.textAlign='center';g.font='700 26px system-ui';g.fillStyle='#ffd23f';g.fillText(found.size+'/'+n,512,690);
    G.btns.forEach((b,i)=>{b.fillcol=found.has(i)?'#14532d':bad.has(i)?'#5b1a1a':null;b.col=found.has(i)?'#4dff9a':bad.has(i)?'#ff5a42':'#33475b';});},(b)=>pk(b.id));
  lines.forEach((l,i)=>{G.btn(30+(i%2)*490,134+Math.floor(i/2)*92,474,78,l,'#33475b',i);G.btns[i].fs=24;});
  const fin=()=>{if(over)return;over=true;mgEnd(done,{score:found.size/n,found:found.size,n});};
  const pk=i=>{if(over||found.has(i)||bad.has(i))return;if(idx.has(i)){found.add(i);if(found.size===n){over=true;to.push(setTimeout(()=>mgEnd(done,{score:1,found:n,n}),600));}}else{bad.add(i);left-=3000;}};
  mg3Run(G,dt=>{if(!over){left-=dt*1000;if(left<=0){left=0;fin();}}});
  MGX={iv:0,drive:true,camY:G.L.s.py,look:false,to,pick:pk,off(){G.off();},dbg:{idx}};MGX.raf=requestAnimationFrame(G.tick);
};

/* --- RUTA --- */
const _mgRoute2D=mgRoute;
mgRoute=function(p,done){
  if(!mg3OK())return _mgRoute2D(p,done);const host=mgHost();if(host){host.innerHTML='';host.classList.remove('on');}
  const W=p.w||7,H=p.h||5,cost=[];for(let i=0;i<H;i++){cost.push([]);for(let j=0;j<W;j++)cost[i].push(Math.random()<.16?9:1+Math.floor(Math.random()*3));}
  const sy=Math.floor(H/2),G0=[W-1,sy];cost[sy][0]=0;cost[sy][W-1]=0;
  const d=Array.from({length:H},()=>Array(W).fill(1e9)),pr={};d[sy][0]=0;const q=[[0,0,sy]];while(q.length){q.sort((a,b)=>a[0]-b[0]);const [dd,x,y]=q.shift();if(dd>d[y][x])continue;for(const [ax,ay] of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+ax,ny=y+ay;if(nx<0||ny<0||nx>=W||ny>=H)continue;const nd=dd+cost[ny][nx];if(nd<d[ny][nx]){d[ny][nx]=nd;pr[nx+','+ny]=[x,y];q.push([nd,nx,ny]);}}}
  const m=d[G0[1]][G0[0]],budget=Math.ceil(m*1.3)+Math.floor((p.lvl||0)/2);let pos=[0,sy],used=0,over=false;const trail=new Set(['0,'+sy]),star=new Set(),to=[];
  if((p.hint||0)>0){let k=G0[0]+','+G0[1],c=0;while(pr[k]&&c<14){star.add(k);k=pr[k].join(',');c++;}}
  const cw=Math.min(130,Math.floor(940/W)),ch=Math.min(96,Math.floor(440/H)),x0=(1024-W*cw)/2,y0=140;
  const G=mg3Game(4.2,2.9,1024,704,(g)=>{mg3Head(g,p.title||'Ruta',mg3Intro(p));g.textAlign='center';g.font='700 28px system-ui';g.fillStyle=used>budget*.85?'#ff5a42':'#ffd23f';g.fillText((p.unit||TX('Coste','Cost','Kosten'))+': '+used+' / '+budget,512,y0+H*ch+50);
    G.btns.forEach(b=>{const [x,y]=b.id,me=pos[0]===x&&pos[1]===y,isG=x===G0[0]&&y===G0[1],bd=cost[y][x]===9,ad=Math.abs(pos[0]-x)+Math.abs(pos[1]-y)===1;
      b.label=me?(p.icon||'🚀'):isG?(p.goal||'🎯'):bd?(p.haz||'⚠️'):(cost[y][x]||'')+(star.has(x+','+y)?'★':'');b.off=!ad;b.off=false;b.fillcol=bd?'#3a1a17':trail.has(x+','+y)?'#1d3a2b':null;b.col=ad?'#ffd23f':'#33475b';b.dim=!ad&&!me;});},(b)=>go(b.id[0],b.id[1]));
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){G.btn(x0+x*cw+4,y0+y*ch+4,cw-8,ch-8,'','#33475b',[x,y]);}
  G.btns.forEach(b=>b.fs=36);
  const fin=ok=>{if(over)return;over=true;const sc=ok?(used<=m*1.05?1:.5+.5*(budget-used)/Math.max(1,budget-m)):Math.min(.35,.35*(1-pos[1]/H));mgEnd(done,{score:Math.max(0,Math.min(1,ok?sc:.2)),used,best:m});};
  const go=(a,b)=>{if(over||Math.abs(pos[0]-a)+Math.abs(pos[1]-b)!==1)return;used+=cost[b][a];pos=[a,b];trail.add(a+','+b);if(a===G0[0]&&b===G0[1])to.push(setTimeout(()=>fin(true),350));else if(used>budget)to.push(setTimeout(()=>fin(false),450));};
  MGX={iv:0,drive:true,camY:G.L.s.py,look:false,to,on(k,a,b){if(k==='m')go(a,b);},off(){G.off();},dbg:{go,get pos(){return pos;}}};MGX.raf=requestAnimationFrame(G.tick);
};

/* --- TRIAJE --- */
const _mgTriage2D=mgTriage;
mgTriage=function(p,done){
  if(!mg3OK())return _mgTriage2D(p,done);const host=mgHost();if(host){host.innerHTML='';host.classList.remove('on');}
  const T=(p.time||18)*1000,V=p.vitals||[],tr=p.treat||[];const v=V.map(x=>({...x,val:78,rate:x.rate*(.85+Math.random()*.3)})),cd=tr.map(()=>0);let t=0,over=false,dead=false,msg='',to=[];
  const G=mg3Game(4.2,2.9,1024,704,(g)=>{mg3Head(g,p.title||'Triaje',mg3Intro(p));
    v.forEach((x,i)=>{const y=134+i*64;g.textAlign='left';g.font='26px system-ui,"Segoe UI Emoji","Noto Color Emoji"';g.fillStyle='#e9eef4';g.fillText(x.e+' '+x.n,40,y+24);mg3Bar(g,330,y+4,640,26,x.val/100);});
    mg3Bar(g,0,104,1024,14,1-t/T,'#3cd8ff');g.textAlign='center';g.font='700 26px system-ui';g.fillStyle='#ff5a42';g.fillText(msg,512,690);
    G.btns.forEach((b,i)=>{b.off=cd[i]>0||over;});},(b)=>treat(b.id));
  const bw=Math.min(300,(984-(tr.length-1)*14)/tr.length);tr.forEach((x,i)=>{G.btn(20+i*(bw+14),500,bw,110,x.e+' '+x.n,'#4dff9a',i);G.btns[i].fs=26;});
  const fin=()=>{if(over)return;over=true;const avg=v.reduce((a,x)=>a+Math.max(0,x.val),0)/v.length;mgEnd(done,{score:dead?Math.min(.4,t/T*.4):.55+.45*avg/100,avg});};
  const treat=i=>{if(over||cd[i]>0)return;const x=tr[i];x.fix.forEach(([vi,a])=>{v[vi].val=Math.min(100,v[vi].val+a);});if(x.cost)x.cost.forEach(([vi,a])=>{v[vi].val-=a;});cd[i]=x.cd||2200;};
  mg3Run(G,dt=>{if(over)return;t+=dt*1000;v.forEach(x=>{x.val-=x.rate*dt;if(x.val<=0)dead=true;});for(let i=0;i<cd.length;i++)cd[i]=Math.max(0,cd[i]-dt*1000);if(dead){msg=TX('Pierdes al paciente…','You are losing the patient…','Du verlierst den Patienten…');fin();}else if(t>=T)fin();});
  MGX={iv:0,drive:true,camY:G.L.s.py,look:false,to,on(k,i){if(k==='t')treat(i);},off(){G.off();}};MGX.raf=requestAnimationFrame(G.tick);
};

/* --- REPARTO --- */
const _mgAlloc2D=mgAlloc;
mgAlloc=function(p,done){
  if(!mg3OK())return _mgAlloc2D(p,done);const host=mgHost();if(host){host.innerHTML='';host.classList.remove('on');}
  const it=p.items,T=p.total||10,sum=it.reduce((a,x)=>a+x.need,0),ideal=it.map(x=>T*x.need/sum),al=it.map(()=>0),show=(p.hint||0)>0;let over=false;
  const left=()=>T-al.reduce((a,b)=>a+b,0);
  const G=mg3Game(4.2,2.9,1024,704,(g)=>{mg3Head(g,p.title||'Reparto',mg3Intro(p));
    it.forEach((x,i)=>{const y=134+i*84;g.textAlign='left';g.font='28px system-ui,"Segoe UI Emoji","Noto Color Emoji"';g.fillStyle='#e9eef4';g.fillText(x.e+' '+x.n,40,y+40);g.font='22px system-ui';g.fillStyle='#9fb0c0';g.fillText('●'.repeat(x.need)+(show?'  ≈'+ideal[i].toFixed(1):''),40,y+68);
      g.textAlign='center';g.font='700 40px system-ui';g.fillStyle='#ffd23f';g.fillText(al[i],790,y+48);});
    g.textAlign='center';g.font='700 28px system-ui';g.fillStyle='#e9eef4';g.fillText((p.unit||TX('Disponible','Available','Verfügbar'))+': '+left(),300,640);},(b)=>{if(over)return;if(b.id==='ok'){over=true;const err=ideal.reduce((s,x,i)=>s+Math.abs(x-al[i]),0);mgEnd(done,{score:Math.max(0,1-(err+left())/(T*.9)),err});}else{const [i,d]=b.id;if(d>0&&left()<=0)return;if(d<0&&al[i]<=0)return;al[i]+=d;}});
  it.forEach((x,i)=>{const y=134+i*84;G.btn(680,y+4,70,64,'−','#33475b',[i,-1]);G.btn(830,y+4,70,64,'+','#33475b',[i,1]);});
  G.btn(620,620,340,64,p.ok||TX('Confirmar','Confirm','Bestätigen'),'#4dff9a','ok');G.btns[G.btns.length-1].fs=28;
  MGX={iv:0,drive:true,camY:G.L.s.py,look:false,on(k,a,b){if(k==='a'){if(over)return;if(b>0&&left()<=0)return;if(b<0&&al[a]<=0)return;al[a]+=b;}else if(k==='ok'){if(over)return;over=true;const err=ideal.reduce((s,x,i)=>s+Math.abs(x-al[i]),0);mgEnd(done,{score:Math.max(0,1-(err+left())/(T*.9)),err});}},off(){G.off();},dbg:{al,ideal}};MGX.raf=requestAnimationFrame(G.tick);
};

/* --- SUBASTA --- */
const _mgAuction2D=mgAuction;
mgAuction=function(p,done){
  if(!mg3OK())return _mgAuction2D(p,done);const host=mgHost();if(host){host.innerHTML='';host.classList.remove('on');}
  const st=p.st;let over=false,msg=TX('Se abre la puja.','Bidding opens.','Die Versteigerung beginnt.'),last=performance.now(),acc=0;
  const G=mg3Game(4.4,3,1024,704,(g)=>{mg3Head(g,p.title||'Subasta','');
    const lead=st.leader==null?TX('sin pujas','no bids','keine Gebote'):st.leader==='you'?TX('Vas ganando','You lead','Du führst'):st.rivals[st.leader].n;
    g.textAlign='left';g.font='22px system-ui';g.fillStyle='#9fb0c0';g.fillText(TX('Puja actual','Current bid','Aktuelles Gebot'),40,148);g.font='700 66px system-ui';g.fillStyle='#ffd23f';g.fillText(mgMoney(st.price),40,214);
    g.font='26px system-ui';g.fillStyle=st.leader==='you'?'#4dff9a':'#e9eef4';g.fillText(lead,40,254);
    const sg=aucStage(st);for(let i=0;i<3;i++){g.beginPath();g.arc(760+i*70,190,24,0,7);g.fillStyle=i<sg?'#ff5a42':'#1a232d';g.fill();g.lineWidth=3;g.strokeStyle='#33475b';g.stroke();}
    g.font='22px system-ui';g.textAlign='right';g.fillStyle='#9fb0c0';g.fillText('🔨',990,140);
    g.textAlign='left';g.font='24px system-ui';let rx=40;st.rivals.forEach(r=>{const t=r.n+(r.hint?' ~'+mgMoney(r.hint):'');g.fillStyle=r.out?'#566':st.leader===r.id?'#ffd23f':'#cfd8e3';g.fillText(t,rx,300);rx+=g.measureText(t).width+34;});
    g.textAlign='center';g.font='700 28px system-ui';g.fillStyle='#4dff9a';mg3Wrap(g,msg,512,350,940,34,'#4dff9a');
    g.textAlign='left';g.font='20px system-ui';st.log.slice(0,4).forEach((l,i)=>{g.fillStyle='#8aa';g.fillText(String(l).slice(0,100),40,430+i*28);});
    const nx=aucNext(st),can=!st.done&&st.leader!=='you'&&nx<=st.cap;const B=G.btns;
    B[0].label=TX('Pujar ','Bid ','Bieten ')+mgMoney(nx);B[0].off=!can;B[1].off=st.hag||st.done;B[2].off=st.bl||st.done;B[3].off=st.rd||st.done;},(b)=>act(b.id));
  const bs=[['bid',TX('Pujar','Bid','Bieten'),'#4dff9a',40,560,300],['hag',TX('Regatear','Haggle','Feilschen'),'#33475b',356,560,200],['bl',TX('Farol','Bluff','Bluff'),'#33475b',572,560,170],['rd',TX('Leer postores','Read bidders','Bieter lesen'),'#33475b',758,560,226],['quit',TX('Retirarme','Withdraw','Zurückziehen'),'#ff5a42',40,632,300]];
  bs.forEach(([id,l,c,x,y,w])=>{G.btn(x,y,w,64,l,c,id);G.btns[G.btns.length-1].fs=26;});
  const fin=()=>{if(over)return;over=true;msg=st.won?TX('¡Adjudicado a tu paleta por '+mgMoney(st.paid)+'!','Sold to your paddle for '+mgMoney(st.paid)+'!','Zuschlag an dich für '+mgMoney(st.paid)+'!'):st.leader==null?TX('Lote desierto.','Lot unsold.','Los nicht verkauft.'):TX('Adjudicado a '+(st.leader==='you'?'ti':st.rivals[st.leader].n)+' por '+mgMoney(st.price)+'.','Sold to '+st.rivals[st.leader].n+' for '+mgMoney(st.price)+'.','Zuschlag an '+st.rivals[st.leader].n+'.');
    setTimeout(()=>mgEnd(done,{score:aucScore(st),won:st.won,paid:st.paid,st}),1500);};
  const X={
    bid(){const r=aucBid(st,'you');if(r){msg=TX('Levantas tu paleta.','You raise your paddle.','Du hebst die Paddel.');if(p.onBid)p.onBid('you');}},
    hag(){const ok=p.roll('neg').ok,d=aucHaggle(st,ok);msg=d>0?TX('El subastador accede: rebaja de '+mgMoney(d)+'.','The auctioneer agrees: '+mgMoney(d)+' off.','Der Auktionator willigt ein: '+mgMoney(d)+' Nachlass.'):TX('El subastador te ignora.','The auctioneer ignores you.','Der Auktionator ignoriert dich.');},
    bl(){const ok=p.roll('act').ok,n=aucBluff(st,ok);msg=n>0?TX('Tu cara de póker funciona: '+n+' postor(es) se retiran.','Your poker face works: '+n+' bidder(s) fold.','Dein Pokerface wirkt.'):n===0?TX('Nadie se inmuta.','Nobody flinches.','Niemand reagiert.'):TX('Te ven venir: los postores se envalentonan.','They see through you: bidders get bolder.','Sie durchschauen dich.');},
    rd(){const ok=p.roll('act').ok,r=aucRead(st,ok);if(r)r.forEach((x,i)=>st.rivals[i].hint=x.v);msg=TX('Estudias a los postores: anotas su límite aproximado.','You study the bidders: you note their rough limit.','Du studierst die Bieter.');},
    quit(){st.cap=0;st.leader=st.leader==='you'?null:st.leader;st.won=false;st.done=true;fin();}};
  const act=id=>{if(over)return;(X[id]||(()=>{}))();};
  mg3Run(G,dt=>{if(over)return;acc+=dt*1000;while(acc>=100){acc-=100;const b=aucTick(st,100);if(b!=null){msg=st.rivals[b].n+TX(' levanta la paleta.',' raises the paddle.',' hebt die Paddel.');if(p.onBid)p.onBid(b);}
    else{const sg=aucStage(st);if(st.leader!=null&&sg>0&&sg<4)msg=['',TX('¡A la una…','Going once…','Zum Ersten…'),TX('¡A las dos…','Going twice…','Zum Zweiten…'),TX('¡Y a las tres…','Sold…','Und zum Dritten…')][sg];}
    if(st.done){fin();break;}}});
  MGX={iv:0,drive:true,camY:G.L.s.py,look:false,bid:X.bid,hag:X.hag,bl:X.bl,rd:X.rd,quit:X.quit,off(){G.off();}};MGX.raf=requestAnimationFrame(G.tick);
};
