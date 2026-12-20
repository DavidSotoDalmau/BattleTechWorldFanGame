/* ====== Minijuegos 3D, tanda 3: descifrar (código de colores) y reconstruir los hechos (orden) ====== */
const _mgCode2D=mgCode;
mgCode=function(p,done){
  if(!mg3OK())return _mgCode2D(p,done);const host=mgHost();if(host){host.innerHTML='';host.classList.remove('on');}
  const cols=['#4dff9a','#3cd8ff','#ffb23d','#ff5a42','#c97bff','#f0f0f0'],sec=Array.from({length:4},()=>Math.floor(Math.random()*6));
  let tries=p.tries||8,cur=[],hist=[],best=0,over=false,msg='',to=[];
  const G=mg3Game(4.2,2.9,1024,704,(g,G)=>{mg3Head(g,p.title||'Descifrar',p.intro||TX('Adivina el código de 4 colores. ● = color y posición correctos, ○ = color en otro sitio.','Guess the 4-color code. ● = right color and place, ○ = right color elsewhere.','Errate den 4-Farben-Code.'));
    const rows=Math.min(hist.length,4),st=Math.max(0,hist.length-4);
    for(let r=0;r<4;r++){const y=124+r*58,h=hist[st+r];for(let i=0;i<4;i++){g.beginPath();g.arc(70+i*54,y+22,19,0,7);g.fillStyle=h?cols[h[0][i]]:'#1a232d';g.fill();g.lineWidth=2;g.strokeStyle='#33475b';g.stroke();}
      if(h){g.font='700 30px system-ui';g.textAlign='left';g.fillStyle='#ffd23f';g.fillText('●'.repeat(h[1])+'○'.repeat(h[2]),300,y+32);}}
    for(let i=0;i<4;i++){g.beginPath();g.arc(700+i*62,200,24,0,7);g.fillStyle=cur[i]!=null?cols[cur[i]]:'#1a232d';g.fill();g.lineWidth=3;g.strokeStyle=cur[i]!=null?'#fff':'#33475b';g.stroke();}
    g.font='24px system-ui';g.textAlign='center';g.fillStyle='#9fb0c0';g.fillText(TX('Intentos: ','Tries: ','Versuche: ')+tries,794,262);g.font='700 28px system-ui';g.fillStyle='#ffd23f';g.fillText(msg,794,305);},
    (b)=>{if(b.id==='try')tryIt();else if(b.id==='clr'){cur=[];}else if(!over&&cur.length<4)cur.push(b.id);});
  cols.forEach((c,i)=>{G.btn(60+i*88,400,76,76,'',c,i);G.btns[i].fillcol=c;});
  G.btn(620,330,160,60,TX('Probar','Try','Testen'),'#4dff9a','try');G.btn(800,330,160,60,TX('Borrar','Clear','Löschen'),'#33475b','clr');
  G.btns.forEach(b=>{if(b.id==='try'||b.id==='clr')b.fs=26;});
  const fin=ok=>{if(over)return;over=true;to.push(setTimeout(()=>mgEnd(done,{score:ok?1:best>=3?.62:best>=2?.3:0,best,solved:ok}),800));};
  const tryIt=()=>{if(over||cur.length<4)return;let ex=0,pr=0;const s2=sec.slice(),c2=cur.slice();for(let i=0;i<4;i++)if(c2[i]===s2[i]){ex++;s2[i]=c2[i]=-1;}
    for(let i=0;i<4;i++){if(c2[i]<0)continue;const j=s2.indexOf(c2[i]);if(j>=0){pr++;s2[j]=-2;}}
    best=Math.max(best,ex);tries--;hist.push([cur.slice(),ex,pr]);cur=[];
    if(ex===4){msg=TX('¡Descifrado!','Decrypted!','Entschlüsselt!');fin(true);}else if(tries<=0){msg=TX('Cifrado intacto.','Encryption intact.','Verschlüsselung intakt.');fin(false);}};
  MGX={iv:0,drive:true,camY:G.L.s.py,look:false,to,add(i){if(!over&&cur.length<4)cur.push(i);},clr(){cur=[];},try:tryIt,off(){G.off();},dbg:{sec}};
  MGX.raf=requestAnimationFrame(G.tick);
};

const _mgOrder2D=mgOrder;
mgOrder=function(p,done){
  if(!mg3OK())return _mgOrder2D(p,done);const host=mgHost();if(host){host.innerHTML='';host.classList.remove('on');}
  const EV=p.ev||MG_EV,n=Math.min(6,p.n||5,EV.length),pickd=(p.seq?[...EV.keys()]:[...EV.keys()].sort(()=>Math.random()-.5)).slice(0,n);
  let t=60+Math.floor(Math.random()*40);const evs=pickd.map((k,i)=>{t+=3+Math.floor(Math.random()*9);return {k,t,i};});
  const shuf=[...evs].sort(()=>Math.random()-.5);let nxt=0,left=(p.time||26)*1000,over=false,msg='',hintI=(p.hint||0)>0?0:-1,last=performance.now(),to=[];const t0=left;
  const fm=s=>'02:'+String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
  const G=mg3Game(4.2,2.9,1024,704,(g,G)=>{mg3Head(g,p.title||'Reconstruir los hechos',p.sub||TX('Ordena las pruebas por hora, de la más temprana a la más tardía.','Order the evidence by time, earliest to latest.','Ordne die Spuren nach Uhrzeit.'));
    g.fillStyle='#223';g.fillRect(0,104,1024,14);g.fillStyle=left/t0<.25?'#ff5a42':'#4dff9a';g.fillRect(0,104,1024*Math.max(0,left/t0),14);
    g.textAlign='center';g.font='700 26px system-ui';g.fillStyle='#ffd23f';g.fillText(msg,512,690);
    G.btns.forEach((b,i)=>{const e=shuf[i];b.ok=e.i<nxt;b.bad=b.badUntil>performance.now();b.fillcol=b.ok?'#14532d':b.bad?'#5b1a1a':null;b.col=b.ok?'#4dff9a':b.bad?'#ff5a42':(hintI===e.i?'#ffd23f':'#33475b');});},(b)=>pick(b.id));
  shuf.forEach((e,i)=>{const col=i%2,row=Math.floor(i/2);G.btn(30+col*490,140+row*172,474,152,(p.seq?'':fm(e.t)+'  ')+LT(L3(...EV[e.k])).slice(0,56),'#33475b',e.i);G.btns[i].fs=24;G.btns[i].badUntil=0;});
  const fin=()=>{if(over)return;over=true;mgEnd(done,{score:nxt/n,n:nxt,of:n});};
  const pick=i=>{if(over)return;const bi=shuf.findIndex(e=>e.i===i),b=G.btns[bi];if(!b||b.ok)return;
    if(i===nxt){nxt++;hintI=-1;msg=nxt+'/'+n;if(nxt>=n){over=true;to.push(setTimeout(()=>mgEnd(done,{score:1,n,of:n}),600));}}else{b.badUntil=performance.now()+400;left-=3000;}};
  const tk=()=>{const nw=performance.now();if(!over){left-=nw-last;if(left<=0){left=0;fin();}}last=nw;};
  MGX={iv:0,drive:true,camY:G.L.s.py,look:false,to,pick,off(){G.off();},step:tk,dbg:{get nxt(){return nxt;}}};
  const _t=G.tick;G.tick=()=>{tk();_t();};MGX.raf=requestAnimationFrame(G.tick);
};
