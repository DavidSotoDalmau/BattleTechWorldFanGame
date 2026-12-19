/* ====== Minijuegos 3D, tanda 2: cortafuegos (simon), interrogatorio (talk) y duelo — paneles físicos en la escena ====== */
function mg3Game(W,H,cw,ch,draw,onBtn,extra){
  const B=mg3Board(W,H,cw,ch),L=mg3Lock(),G={B,L,btns:[],hov:-1,over:false,raf:0};
  const idx=pt=>{if(!pt)return -1;return G.btns.findIndex(b=>!b.off&&pt.x>=b.x&&pt.x<=b.x+b.w&&pt.y>=b.y&&pt.y<=b.y+b.h);};
  G.btn=(x,y,w,h,label,col,id)=>{G.btns.push({x,y,w,h,label,col,id});};
  G.paint=()=>{draw(B.g,G);G.btns.forEach((b,i)=>{const g=B.g,hv=G.hov===i&&!b.off;mg3Rr(g,b.x,b.y,b.w,b.h,16);g.fillStyle=b.lit?b.col:(hv?'#2c4258':'#1f2b37');if(b.fillcol&&!b.lit)g.fillStyle=b.fillcol;g.globalAlpha=b.off?.4:1;g.fill();g.lineWidth=4;g.strokeStyle=b.lit?'#fff':(hv?'#ffd23f':(b.col||'#33475b'));g.stroke();
    if(b.label){g.fillStyle=b.lit?'#06210f':'#fff';g.font=(b.fs||34)+'px system-ui,"Segoe UI Emoji","Noto Color Emoji"';g.textAlign='center';g.textBaseline='middle';g.fillText(b.label,b.x+b.w/2,b.y+b.h/2+2);g.textBaseline='alphabetic';}g.globalAlpha=1;});B.tx.needsUpdate=true;};
  const mv=ev=>{const i=idx(B.hit(ev));if(i!==G.hov){G.hov=i;G.paint();}};
  const dn=ev=>{const i=idx(B.hit(ev));if(i>=0){ev.preventDefault();ev.stopPropagation();onBtn(G.btns[i],i);}else if(B.hit(ev)){ev.preventDefault();ev.stopPropagation();}};
  const kd=ev=>{if(extra&&extra.key&&(ev.key===' '||ev.key==='Enter')){ev.preventDefault();ev.stopPropagation();if(!ev.repeat)extra.key();}};
  const cv=ES.cv;cv.addEventListener('pointermove',mv,true);cv.addEventListener('pointerdown',dn,true);document.addEventListener('keydown',kd,true);
  G.tick=()=>{if(G.stop)return;G.L.fix();G.paint();MGX&&(MGX.raf=requestAnimationFrame(G.tick));};
  G.off=()=>{G.stop=true;cv.removeEventListener('pointermove',mv,true);cv.removeEventListener('pointerdown',dn,true);document.removeEventListener('keydown',kd,true);B.done();};
  return G;
}
const mg3Head=(g,t,s)=>{g.fillStyle='#10161d';g.fillRect(0,0,1024,640);g.fillStyle='#17212b';g.fillRect(0,0,1024,104);g.textAlign='left';g.font='700 36px system-ui';g.fillStyle='#e9eef4';g.fillText(t,28,46);g.font='21px system-ui';mg3Wrap(g,s||'',28,80,968,26,'#9fb0c0');};
const mg3OK=()=>ES.on&&ES.sc&&ES.cam&&ES.cv&&ES.sc.add;

const _mgSimon2D=mgSimon;
mgSimon=function(p,done){
  if(!mg3OK())return _mgSimon2D(p,done);const host=mgHost();if(host){host.innerHTML='';host.classList.remove('on');}
  const n=Math.max(3,p.len||5),seq=Array.from({length:n},()=>Math.floor(Math.random()*4)),cols=['#4dff9a','#3cd8ff','#ffb23d','#ff5a42'];
  let pos=0,busy=true,over=false,showing=false,rep=p.replay||0,msg='',to=[];
  const G=mg3Game(4,2.5,1024,640,(g,G)=>{mg3Head(g,p.title||'Cortafuegos',p.intro||TX('Memoriza la secuencia de nodos y repítela.','Memorize the node sequence and repeat it.','Merke dir die Knotenfolge und wiederhole sie.'));
    g.textAlign='center';g.font='700 28px system-ui';g.fillStyle='#ffd23f';g.fillText(msg,512,626);},(b)=>{if(b.id==='rp'){replay();return;}sim(b.id);});
  cols.forEach((c,i)=>G.btn(150+(i%2)*380,130+Math.floor(i/2)*200,344,176,'',c,i));
  G.btns.forEach((b,i)=>{b.fillcol='#1a232d';});
  const rpB=()=>{const b=G.btns.find(x=>x.id==='rp');if(b){b.label=TX('Ver otra vez','Replay','Nochmal')+' ('+rep+')';b.off=rep<=0||showing;}};
  G.btn(372,506,280,60,'','#33475b','rp');G.btns[4].fs=26;rpB();
  const fl=(i,ms)=>{const b=G.btns[i];if(!b)return;b.lit=true;to.push(setTimeout(()=>b.lit=false,ms||380));};
  const show=()=>{busy=true;showing=true;pos=0;msg=TX('Observa…','Watch…','Beobachte…');rpB();seq.forEach((v,k)=>to.push(setTimeout(()=>fl(v),500+k*(p.gap||620))));to.push(setTimeout(()=>{busy=false;showing=false;msg=TX('Tu turno: ','Your turn: ','Du bist dran: ')+n;rpB();},500+n*(p.gap||620)+150));};
  const fin=ok=>{if(over)return;over=true;busy=true;mgEnd(done,{score:ok?1:pos/n,pos,n});};
  const sim=i=>{if(busy||over)return;fl(i,200);if(seq[pos]===i){pos++;msg=pos+'/'+n;if(pos>=n)to.push(setTimeout(()=>fin(true),450));}else{msg=TX('¡Alarma!','Alarm!','Alarm!');to.push(setTimeout(()=>fin(false),600));}};
  const replay=()=>{if(rep<=0||showing)return;rep--;show();};
  MGX={iv:0,drive:true,camY:G.L.s.py,look:false,to,sim,replay,off(){G.off();},dbg:{seq,get pos(){return pos;}}};
  show();MGX.raf=requestAnimationFrame(G.tick);
};

const _mgTalk2D=mgTalk;
mgTalk=function(p,done){
  if(!mg3OK())return _mgTalk2D(p,done);const host=mgHost();if(host){host.innerHTML='';host.classList.remove('on');}
  const target=p.target||4,maxF=p.fails||3,St=p.states,T=p.tones;let prog=0,fails=0,cur=0,over=false,hint=p.hint||0,face='',msg='',hintI=-1,to=[];
  const G=mg3Game(4.2,2.6,1024,640,(g,G)=>{mg3Head(g,p.title||'Interrogatorio',p.intro||'');
    g.textAlign='center';g.font='150px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",system-ui';g.fillStyle='#fff';g.fillText(face,260,330);
    g.font='700 34px system-ui';g.fillStyle='#e9eef4';mg3Wrap(g,St[cur].t,640,230,330,40,'#e9eef4');
    g.fillStyle='#223';g.fillRect(430,330,420,16);g.fillStyle='#4dff9a';g.fillRect(430,330,420*Math.min(1,prog/target),16);
    g.font='24px system-ui';g.fillStyle='#9fb0c0';g.fillText(TX('Fallos: ','Misses: ','Fehler: ')+fails+'/'+maxF,640,380);
    g.font='700 28px system-ui';g.fillStyle='#ffd23f';g.fillText(msg,512,430);
    G.btns.forEach((b,i)=>{b.col=i===hintI?'#ffd23f':'#33475b';});},(b)=>tone(b.id));
  const bw=Math.min(240,(984-(T.length-1)*14)/T.length),x0=(1024-(T.length*bw+(T.length-1)*14))/2;
  T.forEach((t,i)=>{G.btn(x0+i*(bw+14),480,bw,100,t,'#33475b',i);G.btns[i].fs=bw<180?22:26;});
  const nextS=()=>{cur=Math.floor(Math.random()*St.length);face=St[cur].e;hintI=-1;if(hint>0){hint--;hintI=cur;}};
  const fin=()=>{if(over)return;over=true;mgEnd(done,{score:prog/target,prog,target});};
  const tone=i=>{if(over)return;hintI=-1;if(i===cur){prog++;face='😮';}else{fails++;face='😠';}
    if(prog>=target||fails>=maxF){msg=prog>=target?TX('Cede.','He gives in.','Er knickt ein.'):TX('Se cierra en banda.','He clams up.','Er blockt ab.');over=true;to.push(setTimeout(()=>mgEnd(done,{score:prog/target,prog,target}),900));}else to.push(setTimeout(nextS,500));};
  nextS();MGX={iv:0,drive:true,camY:G.L.s.py,look:false,to,tone,off(){G.off();},dbg:{get cur(){return cur;}}};MGX.raf=requestAnimationFrame(G.tick);
};

const _mgDuel2D=mgDuel;
mgDuel=function(p,done){
  if(!mg3OK())return _mgDuel2D(p,done);const host=mgHost();if(host){host.innerHTML='';host.classList.remove('on');}
  let over=false,hits=0,r=0,msg='',ready=false,t1=0,want=0,tmo=0,flash='';const N=p.rounds||5,melee=p.mode!=='draw',win=Math.max(420,(melee?820:560)-(p.lvl||0)*35),to=[];
  const G=mg3Game(4,2.5,1024,640,(g,G)=>{mg3Head(g,p.title||'Duelo',p.intro||'');
    g.fillStyle=flash||'#17212b';g.fillRect(60,130,904,230);g.textAlign='center';g.font='700 76px system-ui,"Segoe UI Emoji"';g.fillStyle='#fff';g.fillText(msg,512,270);
    g.font='700 30px system-ui';g.fillStyle='#ffd23f';g.fillText(hits+'/'+r+'  ·  '+N,512,400);},(b)=>duel(b.id),{key:()=>{if(!melee)duel(0);}});
  if(melee)['⬅','⬆','➡'].forEach((a,i)=>{G.btn(120+i*290,440,260,130,a,'#33475b',i);G.btns[i].fs=70;});else{G.btn(262,440,500,130,TX('¡Disparar!','Fire!','Feuer!'),'#ffd23f',0);G.btns[0].fs=52;}
  const result=ok=>{if(ok)hits++;r++;ready=false;clearTimeout(tmo);flash=ok?'#14532d':'#5b1a1a';to.push(setTimeout(()=>flash='',350));
    if(r>=N)to.push(setTimeout(()=>{if(!over){over=true;mgEnd(done,{score:hits/N,hits,n:N});}},700));else to.push(setTimeout(round,750));};
  const round=()=>{if(over)return;msg=melee?TX('Se prepara…','He prepares…','Er holt aus…'):TX('Quietos… esperad…','Steady… wait…','Ruhig… warten…');ready=false;
    to.push(setTimeout(()=>{if(over)return;ready=true;t1=performance.now();want=Math.floor(Math.random()*3);msg=melee?['⬅','⬆','➡'][want]+' '+TX('¡ataca!','attacks!','greift an!'):TX('¡YA!','NOW!','JETZT!');tmo=setTimeout(()=>{if(ready)result(false);},win+(melee?200:0));},(melee?700:1000)+Math.random()*1500));};
  const duel=i=>{if(over)return;if(!ready){if(!melee&&r<N&&msg.startsWith(TX('Quietos','Steady','Ruhig'))){msg=TX('¡Demasiado pronto!','Too early!','Zu früh!');result(false);}return;}
    const dt=performance.now()-t1;if(melee)result(i===want);else result(dt<=win);};
  MGX={iv:0,drive:true,camY:G.L.s.py,look:false,to,duel,off(){G.off();clearTimeout(tmo);},dbg:{get want(){return want;},get ready(){return ready;}}};
  round();MGX.raf=requestAnimationFrame(G.tick);
};
