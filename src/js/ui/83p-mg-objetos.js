/* ====== Minijuegos con objetos reales del escenario ======
   Nada de paneles planos delante de la cámara: cada juego monta sus propios objetos en la sala (pilonas, caja fuerte,
   mesa de pruebas, estantería, mesa de sellos, armario de cables, oponente) y se juega caminando y apuntando con la mirilla.
   Reutiliza mg4Core (caminar + mirilla). Mismas reglas y mismos resultados {score,…} que las versiones anteriores. */
const mg6M=(c,e,ei)=>new THREE.MeshStandardMaterial({color:c,roughness:.6,metalness:.25,emissive:e||'#000',emissiveIntensity:ei||0});
function mg6Tag(o,id){o.traverse(m=>{m.userData.mid=id;});return o;}
function mg6Hit(a,x,y,list){const r=a.ray(x,y),h=r.intersectObjects(list,true)[0];if(!h)return null;let o=h.object;while(o&&o.userData.mid==null)o=o.parent;return o?{id:o.userData.mid,obj:o,pt:h.point}:null;}
function mg6Card(txt,w,h,bg,fg,fs){const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);const g=c.getContext('2d');g.fillStyle=bg||'#f4efe0';g.fillRect(0,0,c.width,c.height);g.strokeStyle='#3a3a3a';g.lineWidth=6;g.strokeRect(3,3,c.width-6,c.height-6);
  g.fillStyle=fg||'#222';g.font='bold '+(fs||38)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';const words=String(txt).split(' '),lines=[];let ln='';for(const wd of words){const t=ln?ln+' '+wd:wd;if(g.measureText(t).width>c.width-40&&ln){lines.push(ln);ln=wd;}else ln=t;}lines.push(ln);
  const lh=(fs||38)*1.15,y0=c.height/2-(lines.length-1)*lh/2;lines.forEach((l,i)=>g.fillText(l,c.width/2,y0+i*lh));
  const t=new THREE.CanvasTexture(c);return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide}));}
function mg6Lamp(a,col,x,y,z,r){const m=new THREE.Mesh(new THREE.SphereGeometry(r||.08,14,10),mg6M(col,col,.9));m.position.set(x,y,z);a.add(m);return m;}

/* ---------- SIMON: cuatro pilonas de luz en el suelo; apúntalas y dispáralas en el orden ---------- */
const _mgSimonP=mgSimon;
mgSimon=function(p,done){
  if(!mg3OK())return _mgSimonP(p,done);
  const n=Math.max(3,p.len||5),seq=Array.from({length:n},()=>Math.floor(Math.random()*4)),cols=['#4dff9a','#3cd8ff','#ffb23d','#ff5a42'],gap=(p.gap||620)/1000;let pos=0,busy=true,rep=p.replay||0;const py=[];
  const lit=(i,s,ms)=>{const q=py[i];q.head.material.emissiveIntensity=2.6;q.light.intensity=3.2;q.ring.material.opacity=.9;q.to&&clearTimeout(q.to);q.to=setTimeout(()=>{q.head.material.emissiveIntensity=.25;q.light.intensity=0;q.ring.material.opacity=.25;},ms||380);};
  mg4Core(p,done,{
    hint:TX('Memoriza la secuencia de pilonas · clic: dispara la pilona que miras (R: repetir)','Memorize the pylon sequence · click: hit the pylon you look at (R: replay)','Merke dir die Folge · Klick: Pylone treffen (R: wiederholen)'),
    build(a){cols.forEach((c,i)=>{const g=new THREE.Group(),x=(i-1.5)*2.1,z=-4.3-(i===1||i===2?.5:0);
        const base=new THREE.Mesh(new THREE.CylinderGeometry(.55,.65,.18,20),mg6M('#2a2d33'));base.position.y=.09;
        const col=new THREE.Mesh(new THREE.CylinderGeometry(.2,.26,1.3,16),mg6M('#555b66'));col.position.y=.8;
        const head=new THREE.Mesh(new THREE.SphereGeometry(.38,20,14),mg6M(c,c,.25));head.position.y=1.7;
        const ring=new THREE.Mesh(new THREE.RingGeometry(.7,.85,28),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.25,side:THREE.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.04;
        const light=new THREE.PointLight(c,0,9);light.position.y=1.9;g.add(base,col,head,ring,light);g.position.set(x,0,z);mg6Tag(g,i);a.add(g);py.push({g,head,light,ring});});},
    start(a){a.top(TX('Observa…','Watch…','Beobachte…'));show(a);},
    click(a,x,y){if(busy)return;const h=mg6Hit(a,x,y,py.map(q=>q.g));if(!h)return;const i=h.id;lit(i,0,220);
      if(seq[pos]===i){pos++;a.top(pos+'/'+n,pos/n);if(pos>=n){busy=true;a.fin({score:1,pos,n},TX('¡Secuencia completa!','Sequence complete!','Folge komplett!'));}}
      else{busy=true;py.forEach((q,k)=>lit(k,0,700));a.fin({score:pos/n,pos,n},TX('¡Alarma!','Alarm!','Alarm!'));}},
    key(a,k){if((k==='r'||k==='R')&&rep>0&&!busy){rep--;show(a);a.say(TX('Repeticiones: ','Replays: ','Wiederholungen: ')+rep,900);}},
    step(){}
  });
  function show(a){busy=true;pos=0;a.top(TX('Observa…','Watch…','Beobachte…'));seq.forEach((v,k)=>a.to.push(setTimeout(()=>lit(v,0,420),700+k*gap*1000)));a.to.push(setTimeout(()=>{busy=false;a.top(TX('Tu turno: ','Your turn: ','Du bist dran: ')+n);},700+n*gap*1000+200));}
};

/* ---------- CÓDIGO: caja fuerte con botones de colores y pilotos de acierto ---------- */
const _mgCodeP=mgCode;
mgCode=function(p,done){
  if(!mg3OK())return _mgCodeP(p,done);
  const cols=['#4dff9a','#3cd8ff','#ffb23d','#ff5a42','#c97bff','#f0f0f0'],sec=Array.from({length:4},()=>Math.floor(Math.random()*6)),T0=p.tries||8;let tries=T0,cur=[],best=0,row=0;const btn=[],curL=[],hist=[];
  const paint=()=>{curL.forEach((l,i)=>{const c=cur[i]!=null?cols[cur[i]]:'#222';l.material.color.set(c);l.material.emissive.set(cur[i]!=null?c:'#000');l.material.emissiveIntensity=cur[i]!=null?.9:0;});};
  mg4Core(p,done,{
    hint:TX('Acércate a la caja fuerte · clic en los botones de colores · verde: probar · rojo: borrar','Approach the safe · click the colour buttons · green: try · red: clear','Tresor: Farbtasten klicken · grün: testen · rot: löschen'),
    build(a){const S=new THREE.Group();S.position.set(0,0,-4.6);
      const body=new THREE.Mesh(new THREE.BoxGeometry(2.6,2.9,.9),mg6M('#3a3f48'));body.position.y=1.45;S.add(body);
      const door=new THREE.Mesh(new THREE.BoxGeometry(2.3,2.6,.1),mg6M('#5a616d'));door.position.set(0,1.45,.48);S.add(door);
      const hand=new THREE.Mesh(new THREE.TorusGeometry(.22,.05,8,20),mg6M('#c9a24a'));hand.position.set(.85,1.55,.58);S.add(hand);
      for(let r=0;r<T0;r++){hist.push([]);for(let k=0;k<4;k++){const s=new THREE.Mesh(new THREE.SphereGeometry(.055,10,8),mg6M('#222'));s.position.set(-.9+k*.17,2.55-r*.15,.55);S.add(s);hist[r].push(s);}
        for(let k=0;k<4;k++){const s=new THREE.Mesh(new THREE.SphereGeometry(.03,8,6),mg6M('#222'));s.position.set(-.05+k*.09,2.55-r*.15,.55);S.add(s);hist[r].push(s);}}
      for(let k=0;k<4;k++){const l=new THREE.Mesh(new THREE.SphereGeometry(.1,14,10),mg6M('#222'));l.position.set(-.45+k*.3,1.17,.56);S.add(l);curL.push(l);}
      cols.forEach((c,i)=>{const b=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.09,18),mg6M(c,c,.55));b.rotation.x=Math.PI/2;b.position.set(-.85+i*.34,.72,.56);mg6Tag(b,'c'+i);S.add(b);btn.push(b);});
      const ok=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,.09,18),mg6M('#2bd96a','#2bd96a',.7));ok.rotation.x=Math.PI/2;ok.position.set(.6,.3,.56);mg6Tag(ok,'ok');S.add(ok);btn.push(ok);
      const cl=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,.09,18),mg6M('#d93a3a','#d93a3a',.7));cl.rotation.x=Math.PI/2;cl.position.set(-.6,.3,.56);mg6Tag(cl,'cl');S.add(cl);btn.push(cl);
      const t1=mg4Emoji('✔',.3);t1.position.set(.6,.3,.7);S.add(t1);const t2=mg4Emoji('✖',.3);t2.position.set(-.6,.3,.7);S.add(t2);a.add(S);paint();},
    start(a){a.top(TX('Intentos: ','Tries: ','Versuche: ')+tries,tries/T0);},
    click(a,x,y){const h=mg6Hit(a,x,y,btn);if(!h)return;const id=h.id;h.obj.position.z-=.05;setTimeout(()=>h.obj.position.z+=.05,120);
      if(id[0]==='c'){if(cur.length<4){cur.push(+id.slice(1));paint();}}
      else if(id==='cl'){cur=[];paint();}
      else if(id==='ok'&&cur.length===4){let ex=0,pr=0;const s2=sec.slice(),c2=cur.slice();for(let i=0;i<4;i++)if(c2[i]===s2[i]){ex++;s2[i]=c2[i]=-1;}for(let i=0;i<4;i++){if(c2[i]<0)continue;const j=s2.indexOf(c2[i]);if(j>=0){pr++;s2[j]=-2;}}
        best=Math.max(best,ex);tries--;const hr=hist[row++];cur.forEach((cc,i)=>{hr[i].material.color.set(cols[cc]);hr[i].material.emissive.set(cols[cc]);hr[i].material.emissiveIntensity=.8;});
        for(let i=0;i<ex+pr;i++){const s=hr[4+i];const c=i<ex?'#2bff7a':'#ffffff';s.material.color.set(c);s.material.emissive.set(c);s.material.emissiveIntensity=1;}
        cur=[];paint();a.top(TX('Intentos: ','Tries: ','Versuche: ')+tries,tries/T0);
        if(ex===4)a.fin({score:1,best:4,solved:true},TX('¡Caja abierta!','Safe open!','Tresor offen!'));else if(tries<=0)a.fin({score:best>=3?.62:best>=2?.3:0,best,solved:false},TX('Cierre intacto','Lock intact','Schloss intakt'));}},
    step(){}
  });
};

/* ---------- ORDEN: pruebas sobre una mesa; tócalas de la más temprana a la más tardía ---------- */
const _mgOrderP=mgOrder;
mgOrder=function(p,done){
  if(!mg3OK())return _mgOrderP(p,done);
  const EV=p.ev||MG_EV,n=Math.min(6,p.n||5,EV.length),pk=(p.seq?[...EV.keys()]:[...EV.keys()].sort(()=>Math.random()-.5)).slice(0,n);let t=60+Math.floor(Math.random()*40);
  const evs=pk.map((k,i)=>{t+=3+Math.floor(Math.random()*9);return {k,t,i};}),shuf=[...evs].sort(()=>Math.random()-.5);let nxt=0,left=p.time||26;const T0=left,cards=[];
  const fm=s=>'02:'+String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
  mg4Core(p,done,{
    hint:p.sub||TX('Ordena las pruebas por hora: de la más temprana a la más tardía · clic sobre cada una','Order the evidence by time, earliest first · click each one','Spuren nach Zeit ordnen · anklicken'),
    build(a){const tb=new THREE.Mesh(new THREE.BoxGeometry(Math.max(4.6,n*1.15),.12,1.5),mg6M('#6b4a2e'));tb.position.set(0,.85,-3.8);a.add(tb);
      [-1,1].forEach(sx=>[-1,1].forEach(sz=>{const lg=new THREE.Mesh(new THREE.BoxGeometry(.1,.85,.1),mg6M('#4a3220'));lg.position.set(sx*(Math.max(4.6,n*1.15)/2-.2),.42,-3.8+sz*.6);a.add(lg);}));
      shuf.forEach((e,k)=>{const g=new THREE.Group(),card=mg6Card((p.seq?'':fm(e.t)+'  ')+LT(L3(...EV[e.k])),1.0,.8,'#f4efe0','#222',34);card.position.y=.45;card.rotation.x=-.25;const bs=new THREE.Mesh(new THREE.BoxGeometry(1.04,.04,.5),mg6M('#d8d0b8'));bs.position.set(0,.02,.12);g.add(bs,card);
        g.position.set((k-(n-1)/2)*1.1,.91,-3.8);mg6Tag(g,e.i);a.add(g);cards.push({g,i:e.i,ok:false,card});});
      if((p.hint||0)>0){const c=cards.find(c=>c.i===0);if(c)c.g.position.y+=.08;}},
    start(a){a.top('0/'+n,1);},
    click(a,x,y){const h=mg6Hit(a,x,y,cards.map(c=>c.g));if(!h)return;const c=cards.find(q=>q.i===h.id);if(!c||c.ok)return;
      if(c.i===nxt){nxt++;c.ok=true;c.card.material.color.set('#9dffb5');c.g.position.y+=.18;const f=mg4Emoji(String(nxt),.4);f.position.set(0,1.15,.05);c.g.add(f);a.top(nxt+'/'+n,left/T0);if(nxt>=n)a.to.push(setTimeout(()=>a.fin({score:1,n:nxt,of:n},TX('Cronología completa','Timeline complete','Zeitlinie komplett')),300));}
      else{left-=3;c.card.material.color.set('#ff8a8a');setTimeout(()=>c.card.material.color.set('#ffffff'),400);a.say(TX('Orden equivocado −3 s','Wrong order −3 s','Falsche Reihenfolge −3 s'),900);}},
    step(a,dt){left-=dt;a.top(nxt+'/'+n,Math.max(0,left/T0));if(left<=0)a.fin({score:nxt/n,n:nxt,of:n},TX('Se acabó el tiempo','Time is up','Zeit abgelaufen'));}
  });
};

/* ---------- LO QUE NO ENCAJA: estantería con cinco baldas; señala el objeto fuera de lugar ---------- */
const _mgOddP=mgOdd;
mgOdd=function(p,done){
  if(!mg3OK())return _mgOddP(p,done);
  const rows=(p.rows||MG_ODD).slice().sort(()=>Math.random()-.5).slice(0,5).map(r=>{const odd=Math.floor(Math.random()*4),it=r.slice(0,3);it.splice(odd,0,r[3]);return {it,odd,done:false};});
  let left=p.time||22,found=0;const T0=left,items=[];
  mg4Core(p,done,{
    hint:p.sub||TX('En cada balda hay un objeto que no encaja con la escena · clic sobre él','One object per shelf does not belong · click it','Pro Fach passt ein Gegenstand nicht · anklicken'),
    build(a){const W=4.6,H=3.2;const fr=new THREE.Mesh(new THREE.BoxGeometry(W,H,.5),mg6M('#3b3f46'));fr.position.set(0,H/2+.1,-4.5);a.add(fr);
      rows.forEach((r,ri)=>{const y=.45+ri*.62;const sh=new THREE.Mesh(new THREE.BoxGeometry(W-.1,.05,.52),mg6M('#7a7f89'));sh.position.set(0,y,-4.2);a.add(sh);
        r.it.forEach((e,k)=>{const g=new THREE.Group(),ped=new THREE.Mesh(new THREE.CylinderGeometry(.22,.25,.08,16),mg6M('#d8d0b8'));ped.position.y=.04;const s=mg4Emoji(e,.5);s.position.y=.38;g.add(ped,s);g.position.set((k-1.5)*1.05,y+.03,-4.15);mg6Tag(g,ri*10+k);a.add(g);items.push(g);});});},
    start(a){a.top('0/'+rows.length,1);},
    click(a,x,y){const h=mg6Hit(a,x,y,items);if(!h)return;const ri=Math.floor(h.id/10),k=h.id%10,row=rows[ri];if(row.done)return;row.done=true;
      const mk=(kk,c)=>{const q=items[ri*4+kk],ring=new THREE.Mesh(new THREE.TorusGeometry(.3,.03,8,24),new THREE.MeshBasicMaterial({color:c,depthTest:false}));ring.rotation.x=Math.PI/2;ring.position.y=.35;ring.renderOrder=6;q.add(ring);};
      if(k===row.odd){found++;mk(k,'#3fe07a');}else{mk(k,'#ff4a4a');mk(row.odd,'#3fe07a');left-=2;}
      a.top(found+'/'+rows.length,left/T0);if(rows.every(q=>q.done))a.to.push(setTimeout(()=>a.fin({score:found/rows.length,found,n:rows.length},TX('Revisión terminada','Review done','Prüfung beendet')),500));},
    step(a,dt){left-=dt;a.top(found+'/'+rows.length,Math.max(0,left/T0));if(left<=0)a.fin({score:found/rows.length,found,n:rows.length},TX('Se acabó el tiempo','Time is up','Zeit abgelaufen'));}
  });
};

/* despeja de gente y mobiliario la zona donde se monta una mesa de minijuego (se restaura al terminar) */
function mg3Clear(a,x0,x1,z0,z1){const hid=[];ES.sc.updateMatrixWorld(true);
  ES.sc.children.forEach(c=>{if(!c.visible||c.isLight||c.isSprite)return;const b=new THREE.Box3().setFromObject(c);if(!isFinite(b.min.x))return;const sz=b.getSize(new THREE.Vector3());if(sz.x>5||sz.z>5||sz.y>6)return;
    if(b.max.x<x0||b.min.x>x1||b.max.z<z0||b.min.z>z1||b.min.y>2.6)return;if(b.min.y>1.5)return;c.visible=false;hid.push(c);});
  const o=MGX&&MGX.off;const wrap=()=>{if(MGX&&MGX.off&&!MGX.off.__w){const f=MGX.off;MGX.off=function(){hid.forEach(c=>c.visible=true);return f.apply(this,arguments);};MGX.off.__w=1;}};
  a.to.push(setTimeout(()=>{},0));a.__hid=hid;setTimeout(wrap,0);}
/* ---------- SELLOS: mesa con tres documentos; el sello se desliza y lo hundes sobre la zona verde ---------- */
const _mgStampP=mgStamp;
mgStamp=function(p,done){
  if(!mg3OK())return _mgStampP(p,done);
  const rounds=p.rounds||3,w=Math.min(.5,.17+(p.margin||0)*.035),sp=p.speed||1.7,PW=1.25;const ZS=-.5;let n=0,hits=0,zone=.2+Math.random()*.6,x=.5,busy=false;const papers=[],zones=[];let stamp,knob,t0=0;
  const px=i=>(i-(rounds-1)/2)*1.55;
  mg4Core(p,done,{
    hint:p.intro||TX('Cuando el sello esté sobre la zona verde del documento, hazle clic para sellar','When the stamp is over the green zone, click to press it','Stempel über grüner Zone anklicken'),
    build(a){mg3Clear(a,-3.4,3.4,ZS-1.3,ZS+1.3);const d=new THREE.Mesh(new THREE.BoxGeometry(rounds*1.6+1,.1,2),mg6M('#5a3c26'));d.position.set(0,.9,ZS);a.add(d);[-1,1].forEach(sx=>[-1,1].forEach(sz=>{const lg=new THREE.Mesh(new THREE.BoxGeometry(.1,.9,.1),mg6M('#3a281a'));lg.position.set(sx*(rounds*.8+.4),.45,ZS+sz*.9);a.add(lg);}));
      for(let i=0;i<rounds;i++){const pg=new THREE.Mesh(new THREE.PlaneGeometry(PW,1.5),new THREE.MeshStandardMaterial({color:'#f2eddc',roughness:.9}));pg.rotation.x=-Math.PI/2;pg.position.set(px(i),.96,ZS);a.add(pg);papers.push(pg);
        const zn=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:'#3fe07a',transparent:true,opacity:.8}));zn.rotation.x=-Math.PI/2;zn.position.set(px(i),.965,ZS);zn.visible=false;a.add(zn);zones.push(zn);
        for(let k=0;k<5;k++){const ln=new THREE.Mesh(new THREE.PlaneGeometry(PW*.8,.03),new THREE.MeshBasicMaterial({color:'#9a948a'}));ln.rotation.x=-Math.PI/2;ln.position.set(px(i),.962,ZS-.5+k*.18);a.add(ln);}}
      stamp=new THREE.Group();const head=new THREE.Mesh(new THREE.BoxGeometry(.5,.18,.5),mg6M('#7a1f1f'));head.position.y=.09;const han=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.35,12),mg6M('#2a2a2a'));han.position.y=.34;
      knob=new THREE.Mesh(new THREE.SphereGeometry(.15,14,10),mg6M('#a02020','#a02020',.35));knob.position.y=.58;stamp.add(head,han,knob);stamp.position.y=.97;mg6Tag(stamp,'s');a.add(stamp);},
    start(a){t0=a.el;setZ();a.top('0/'+rounds,1);},
    click(a,cx,cy){if(busy)return;busy=true;const ok=Math.abs(x-zone)<=w/2;if(ok)hits++;n++;const pg=papers[n-1];
      const ink=new THREE.Mesh(new THREE.CircleGeometry(.2,24),new THREE.MeshBasicMaterial({color:ok?'#2b7a3a':'#a02020',transparent:true,opacity:.85}));ink.rotation.x=-Math.PI/2;ink.position.set(stamp.position.x,.97,ZS);a.add(ink);
      const s=mg4Emoji(ok?'✔':'✘',.34);s.position.set(stamp.position.x,1.08,ZS);a.add(s);stamp.position.y=.9;setTimeout(()=>{stamp.position.y=.97;},160);zones[n-1].visible=false;
      a.top(hits+'/'+n+' · '+rounds,1-n/rounds);
      if(n>=rounds)a.to.push(setTimeout(()=>a.fin({score:hits/rounds,hits,n:rounds},TX('Documentos sellados','Papers stamped','Papiere gestempelt')),500));else a.to.push(setTimeout(()=>{zone=.2+Math.random()*.6;busy=false;setZ();},550));},
    step(a,dt){if(!stamp||n>=rounds)return;x=.5+.5*Math.sin((a.el-t0)*sp*Math.PI*(1+n*.18));if(!busy||true){stamp.position.x=px(n)-PW/2+x*PW;stamp.position.z=ZS;}}
  });
  function setZ(){if(n>=rounds)return;const zn=zones[n];zn.visible=true;zn.scale.set(w*PW,1.45,1);zn.position.x=px(n)-PW/2+zone*PW;}
};

/* ---------- CABLES: armario de red con bornes; tiende cables reales de cada borne a su pareja ---------- */
const _mgWireP=mgWire;
mgWire=function(p,done){
  if(!mg3OK())return _mgWireP(p,done);
  const n=p.n||5,T=p.time||24,fails=p.fails||3,cols=p.cols||['#ff5a42','#ffb23d','#4dff9a','#3cd8ff','#b07aff','#ff7ac8'],lab=p.labels||[];let sel=-1,errs=0,left=T;const dn=new Set(),Lp=[],Rp=[],R=mgxShuf(Array.from({length:n},(_,i)=>i));let cab;
  const portPos=(side,k)=>new THREE.Vector3(side*1.25,2.35-k*.42,-4.0+.34);
  mg4Core(p,done,{
    hint:p.intro?p.intro:TX('Clic en un borne de la izquierda y luego en su pareja de la derecha','Click a left terminal, then its match on the right','Klemme links, dann ihr Gegenstück rechts'),
    build(a){cab=new THREE.Mesh(new THREE.BoxGeometry(3.2,2.9,.6),mg6M('#2a2e36'));cab.position.set(0,1.5,-4.3);a.add(cab);
      const fr=new THREE.Mesh(new THREE.BoxGeometry(3.0,2.7,.05),mg6M('#3b414c'));fr.position.set(0,1.5,-3.98);a.add(fr);
      for(let k=0;k<n;k++){const L=k,Rr=R[k];
        const mkP=(side,idx)=>{const g=new THREE.Group(),c=new THREE.Mesh(new THREE.CylinderGeometry(.11,.11,.14,16),mg6M(cols[idx%cols.length],cols[idx%cols.length],.5));c.rotation.x=Math.PI/2;g.add(c);const ring=new THREE.Mesh(new THREE.TorusGeometry(.17,.025,8,20),new THREE.MeshBasicMaterial({color:'#fff',transparent:true,opacity:0}));g.add(ring);g.userData.ring=ring;
          g.position.copy(portPos(side,k));g.position.z-=.0;mg6Tag(g,(side<0?'L':'R')+idx);a.add(g);if(lab[idx]){const t=mg4Emoji(lab[idx],.3);t.position.set(g.position.x+side*.38,g.position.y,g.position.z+.1);a.add(t);}return g;};
        Lp[L]=mkP(-1,L);Rp[Rr]=mkP(1,Rr);}},
    start(a){a.top(TX('Errores: ','Errors: ','Fehler: ')+errs+'/'+fails+' · 0/'+n,1);},
    click(a,x,y){const h=mg6Hit(a,x,y,[...Lp,...Rp]);if(!h)return;const side=h.id[0],i=+h.id.slice(1);if(dn.has(i))return;
      if(side==='L'){if(sel>=0)Lp[sel].userData.ring.material.opacity=0;sel=i;Lp[i].userData.ring.material.opacity=1;}
      else if(sel>=0){if(sel===i){dn.add(i);const A=Lp[i].position,B=Rp[i].position;const cu=new THREE.CatmullRomCurve3([A.clone(),A.clone().add(new THREE.Vector3(.3,0,.25)),new THREE.Vector3((A.x+B.x)/2,Math.min(A.y,B.y)-.25,A.z+.3),B.clone().add(new THREE.Vector3(-.3,0,.25)),B.clone()]);
          const cb=new THREE.Mesh(new THREE.TubeGeometry(cu,28,.035,8),mg6M(cols[i%cols.length],cols[i%cols.length],.4));a.add(cb);Lp[i].userData.ring.material.opacity=0;sel=-1;a.top(TX('Errores: ','Errors: ','Fehler: ')+errs+'/'+fails+' · '+dn.size+'/'+n,left/T);
          if(dn.size>=n)a.to.push(setTimeout(()=>a.fin({score:Math.max(.45,1-errs/(fails+1)),errs},TX('Red restablecida','Network restored','Netz wiederhergestellt')),300));}
        else{errs++;Lp[sel].userData.ring.material.opacity=0;sel=-1;const f=mg4Emoji('⚡',.5);f.position.copy(Rp[i].position);f.position.z+=.2;a.add(f);setTimeout(()=>a.sc.remove(f),500);a.say(TX('¡Chispas!','Sparks!','Funken!'),700);a.top(TX('Errores: ','Errors: ','Fehler: ')+errs+'/'+fails+' · '+dn.size+'/'+n,left/T);if(errs>fails)a.fin({score:dn.size/n*.5,errs},TX('Cortocircuito','Short circuit','Kurzschluss'));}}},
    step(a,dt){left-=dt;a.top(TX('Errores: ','Errors: ','Fehler: ')+errs+'/'+fails+' · '+dn.size+'/'+n,Math.max(0,left/T));if(left<=0)a.fin({score:dn.size/n*.5,errs},TX('Se acabó el tiempo','Time is up','Zeit abgelaufen'));}
  });
};

/* ---------- DUELO: un oponente de verdad enfrente; reacciona cuando se mueve ---------- */
const _mgDuelP=mgDuel;
mgDuel=function(p,done){
  if(!mg3OK())return _mgDuelP(p,done);
  let hits=0,r=0,ready=false,t1=0,want=0,tmo=0;const N=p.rounds||5,melee=p.mode!=='draw',win=Math.max(420,(melee?820:560)-(p.lvl||0)*35)/1000,plates=[];let foe,arm,tell,A;
  const result=(a,ok)=>{if(ok)hits++;r++;ready=false;clearTimeout(tmo);a.top(hits+'/'+r+' · '+N,1-r/N);foe.userData.mode=0;plates.forEach(q=>q.material.emissiveIntensity=.2);
    if(r>=N)a.to.push(setTimeout(()=>a.fin({score:hits/N,hits,n:N},TX('Duelo terminado','Duel over','Duell vorbei')),500));else a.to.push(setTimeout(()=>round(a),900));};
  const round=a=>{foe.userData.mode=0;tell.visible=false;a.say(melee?TX('Se prepara…','He prepares…','Er holt aus…'):TX('Quietos… esperad…','Steady… wait…','Ruhig… warten…'),1400);ready=false;
    a.to.push(setTimeout(()=>{ready=true;t1=performance.now();want=Math.floor(Math.random()*3);foe.userData.mode=1;tell.visible=true;tell.position.set(melee?(want-1)*.75:0,2.35,-3.6);tell.material.color.set(melee?['#4aa3ff','#ffd54a','#ff6a4a'][want]:'#ff2a2a');
      a.say(melee?TX('¡Ataca ','Attacks ','Angriff ')+['⬅','⬆','➡'][want]:TX('¡YA!','NOW!','JETZT!'),Math.round(win*1000));tmo=setTimeout(()=>{if(ready)result(A,false);},(win+(melee?.2:0))*1000);},(melee?700:1000)+Math.random()*1500));};
  mg4Core(p,done,{
    hint:p.intro||(melee?TX('Mira el aviso del rival y pulsa la placa de ese lado (izquierda · arriba · derecha)','Watch the foe’s tell and hit the matching plate','Reagiere auf die Ansage mit der passenden Platte'):TX('Espera a que el rival se mueva y entonces dispárale con un clic. Si disparas antes, fallas','Wait for the foe to move, then click to shoot. Early shots miss','Warte, bis sich der Gegner bewegt, dann klicken')),
    build(a){A=a;foe=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.3,1.0,4,10),mg6M('#6a2f2f'));body.position.y=.95;const head=new THREE.Mesh(new THREE.SphereGeometry(.22,14,10),mg6M('#e0b890'));head.position.y=1.85;
      arm=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.7,8),mg6M('#444'));arm.position.set(.4,1.2,.15);arm.rotation.z=.4;foe.add(body,head,arm);foe.position.set(0,0,-6);mg6Tag(foe,'f');a.add(foe);foe.userData.mode=0;
      tell=new THREE.Mesh(new THREE.SphereGeometry(.18,14,10),new THREE.MeshBasicMaterial({color:'#ff2a2a'}));tell.visible=false;tell.position.set(0,2.35,-5.7);a.add(tell);
      if(typeof charLoad==='function')charLoad('guardiai',()=>{try{const ch=charSpawn('guardiai','stand','#a05a5a',1);foe.remove(body);foe.remove(head);foe.add(ch);if(typeof CF!=='undefined'&&CF.mix)CF.mix.push(ch.userData.mix);ch.userData.mid='f';}catch(e){}});
      if(melee)['#4aa3ff','#ffd54a','#ff6a4a'].forEach((c,i)=>{const pl=new THREE.Mesh(new THREE.BoxGeometry(.9,.9,.12),mg6M(c,c,.2));pl.position.set((i-1)*1.1,1.1+(i===1?.8:0),-3.2);mg6Tag(pl,'p'+i);a.add(pl);plates.push(pl);});},
    start(a){a.top('0/0 · '+N,1);round(a);},
    click(a,x,y){const h=mg6Hit(a,x,y,melee?plates:[foe]);
      if(!ready){if(!melee&&h&&r<N){result(a,false);a.say(TX('¡Demasiado pronto!','Too early!','Zu früh!'),900);}return;}
      const dt=(performance.now()-t1)/1000;if(melee){if(!h)return;const i=+h.id.slice(1);plates[i].material.emissiveIntensity=1.2;result(a,i===want);}else{if(!h)return;result(a,dt<=win);}},
    step(a,dt){const m=foe.userData.mode;arm.rotation.z=m?-1.3:.4;arm.position.y=m?1.55:1.2;}
  });
};
