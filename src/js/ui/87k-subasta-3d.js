/* ====== Subasta en 3D real: marcadores LED colgados en la sala, subastador con mazo y HUD con teclas ======
   Sin tablero flotante delante de la cámara: nada de la escena puede taparlo. */
function cfsLed(w,h,cw,ch,x,y,z,ry){
  const c=document.createElement('canvas');c.width=cw;c.height=ch;const g=c.getContext('2d'),tx=new THREE.CanvasTexture(c);if(THREE.SRGBColorSpace)tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=4;
  const grp=new THREE.Group(),fr=new THREE.Mesh(new THREE.BoxGeometry(w+.22,h+.22,.14),new THREE.MeshStandardMaterial({color:'#15191f',roughness:.5,metalness:.7}));
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tx,toneMapped:false,fog:false,depthTest:false}));m.position.z=.075;m.renderOrder=20;
  grp.add(fr,m);
  for(const sx of[-1,1]){const r=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,1.6,6),new THREE.MeshStandardMaterial({color:'#222',metalness:.8,roughness:.4}));r.position.set(sx*(w/2-.15),h/2+.8,0);grp.add(r);}
  grp.position.set(x,y,z);grp.rotation.y=ry||0;ES.sc.add(grp);
  return {g,tx,grp,done(){ES.sc.remove(grp);tx.dispose();grp.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&o.material!==m.material)o.material.dispose();});m.material.dispose();}};
}
function cfsGavel(){
  const grp=new THREE.Group(),wood=new THREE.MeshStandardMaterial({color:'#4a2f18',roughness:.55});
  const blk=new THREE.Mesh(new THREE.CylinderGeometry(.11,.13,.06,16),wood);blk.position.set(.5,1.15,-7.2);ES.sc.add(blk);
  const piv=new THREE.Group(),hd=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.15,12),wood),hn=new THREE.Mesh(new THREE.CylinderGeometry(.014,.014,.3,8),wood);
  hd.rotation.z=Math.PI/2;hd.position.set(0,.3,0);hn.position.set(0,.15,0);piv.add(hd,hn);piv.position.set(.38,1.2,-7.2);piv.rotation.z=-.9;ES.sc.add(piv);
  return {piv,blk,t:-1,hit(){this.t=0;},step(dt){if(this.t<0)return;this.t+=dt;const k=this.t/.35;piv.rotation.z=k<.45?-.9+(k/.45)*1.0:k<1?.1-((k-.45)/.55)*1.0:-.9;if(k>=1){this.t=-1;piv.rotation.z=-.9;}},done(){ES.sc.remove(piv);ES.sc.remove(blk);}};
}
const _mgAuc3=mgAuction;
mgAuction=function(p,done){
  if(!(ES.on&&ES.sc&&ES.cam&&ES.cv&&ES.d&&ES.d.lots&&p.dock))return _mgAuc3(p,done);
  const host=mgHost();if(host){host.innerHTML='';host.classList.remove('on');}
  const st=p.st;let over=false,msg=TX('Se abre la puja.','Bidding opens.','Die Versteigerung beginnt.'),last=performance.now(),acc=0,lastSg=0;
  const L=mg3Lock(),W=3.0,H=2.2,A=cfsLed(W,H,768,564,-3.15,1.5,-9.62,0),Bd=cfsLed(W,H,768,564,3.15,1.5,-9.62,0),gv=cfsGavel();
  const lead=()=>st.leader==null?TX('sin pujas','no bids','keine Gebote'):st.leader==='you'?TX('TÚ','YOU','DU'):st.rivals[st.leader].n;
  const paint=()=>{
    {const g=A.g;g.fillStyle='#05080b';g.fillRect(0,0,768,564);g.fillStyle='#0f1a14';g.fillRect(0,0,768,92);
      g.textAlign='left';g.fillStyle='#4dff9a';g.font='800 50px "Big Shoulders Display","Arial Narrow",system-ui';g.fillText(String(p.title||'').toUpperCase().slice(0,26),28,62);
      g.fillStyle='#8fb7a3';g.font='28px "Share Tech Mono",monospace';g.fillText(TX('PUJA ACTUAL','CURRENT BID','AKTUELLES GEBOT'),28,150);
      g.fillStyle='#ffb23d';g.font='800 128px "Share Tech Mono",monospace';g.shadowColor='#ff9a1f';g.shadowBlur=24;g.fillText(mgMoney(st.price),24,278);g.shadowBlur=0;
      g.fillStyle=st.leader==='you'?'#4dff9a':'#e9eef4';g.font='700 46px system-ui';g.fillText(lead(),28,350);
      const nx=aucNext(st);g.fillStyle='#8fb7a3';g.font='28px "Share Tech Mono",monospace';g.fillText(TX('SIGUIENTE ','NEXT ','NÄCHSTES ')+mgMoney(nx),28,410);
      const sg=aucStage(st);for(let i=0;i<3;i++){g.beginPath();g.arc(120+i*160,486,38,0,7);g.fillStyle=i<sg?'#ff3a28':'#1a1210';g.shadowColor='#ff3a28';g.shadowBlur=i<sg?28:0;g.fill();g.shadowBlur=0;g.lineWidth=5;g.strokeStyle='#3a2a26';g.stroke();}
      g.fillStyle='#8fb7a3';g.font='24px "Share Tech Mono",monospace';g.textAlign='right';g.fillText(TX('A LA UNA · DOS · TRES','GOING ONCE · TWICE · SOLD','ZUM 1. · 2. · 3.'),748,550);A.tx.needsUpdate=true;}
    {const g=Bd.g;g.fillStyle='#05080b';g.fillRect(0,0,768,564);g.fillStyle='#0f1a14';g.fillRect(0,0,768,92);
      g.textAlign='left';g.fillStyle='#4dff9a';g.font='800 50px "Big Shoulders Display","Arial Narrow",system-ui';g.fillText(TX('POSTORES','BIDDERS','BIETER'),28,62);
      g.font='34px system-ui';st.rivals.forEach((r,i)=>{const y=148+i*58,on=st.leader===r.id;g.fillStyle=r.out?'#46564f':on?'#ffd23f':'#d4e2db';g.fillText((on?'▶ ':'  ')+r.n+(r.out?'  ✖':''),28,y);if(r.hint){g.textAlign='right';g.font='28px "Share Tech Mono",monospace';g.fillStyle='#8fb7a3';g.fillText('~'+mgMoney(r.hint),740,y);g.textAlign='left';g.font='34px system-ui';}});
      g.fillStyle=st.leader==='you'?'#4dff9a':'#d4e2db';g.fillText((st.leader==='you'?'▶ ':'  ')+TX('Tú','You','Du'),28,148+st.rivals.length*58);
      g.fillStyle='#0f1a14';g.fillRect(0,420,768,144);g.fillStyle='#4dff9a';g.font='700 30px system-ui';let y=mg3Wrap(g,msg,28,462,712,36,'#4dff9a');Bd.tx.needsUpdate=true;}
  };
  const panel=()=>{
    const nx=aucNext(st),can=!st.done&&st.leader!=='you'&&nx<=st.cap,dis=f=>f?'disabled':'';
    es3Panel(`<h3>${TX('Subasta en curso','Auction in progress','Versteigerung läuft')}</h3><p class="sub">${esc(msg)}</p>
      <div class="btns"><button class="btn pri" data-act="aucbid" ${dis(!can)}>${TX('Pujar ','Bid ','Bieten ')}${mgMoney(nx)}</button><button class="btn" data-act="auchag" ${dis(st.hag||st.done)}>${TX('Regatear','Haggle','Feilschen')}</button><button class="btn" data-act="aucbl" ${dis(st.bl||st.done)}>${TX('Farol','Bluff','Bluff')}</button><button class="btn" data-act="aucrd" ${dis(st.rd||st.done)}>${TX('Leer postores','Read bidders','Bieter lesen')}</button><button class="btn dan" data-act="aucquit">${TX('Retirarme','Withdraw','Zurückziehen')}</button></div>`);
  };
  const fin=()=>{if(over)return;over=true;gv.hit();msg=st.won?TX('¡Adjudicado a tu paleta por '+mgMoney(st.paid)+'!','Sold to your paddle for '+mgMoney(st.paid)+'!','Zuschlag an dich für '+mgMoney(st.paid)+'!'):st.leader==null?TX('Lote desierto.','Lot unsold.','Los nicht verkauft.'):TX('Adjudicado a '+st.rivals[st.leader].n+' por '+mgMoney(st.price)+'.','Sold to '+st.rivals[st.leader].n+' for '+mgMoney(st.price)+'.','Zuschlag an '+st.rivals[st.leader].n+' für '+mgMoney(st.price)+'.');
    paint();panel();setTimeout(()=>mgEnd(done,{score:aucScore(st),won:st.won,paid:st.paid,st}),1800);};
  const X={
    bid(){const r=aucBid(st,'you');if(r){msg=TX('Levantas tu paleta.','You raise your paddle.','Du hebst die Paddel.');if(p.onBid)p.onBid('you');}},
    hag(){const ok=p.roll('neg').ok,d=aucHaggle(st,ok);msg=d>0?TX('El subastador accede: rebaja de '+mgMoney(d)+'.','The auctioneer agrees: '+mgMoney(d)+' off.','Der Auktionator willigt ein: '+mgMoney(d)+' Nachlass.'):TX('El subastador te ignora.','The auctioneer ignores you.','Der Auktionator ignoriert dich.');},
    bl(){const ok=p.roll('act').ok,n=aucBluff(st,ok);msg=n>0?TX('Tu cara de póker funciona: '+n+' postor(es) se retiran.','Your poker face works: '+n+' bidder(s) fold.','Dein Pokerface wirkt.'):n===0?TX('Nadie se inmuta.','Nobody flinches.','Niemand reagiert.'):TX('Te ven venir: los postores se envalentonan.','They see through you: bidders get bolder.','Sie durchschauen dich.');},
    rd(){const ok=p.roll('act').ok,r=aucRead(st,ok);if(r)r.forEach((x,i)=>st.rivals[i].hint=x.v);msg=TX('Estudias a los postores: anotas su límite aproximado.','You study the bidders: you note their rough limit.','Du studierst die Bieter.');},
    quit(){st.cap=0;st.leader=st.leader==='you'?null:st.leader;st.won=false;st.done=true;fin();}};
  const wrap=f=>()=>{if(over)return;f();paint();panel();};
  const tick=()=>{if(!MGX||MGX.dead)return;L.fix();const n=performance.now(),dt=Math.min(.2,(n-last)/1000);last=n;gv.step(dt);
    if(!over){acc+=dt*1000;let ch=false;while(acc>=100){acc-=100;const b=aucTick(st,100);if(b!=null){msg=st.rivals[b].n+TX(' levanta la paleta.',' raises the paddle.',' hebt die Paddel.');if(p.onBid)p.onBid(b);ch=true;}
        else{const sg=aucStage(st);if(st.leader!=null&&sg>0&&sg<4&&sg!==lastSg){msg=['',TX('¡A la una…','Going once…','Zum Ersten…'),TX('¡A las dos…','Going twice…','Zum Zweiten…'),TX('¡Y a las tres…','Sold…','Und zum Dritten…')][sg];ch=true;}}
        const sg=aucStage(st);if(sg!==lastSg){lastSg=sg;if(sg>0)gv.hit();ch=true;}
        if(st.done){fin();break;}}
      if(ch||!tick.n||(tick.n=(tick.n+1)%6)===0){paint();if(ch)panel();}}
    MGX.raf=requestAnimationFrame(tick);};
  paint();panel();
  MGX={iv:0,hud:true,drive:true,camY:L.s.py,look:false,bid:wrap(X.bid),hag:wrap(X.hag),bl:wrap(X.bl),rd:wrap(X.rd),quit:X.quit,off(){MGX&&(MGX.dead=true);A.done();Bd.done();gv.done();}};MGX.raf=requestAnimationFrame(tick);
};

/* Asienta sobre el suelo real de cada baldosa (res .28, parque .12, plaza .06, calle 0) todo lo que se colocó a la altura de acera */
function cfGroundY(x,z){if(CW.m.org)return Math.max(cfoH(x,z),cfoH(x+.6,z),cfoH(x-.6,z),cfoH(x,z+.6),cfoH(x,z-.6));const h=(a,b)=>{const c=cfCell(CW.m,a,b);if(!c||c.t==='w')return .28;return c.br?0:c.t==='park'?.12:c.t==='plaza'?.06:c.t==='road'?0:.28;};return Math.max(h(x,z),h(x+.6,z),h(x-.6,z),h(x,z+.6),h(x,z-.6));}
{const _w3=cfBuildWorld;cfBuildWorld=function(){const r=_w3.apply(this,arguments);try{let n=0;CF.root.children.forEach(o=>{if(o.isInstancedMesh||o.isLight||!o.position)return;const y=o.position.y;if(CF.orgOn){if(o.userData.org||o.isSprite||y<-.05||y>.6)return;const g=cfGroundY(o.position.x,o.position.z);o.position.y=y+(g-.28);n++;return;}if(Math.abs(y-.28)<1e-4||Math.abs(y-.12)<1e-4){const g=cfGroundY(o.position.x,o.position.z);if(Math.abs(g-y)>1e-4){o.position.y=g;n++;}}});CF.grounded=n;const an=Math.min(8,CF.r.capabilities.getMaxAnisotropy?CF.r.capabilities.getMaxAnisotropy():4),seen=new Set();CF.root.traverse(o=>{const ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];ms.forEach(m=>{if(m&&m.map&&!seen.has(m.map)){seen.add(m.map);if(m.map.anisotropy<an){m.map.anisotropy=an;m.map.needsUpdate=true;}}});});}catch(e){console.warn('ground',e);}return r;};}
