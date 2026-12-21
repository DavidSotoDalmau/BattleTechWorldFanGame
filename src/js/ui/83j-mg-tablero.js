/* ====== MINIJUEGOS EN EL MUNDO 3D: «lo que no encaja» y «sellar / forzar / colocar» ======
   En vez de un cuadro de texto encima de la pantalla, el juego es un panel físico colgado ante ti, en la propia escena.
   Apuntas con el ratón (o tocas) sobre el panel; el tablero se dibuja en una textura y se lee con un rayo desde la cámara. */
function mg3Board(W,H,cw,ch){
  const cam=ES.cam,y=ES.yaw,tf=Math.tan((cam.fov||70)*Math.PI/360),asp=cam.aspect||1.4,D=Math.max(1.6,(W/2+.2)/(tf*asp),(H/2+.2)/tf),c=document.createElement('canvas');c.width=cw;c.height=ch;
  const g=c.getContext('2d'),tx=new THREE.CanvasTexture(c);if(THREE.SRGBColorSpace)tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=4;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({map:tx,toneMapped:false,fog:false,depthTest:false}));m.renderOrder=30;
  m.position.set(cam.position.x+Math.sin(y)*D,cam.position.y-.02,cam.position.z-Math.cos(y)*D);m.rotation.y=-y;ES.sc.add(m);
  const fr=new THREE.Mesh(new THREE.PlaneGeometry(W+.16,H+.16),new THREE.MeshBasicMaterial({color:'#0b0f14',fog:false,depthTest:false}));fr.renderOrder=29;fr.position.copy(m.position);fr.rotation.y=-y;
  fr.translateZ(-.01);ES.sc.add(fr);
  const hit=ev=>{const rc=ES.cv.getBoundingClientRect(),n=new THREE.Vector2((ev.clientX-rc.left)/rc.width*2-1,-((ev.clientY-rc.top)/rc.height)*2+1),rg=new THREE.Raycaster();
    rg.setFromCamera(n,ES.cam);const h=rg.intersectObject(m,false)[0];return h&&h.uv?{x:h.uv.x*cw,y:(1-h.uv.y)*ch}:null;};
  return {m,fr,c,g,tx,hit,cw,ch,done(){ES.sc.remove(m);ES.sc.remove(fr);tx.dispose();m.geometry.dispose();m.material.dispose();fr.geometry.dispose();fr.material.dispose();}};
}
function mg3Lock(){const cam=ES.cam,s={x:cam.position.x,z:cam.position.z,y:ES.yaw,py:cam.position.y};try{if(document.pointerLockElement===ES.cv)document.exitPointerLock();}catch(e){}
  return {s,fix(){cam.position.x=s.x;cam.position.z=s.z;ES.yaw=s.y;ES.vy=0;ES.pitch=-.02;ES.cx=s.x;ES.cz=s.z;}};}
const mg3Wrap=(g,t,x,y,w,lh,col)=>{g.fillStyle=col;const ws=String(t).split(' ');let l='';for(const w1 of ws){const k=l?l+' '+w1:w1;if(g.measureText(k).width>w&&l){g.fillText(l,x,y);y+=lh;l=w1;}else l=k;}g.fillText(l,x,y);return y;};
const mg3Rr=(g,x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();};

const _mgOdd2D=mgOdd;
mgOdd=function(p,done){
  if(!ES.on||!ES.sc||!ES.cam||!ES.cv||!ES.sc.add)return _mgOdd2D(p,done);
  const host=mgHost();if(host){host.innerHTML='';host.classList.remove('on');}
  const rows=(p.rows||MG_ODD).slice().sort(()=>Math.random()-.5).slice(0,5).map(r=>{const odd=Math.floor(Math.random()*4),it=r.slice(0,3);it.splice(odd,0,r[3]);return {it,odd,done:false,pick:-1};});
  const B=mg3Board(4.2,2.7,1024,664),L=mg3Lock(),g=B.g;let t0=(p.time||22)*1000,left=t0,found=0,over=false,hov=null,raf=0,last=performance.now(),flash=0;
  const sub=p.sub||TX('En cada fila hay un objeto que no pertenece a la escena. Señálalo.','Each row has one object that does not belong at the scene. Point it out.','In jeder Reihe gehört ein Gegenstand nicht zum Tatort. Zeige ihn.');
  const TW=200,TH=88,GX=(1024-4*TW-3*16)/2;
  const draw=()=>{g.fillStyle='#10161d';g.fillRect(0,0,1024,664);g.fillStyle='#17212b';g.fillRect(0,0,1024,96);
    g.font='700 34px system-ui';g.textAlign='left';g.fillStyle='#e9eef4';g.fillText(p.title||TX('Lo que no encaja','The odd one out','Was nicht passt'),28,44);
    g.font='20px system-ui';g.fillStyle='#9fb0c0';g.fillText(String(sub).slice(0,92),28,78);
    g.textAlign='right';g.font='700 34px system-ui';g.fillStyle='#ffd23f';g.fillText(found+'/'+rows.length,996,48);
    g.fillStyle='#223';g.fillRect(0,96,1024,14);g.fillStyle=left/t0<.25?'#ff5a42':'#4dff9a';g.fillRect(0,96,1024*Math.max(0,left/t0),14);
    rows.forEach((r,ri)=>{const y=126+ri*104;r.it.forEach((e,k)=>{const x=GX+k*(TW+16);let bg='#1f2b37',bd='#33475b';
      if(r.done){if(k===r.odd){bg='#14532d';bd='#4dff9a';}else if(k===r.pick){bg='#5b1a1a';bd='#ff5a42';}else bg='#18222c';}
      else if(hov&&hov.r===ri&&hov.k===k){bg='#2c4258';bd='#ffd23f';}
      mg3Rr(g,x,y,TW,TH,14);g.fillStyle=bg;g.fill();g.lineWidth=3;g.strokeStyle=bd;g.stroke();
      g.font='56px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",system-ui';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.fillText(e,x+TW/2,y+TH/2+4);g.textBaseline='alphabetic';});});
    B.tx.needsUpdate=true;};
  const cell=pt=>{if(!pt)return null;const ri=Math.floor((pt.y-126)/104),k=Math.floor((pt.x-GX)/(TW+16));if(ri<0||ri>=rows.length||k<0||k>3)return null;
    const y0=126+ri*104,x0=GX+k*(TW+16);return (pt.y>=y0&&pt.y<=y0+TH&&pt.x>=x0&&pt.x<=x0+TW)?{r:ri,k}:null;};
  const fin=()=>{if(over)return;over=true;draw();setTimeout(()=>mgEnd(done,{score:found/rows.length,found,n:rows.length}),700);};
  const pick=(ri,k)=>{if(over)return;const r=rows[ri];if(!r||r.done)return;r.done=true;r.pick=k;if(k===r.odd)found++;else left-=2000;draw();if(rows.every(x=>x.done))fin();};
  const onMove=ev=>{const h=cell(B.hit(ev));if(!hov!==!h||(h&&hov&&(h.r!==hov.r||h.k!==hov.k))){hov=h;draw();}};
  const onDown=ev=>{const h=cell(B.hit(ev));if(h){ev.preventDefault();ev.stopPropagation();pick(h.r,h.k);}};
  const cv=ES.cv;cv.addEventListener('pointermove',onMove,true);cv.addEventListener('pointerdown',onDown,true);
  const tick=()=>{if(over)return;const n=performance.now();left-=n-last;last=n;L.fix();if(left<=0)fin();else draw();MGX.raf=raf=requestAnimationFrame(tick);};
  MGX={iv:0,drive:true,camY:L.s.py,look:false,
    pick(i){},odd(r,k){pick(r,k);},off(){cv.removeEventListener('pointermove',onMove,true);cv.removeEventListener('pointerdown',onDown,true);B.done();},dbg:{rows,pick}};
  draw();MGX.raf=raf=requestAnimationFrame(tick);
};

const _mgStamp2D=mgStamp;
mgStamp=function(p,done){
  if(!ES.on||!ES.sc||!ES.cam||!ES.cv||!ES.sc.add)return _mgStamp2D(p,done);
  const host=mgHost();if(host){host.innerHTML='';host.classList.remove('on');}
  const rounds=p.rounds||3,w=Math.min(.5,.17+(p.margin||0)*.035),sp=p.speed||1.7;
  let n=0,hits=0,over=false,zone=.2+Math.random()*.6,res=[],x=.5,flash=0,fc='#fff';
  const B=mg3Board(3.8,1.9,1024,512),L=mg3Lock(),g=B.g,t0=performance.now();
  const intro=p.intro||TX('Pulsa cuando el cursor esté en la zona verde. Sin que nadie lo note.','Press when the cursor is in the green zone, unnoticed.','Drücke, wenn der Cursor in der grünen Zone ist.');
  const btn=p.btn||TX('Sellar','Stamp','Stempeln');
  const draw=()=>{g.fillStyle='#10161d';g.fillRect(0,0,1024,512);g.fillStyle='#17212b';g.fillRect(0,0,1024,110);
    g.textAlign='left';g.font='700 38px system-ui';g.fillStyle='#e9eef4';g.fillText(p.title||TX('Sellar los papeles','Stamp the papers','Papiere stempeln'),30,50);
    g.font='21px system-ui';mg3Wrap(g,intro,30,84,960,26,'#9fb0c0');
    const bx=60,bw=904,by=190,bh=90;mg3Rr(g,bx,by,bw,bh,16);g.fillStyle='#1d2833';g.fill();g.lineWidth=3;g.strokeStyle=flash>0?fc:'#33475b';g.stroke();
    mg3Rr(g,bx+(zone-w/2)*bw,by+6,w*bw,bh-12,10);g.fillStyle='rgba(77,255,154,.55)';g.fill();g.lineWidth=2;g.strokeStyle='#4dff9a';g.stroke();
    const cx=bx+x*bw;g.fillStyle='#ffd23f';g.fillRect(cx-5,by-14,10,bh+28);
    for(let i=0;i<rounds;i++){const px=512+(i-(rounds-1)/2)*70;g.beginPath();g.arc(px,360,24,0,7);g.fillStyle=res[i]===undefined?'#25313d':res[i]?'#14532d':'#5b1a1a';g.fill();g.lineWidth=3;g.strokeStyle=res[i]===undefined?'#33475b':res[i]?'#4dff9a':'#ff5a42';g.stroke();
      g.font='700 26px system-ui';g.textAlign='center';g.fillStyle='#fff';g.fillText(res[i]===undefined?'':res[i]?'✔':'✘',px,370);}
    g.font='700 28px system-ui';g.fillStyle='#ffd23f';g.textAlign='center';g.fillText('['+btn+'] · '+TX('clic / espacio','click / space','Klick / Leertaste'),512,458);B.tx.needsUpdate=true;};
  const hitIt=()=>{if(over)return;const ok=Math.abs(x-zone)<=w/2;if(ok)hits++;res.push(ok);n++;flash=.35;fc=ok?'#4dff9a':'#ff5a42';
    if(n>=rounds){over=true;draw();setTimeout(()=>mgEnd(done,{score:hits/rounds,hits,n:rounds}),700);}else zone=.2+Math.random()*.6;};
  const onDown=ev=>{if(B.hit(ev)){ev.preventDefault();ev.stopPropagation();hitIt();}};
  const onKey=ev=>{if(ev.key===' '||ev.key==='Enter'){ev.preventDefault();ev.stopPropagation();if(!ev.repeat)hitIt();}};
  const cv=ES.cv;cv.addEventListener('pointerdown',onDown,true);document.addEventListener('keydown',onKey,true);
  let last=performance.now();const tick=()=>{if(over&&flash<=0){draw();return;}const nw=performance.now(),dt=(nw-last)/1000;last=nw;flash=Math.max(0,flash-dt);L.fix();
    if(!over)x=.5+.5*Math.sin((nw-t0)/1000*sp*Math.PI*(1+n*.18));draw();MGX.raf=requestAnimationFrame(tick);};
  MGX={iv:0,drive:true,camY:L.s.py,look:false,stamp:hitIt,off(){cv.removeEventListener('pointerdown',onDown,true);document.removeEventListener('keydown',onKey,true);B.done();},dbg:{get x(){return x;},get zone(){return zone;},w}};
  draw();MGX.raf=requestAnimationFrame(tick);
};
