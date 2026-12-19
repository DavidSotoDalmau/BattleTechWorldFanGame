/* Escenas 3D de encargos de campo: campo de minas, torre de comunicaciones y rastreo de un desertor.
   Mismo esquema que contrabando/sabotaje: 3 fases con dos puntos brillantes cada una (una habilidad por punto)
   y un minijuego por punto cuya nota decide la tirada. */
ES_OPS3.push('minas','torre','desertor');

/* ---- kit de realismo: texturas procedurales, árboles y rocas reales ---- */
const CMTX={};
function cmTex(col,kind){const key=col+'|'+(kind||'');if(CMTX[key])return CMTX[key];const base=new THREE.Color(col),hsl={};base.getHSL(hsl);
  const grass=kind==='grass'||(!kind&&base.g>base.r*1.05&&base.g>base.b*1.1),snow=hsl.l>.8,dark=hsl.l<.2;let q=1234+col.length*77+(col.charCodeAt(1)||0)*13;const rnd=()=>{q=(q*16807)%2147483647;return q/2147483647;};
  const sh=(dl,ds)=>'#'+new THREE.Color().setHSL(hsl.h,Math.max(0,Math.min(1,hsl.s+(ds||0))),Math.max(0,Math.min(1,hsl.l+dl))).getHexString();
  const t=br3Tex(256,256,(g,W,H)=>{g.fillStyle=col;g.fillRect(0,0,W,H);
    for(let i=0;i<46;i++){const r=18+rnd()*54,x=rnd()*W,y=rnd()*H,dl=(rnd()-.5)*(snow?.07:.2);g.fillStyle=sh(dl,(rnd()-.5)*.08);g.globalAlpha=.16+rnd()*.16;for(const ox of[-W,0,W])for(const oy of[-H,0,H]){g.beginPath();g.arc(x+ox,y+oy,r,0,6.283);g.fill();}}
    g.globalAlpha=1;
    const n=dark?3200:2600;for(let i=0;i<n;i++){const dl=(rnd()-.5)*(snow?.06:dark?.12:.3);g.fillStyle=sh(dl,(rnd()-.5)*.1);g.globalAlpha=.22+rnd()*.3;g.fillRect(rnd()*W,rnd()*H,1+rnd()*2.6,1+rnd()*2.6);}
    if(grass){g.lineWidth=1;for(let i=0;i<1400;i++){const x=rnd()*W,y=rnd()*H,l=3+rnd()*7;g.strokeStyle=sh((rnd()-.4)*.22,.05);g.globalAlpha=.55;g.beginPath();g.moveTo(x,y);g.lineTo(x+(rnd()-.5)*3,y-l);g.stroke();}}
    g.globalAlpha=1;});
  t.wrapS=t.wrapT=THREE.RepeatWrapping;if(t.anisotropy!==undefined)t.anisotropy=4;return CMTX[key]=t;}
const cmBush=(sc,x,z,s)=>es3Set(sc,'bush',x,z,x*5+z,1.1*s,'w');
const cmTree=(sc,x,z,s,c)=>{const M=es3Mat,dead=c&&/^#[5-9a-f][0-9a-f][2-5]/i.test(c)&&!/^#[0-4]/.test(c),pick=['@tree-pines','@tree-grove','@tree-birch'][Math.abs(Math.floor(x*7+z*3))%3],f=dead?'@tree-bare':(c&&/^#2c4a3a|^#2f4a2a|^#1/i.test(c)?'@tree-pines':pick),g=es3Set(sc,f,x,z,(x*1.7+z)%6.28,2.6*s,'h');
  if(g&&Math.abs(Math.floor(x*13+z*7))%3===0)cmBush(sc,x+.9*s,z+.7*s,s*.8);
  if(!g){es3Add(sc,new THREE.CylinderGeometry(.08*s,.12*s,1.2*s,6),M('#4a3322'),x,.6*s,z);es3Add(sc,new THREE.ConeGeometry(.75*s,1.9*s,7),M(c||'#2f4a2a',{roughness:1}),x,1.9*s,z);es3Add(sc,new THREE.ConeGeometry(.55*s,1.5*s,7),M(c||'#2f4a2a',{roughness:1}),x,2.8*s,z);}return g;};
const cmRock=(sc,x,z,s,c)=>{const rg=es3Set(sc,'rock',x,z,x*3+z,1.5*s+.4,'w');if(rg)return rg;const g=new THREE.IcosahedronGeometry(.5*s,2),pos=g.attributes.position;let q=Math.floor(Math.abs(x*131+z*71))+7;const rnd=()=>{q=(q*16807)%2147483647;return q/2147483647;};const mp=new Map();
  for(let i=0;i<pos.count;i++){const k=pos.getX(i).toFixed(3)+pos.getY(i).toFixed(3)+pos.getZ(i).toFixed(3);let d=mp.get(k);if(!d){d=.82+rnd()*.38;mp.set(k,d);}pos.setXYZ(i,pos.getX(i)*d*(1+.25*Math.sin(i*0)),pos.getY(i)*d,pos.getZ(i)*d);}
  g.computeVertexNormals();const m=es3Add(sc,g,new THREE.MeshStandardMaterial({color:'#ffffff',map:cmTex(c||'#6b6a64','rock'),roughness:1,flatShading:true}),x,.2*s,z);m.scale.set(1.15,.62,.95);m.rotation.y=x*3+z;return m;};
const cmGround=(sc,w,d,col,z)=>{const m=new THREE.MeshStandardMaterial({color:'#ffffff',map:cmTex(col),roughness:1}),g=new THREE.Mesh(new THREE.PlaneGeometry(w,d),m);m.map=m.map.clone();m.map.needsUpdate=true;m.map.repeat.set(w/5,d/5);g.rotation.x=-Math.PI/2;g.position.set(0,0,z);sc.add(g);return g;};
const cmPenT=()=>cmPenT.t||(cmPenT.t=br3Tex(64,64,(g,W,H)=>{g.fillStyle='#ff7a1a';g.fillRect(0,0,W,H);g.fillStyle='#ffd9a8';for(let k=-1;k<5;k++){g.beginPath();g.moveTo(k*16,0);g.lineTo(k*16+8,0);g.lineTo(k*16+8+H,H);g.lineTo(k*16+H,H);g.fill();}}));
const cmFlag=(sc,x,z,c)=>{es3Add(sc,new THREE.CylinderGeometry(.014,.018,1.15,6),es3Mat('#d8d8d8',{metalness:.6,roughness:.4}),x,.57,z).userData.flag=1;
  const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(.42,.1);sh.lineTo(0,.24);sh.closePath();const gm=new THREE.ShapeGeometry(sh),uv=gm.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,gm.attributes.position.getX(k)*2.4,gm.attributes.position.getY(k)*4);
  const f=es3Add(sc,gm,new THREE.MeshStandardMaterial({map:cmPenT(),side:THREE.DoubleSide,roughness:.8}),x+.02,.9,z);f.rotation.y=.3;f.userData.flag=1;es3Add(sc,new THREE.SphereGeometry(.03,8,6),es3Mat('#d8d8d8',{metalness:.8}),x,1.16,z).userData.flag=1;};
const cmDetT=()=>cmDetT.t||(cmDetT.t=br3Tex(128,64,(g,W,H)=>{g.fillStyle='#10202a';g.fillRect(0,0,W,H);g.strokeStyle='#4dff9a';g.lineWidth=2;g.beginPath();for(let x=0;x<W;x++){const y=H/2+Math.sin(x*.22)*10*Math.sin(x*.03);x?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();g.fillStyle='#4dff9a';g.font='700 11px monospace';g.fillText('0.42 m',6,12);}));
const cmCaseT=()=>cmCaseT.t||(cmCaseT.t=br3Tex(256,128,(g,W,H)=>{g.fillStyle='#b8362c';g.fillRect(0,0,W,H);const rg=GFX.rng(5);for(let i=0;i<500;i++){g.fillStyle=`rgba(0,0,0,${rg()*.12})`;g.fillRect(rg()*W,rg()*H,2,2);}g.fillStyle='#f2f2f2';g.fillRect(W/2-8,H/2-26,16,52);g.fillRect(W/2-26,H/2-8,52,16);g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=3;g.strokeRect(3,3,W-6,H-6);}));
const cmTntT=()=>cmTntT.t||(cmTntT.t=br3Tex(128,128,(g,W,H)=>{g.fillStyle='#a8301f';g.fillRect(0,0,W,H);g.fillStyle='#e8d8a8';g.fillRect(0,44,W,40);g.fillStyle='#222';g.font='900 30px system-ui';g.textAlign='center';g.fillText('TNT',W/2,74);}));
const cmDetector=(sc,x,z)=>{const M=es3Mat;es3Add(sc,new THREE.CylinderGeometry(.5,.5,.03,28),M('#2a2f36',{metalness:.6,roughness:.4}),x,.62,z-1.3).rotation.x=.12;
  es3Add(sc,new THREE.TorusGeometry(.5,.035,8,28),M('#8a929c',{metalness:.7}),x,.64,z-1.3).rotation.x=Math.PI/2+.12;
  const rod=es3Add(sc,new THREE.CylinderGeometry(.022,.022,1.9,8),M('#aab4be',{metalness:.8,roughness:.3}),x,.95,z-.5);rod.rotation.x=Math.PI/2-.35;
  es3Add(sc,new THREE.CylinderGeometry(.045,.045,.34,10),M('#1c1f24',{roughness:.9}),x,1.35,z+.28).rotation.x=Math.PI/2;
  es3Add(sc,new THREE.TorusGeometry(.12,.025,6,14,Math.PI*1.5),M('#1c1f24'),x,1.2,z+.4).rotation.y=Math.PI/2;
  const ct=es3Add(sc,es3B(.42,.3,.12),M('#2c3a46',{roughness:.5,metalness:.5}),x,.35,z+.2);
  const sc2=es3Add(sc,new THREE.PlaneGeometry(.34,.2),new THREE.MeshBasicMaterial({map:cmDetT()}),x,.37,z+.265);
  [-.15,.15].forEach(o=>es3Add(sc,new THREE.CylinderGeometry(.03,.03,.3,8),M('#8a929c',{metalness:.7}),x+o,.15,z+.2));};
const cmCase=(sc,x,z)=>{const M=es3Mat,mt=new THREE.MeshStandardMaterial({map:cmCaseT(),roughness:.55});
  es3Add(sc,es3B(.9,.3,.55),mt,x,.15,z);const lid=es3Add(sc,es3B(.9,.06,.55),mt,x,.33,z-.3);lid.rotation.x=-.9;lid.position.y=.45;
  es3Add(sc,es3B(.1,.06,.04),M('#cfd4da',{metalness:.9,roughness:.2}),x,.28,z+.28);es3Add(sc,new THREE.TorusGeometry(.1,.015,6,12,Math.PI),M('#222'),x,.3,z).rotation.z=0;
  es3Add(sc,new THREE.CylinderGeometry(.03,.03,.3,8),M('#c8c8c8',{metalness:.8}),x+.2,.34,z-.05).rotation.z=Math.PI/2;es3Add(sc,new THREE.CylinderGeometry(.035,.02,.2,8),M('#222'),x-.2,.32,z).rotation.z=1.2;};
const cmHouse=(sc,x,z,w,h,d,wall,roof)=>{const k=Math.abs(Math.floor(x*3+z))%2,g=es3Set(sc,k?'shack':'house',x,z,(x>0?-.35:.35),Math.max(w,d)*(k?1.25:1.5),'w');if(g)return g;const M=es3Mat;es3Add(sc,es3B(w,h,d),M(wall,{roughness:.9}),x,h/2,z);const r=es3Add(sc,new THREE.ConeGeometry(Math.max(w,d)*.72,h*.55,4),M(roof,{roughness:.9}),x,h+h*.27,z);r.rotation.y=Math.PI/4;es3Add(sc,es3B(.5,.9,.06),M('#3a2a1c'),x,.45,z+d/2+.03);es3Add(sc,es3B(.5,.4,.06),M('#e7c97a',{emissive:'#a8782a',emissiveIntensity:.5}),x+w*.28,1.2,z+d/2+.03);};
const cmPhase=(key,i,names,cams,titles)=>{const st=ES.op.st[i];ES.ph=i;ENC.i=i;const c=cams[i];ES.cx=c[0];ES.cz=c[1];ES.focus=c[2];es3On(names[i]);
  es3Obj('' + (i+1) + '/3 · ' + titles[i],LT(st.x)+' '+TX('Toca el punto brillante del método que prefieras.','Tap the glowing marker for the method you prefer.','Tippe den Punkt der gewünschten Methode an.'));ES_SC[key].back();};

/* ---------- CAMPO DE MINAS ---------- */
const MINAS_EV=[['Acordonar la zona y alejar a todos','Cordon off the area and clear everyone','Zone absperren und alle wegschicken'],['Retirar la tierra con un pincel','Brush the soil away','Erde mit dem Pinsel abtragen'],['Identificar el tipo de espoleta','Identify the fuse type','Zündertyp bestimmen'],['Colocar el pasador de seguridad','Insert the safety pin','Sicherungsstift einsetzen'],['Extraer la espoleta','Remove the fuse','Zünder entfernen'],['Levantar la carga y retirarla','Lift the charge and carry it off','Ladung anheben und abtransportieren']];
const MINAS_ODD=[['🟫','🟫','🟫','🟠'],['🌾','🌾','🌾','🔘'],['🪨','🪨','🪨','⚠️'],['🌿','🌿','🌿','🟤'],['🍂','🍂','🍂','💣'],['🟫','🟫','🟫','🪛']];
ES_SC.minas={
  build(e){
    const sc=ES.sc,M=es3Mat;ES.d={};ES.flags=[];
    sc.background=new THREE.Color('#93a3a8');sc.fog=new THREE.Fog('#93a3a8',14,42);sc.add(new THREE.HemisphereLight(0xfff0d8,0x4a4a38,1.5));const dl=new THREE.DirectionalLight(0xffe6c0,1.1);dl.position.set(6,9,5);sc.add(dl);
    cmGround(sc,70,60,'#6a6a42',-12);cmGround(sc,13,11,'#5a4a2e',-7.5).position.y=.01;
    for(let k=0;k<10;k++)es3Add(sc,es3B(12.6,.05,.2),M('#463620',{roughness:1}),0,.03,-2.6-k*1);
    /* vallado con carteles */
    for(let x=-7;x<=7.1;x+=1.4){es3Add(sc,es3B(.1,1.2,.1),M('#5a4630'),x,.6,-1.2);}es3Add(sc,es3B(14.4,.03,.03),M('#9a9a9a'),0,1.0,-1.2);es3Add(sc,es3B(14.4,.03,.03),M('#9a9a9a'),0,.6,-1.2);
    for(const x of[-5.6,-.4,4.8]){const sg=es3Label(TX('¡MINAS!','MINES!','MINEN!'),'#ff4a3a',1.1,.5);sg.position.set(x,1.5,-1.1);sc.add(sg);}
    /* granja aislada al fondo */
    cmHouse(sc,-7.5,-17,5.2,2.6,3.6,'#8a7b64','#6a3a2a');cmHouse(sc,5.5,-17.5,4.4,3,3.4,'#7a6a52','#55382a');es3Add(sc,es3B(.1,1.8,3),M('#5a4630'),-3,.9,-14);
    es3Npc(sc,'#8a6a3a',-4.8,-14.6,Math.PI*.9,{model:'granjero',tint:'#ffffff'});
    for(const [x,z,s] of[[-10,-6,1.2],[-11,-11,1.5],[10,-5,1.3],[11,-10,1.6],[9,-14,1.2],[-9,-13,1.1],[13,-14,1.4]])cmTree(sc,x,z,s);
    for(const [x,z,s] of[[-8,-3,1],[8.6,-3.4,1.2],[-6.6,-9.5,.8],[7,-8,.9],[-9.5,-8,1.1]])cmRock(sc,x,z,s);
    /* minas enterradas: apenas un bulto de tierra */
    for(const [x,z] of[[-4,-4.6],[1.6,-3.8],[-.8,-8.4],[3.4,-6.4],[-3,-10],[2.4,-10.4]]){const m=es3Add(sc,new THREE.SphereGeometry(.28,8,6),M('#4f4028',{roughness:1}),x,.02,z);m.scale.y=.3;}
    /* ya señaladas */
    cmFlag(sc,-6,-2.4,'#ff3a2a');cmFlag(sc,6,-3.2,'#ff3a2a');
    /* ---- fase 1: localizar ---- */
    es3Hot('ground',TX('Tierra removida','Disturbed soil','Aufgewühlte Erde'),[-2.5,.3,-5],[3.4,1,3.4],[-2.5,.2],[-2.5,.2,-5]);
    cmDetector(sc,3.5,-3.2);
    es3Hot('sensor',TX('Detector de minas','Mine detector','Minensucher'),[3.5,.5,-4.6],[2.2,1.2,3.6],[3.5,.4],[3.5,.4,-4.6]);
    /* ---- fase 2: desactivar ---- */
    es3Add(sc,new THREE.CylinderGeometry(.7,.9,.04,20),M('#2a2418',{roughness:1}),0,.03,-6.6);
    if(!es3Set(sc,'mine',0,-6.6,.4,.85,'w')){es3Add(sc,new THREE.CylinderGeometry(.34,.4,.13,18),M('#4a5a3a',{roughness:.7,metalness:.3}),0,.1,-6.6);es3Add(sc,new THREE.CylinderGeometry(.07,.07,.14,8),M('#b8b04a',{metalness:.6}),0,.2,-6.6);}
    es3Set(sc,'tent',8.6,-10.4,-.5,4.4,'w');es3Set(sc,'sandbag',-6.8,-4.4,.25,2.8,'w');es3Set(sc,'sandbag',7.2,-4.8,-.3,2.6,'w');es3Set(sc,'drum',10,-6.6,0,1.0,'h');es3Set(sc,'drum',10.8,-7.2,0,1.0,'h');
    es3Hot('mine',TX('Mina al descubierto','Exposed mine','Freigelegte Mine'),[0,.2,-6.6],[1.8,1,1.8],[0,-2],[0,.2,-6.6]);
    cmCase(sc,-2.2,-5.6);es3Add(sc,new THREE.CylinderGeometry(.06,.06,.35,10),M('#2a2f36',{metalness:.6}),-1.4,.07,-5.6).rotation.z=Math.PI/2;
    es3Hot('kit',TX('Maletín de herramientas','Tool case','Werkzeugkoffer'),[-2.2,.3,-5.6],[1.6,.9,1.2],[-2.2,-2],[-2.2,.3,-5.6]);
    /* ---- fase 3: marcar la ruta ---- */
    for(let z=-2.4;z>-11;z-=1.7){cmFlag(sc,-.1,z,'#ff7a1a');ES.flags.push(z);}
    es3Hot('route',TX('Ruta a balizar','Route to flag','Zu markierende Route'),[0,.6,-7],[1.8,1.4,9.5],[0,.3],[0,.6,-7]);
    for(let k=0;k<3;k++){const t=es3Add(sc,new THREE.CylinderGeometry(.16,.16,.5,14),new THREE.MeshStandardMaterial({map:cmTntT(),roughness:.6}),4.9,.25,-9.3+k*.4);t.rotation.z=Math.PI/2;es3Add(sc,new THREE.CylinderGeometry(.012,.012,.2,5),M('#222'),5.2,.5,-9.3+k*.4).rotation.z=.5;}es3Add(sc,new THREE.TorusGeometry(.22,.03,6,14,Math.PI*1.7),M('#222'),5.5,.05,-9.2).rotation.x=Math.PI/2;
    es3Hot('charge',TX('Cargas de demolición','Demolition charges','Sprengladungen'),[4.9,.3,-9.1],[1.6,.9,1.8],[4.4,-5],[4.9,.3,-9.1]);
    for(const id in ES.hs){const h=ES.hs[id];h.my=h.mk.position.y;}
    ES.tick=t=>{};
  },
  phase(i){cmPhase('minas',i,[['ground','sensor'],['mine','kit'],['route','charge']],[[0,3.8,[0,.8,-7]],[0,3.2,[0,.4,-6.2]],[0,3.8,[1,.6,-7]]],[TX('Dónde están las minas','Where the mines are','Wo die Minen liegen'),TX('Desactivarlas una a una','Defusing them one by one','Eine nach der anderen entschärfen'),TX('Un paso seguro','A safe path','Ein sicherer Weg')]);},
  back(){ES_SC.hack.back();},
  hot(id){const m={ground:0,sensor:1,mine:0,kit:1,route:0,charge:1}[id];
    const intro={ground:TX('Busca con la vista y el tacto lo que delata una mina enterrada: tierra removida, un cable, un reflejo. Una por fila.','Look and feel for what gives away a buried mine: disturbed soil, a wire, a glint. One per row.','Suche mit Blick und Gefühl, was eine vergrabene Mine verrät: aufgewühlte Erde, ein Draht, ein Glanz. Eines pro Reihe.'),
      sensor:TX('Barre el campo con el detector: pulsa cuando suene el tono (zona verde).','Sweep the field with the detector: press when the tone rings (green zone).','Suche das Feld mit dem Detektor ab: Drücke, wenn der Ton erklingt (grüne Zone).'),
      mine:TX('Ordena los pasos del desactivado, del primero al último. Un fallo te cuesta tiempo.','Order the defusal steps from first to last. A mistake costs you time.','Ordne die Schritte der Entschärfung vom ersten bis zum letzten. Ein Fehler kostet Zeit.'),
      kit:TX('Improvisa con el equipo: reconecta el circuito con un puente.','Improvise with the kit: rewire the circuit with a jumper.','Improvisiere mit der Ausrüstung: Verdrahte die Schaltung mit einer Brücke neu.'),
      route:TX('Cruza el campo ya limpio evitando las casillas vigiladas por el sensor: son los puntos que aún no has despejado.','Cross the cleared field avoiding the cells the sensor still flags: the spots you have not cleared yet.','Überquere das geräumte Feld und meide die Felder, die der Sensor noch meldet.'),
      charge:TX('Sincroniza la detonación: pulsa en la ventana segura (zona verde) para cada carga.','Time the blast: press inside the safe window (green zone) for each charge.','Takte die Sprengung: Drücke für jede Ladung im sicheren Fenster (grüne Zone).')}[id];
    const mg={ground:TX('minijuego: lo que no encaja','minigame: what does not fit','Minispiel: was nicht passt'),sensor:TX('minijuego: el detector','minigame: the detector','Minispiel: der Detektor'),mine:TX('minijuego: orden de pasos','minigame: step order','Minispiel: Schrittfolge'),kit:TX('minijuego: puentear el circuito','minigame: jumper the circuit','Minispiel: Schaltung überbrücken'),route:TX('minijuego: cruzar sin pisar','minigame: cross safely','Minispiel: sicher queren'),charge:TX('minijuego: la detonación','minigame: the blast','Minispiel: die Sprengung')}[id];
    ES.lastHot=id;es3OptPanel(m,mg,intro);},
  refresh(){ES.lastHot?ES_SC.minas.hot(ES.lastHot):ES_SC.minas.back();},
  run(i){const o=ES.op.st[ES.ph].o[i],lvl=es3Lvl(i),df=ES.of.df,key=['ground','sensor','mine','kit','route','charge'][ES.ph*2+i],end=(r,t)=>es3OptEnd(i,r,t),title=LT(o[0]);
    if(key==='ground')mgOdd({title,time:24+lvl*2,rows:MINAS_ODD,sub:TX('En cada fila hay un punto del terreno que delata una mina enterrada. Señálalo.','Each row has one spot that gives away a buried mine. Point it out.','In jeder Reihe verrät ein Punkt eine vergrabene Mine. Zeige ihn.')},r=>end(r,.8));
    else if(key==='sensor')mgMines({title,df,lvl,intro:TX('Recorre el campo con el detector y señala cada mina antes de pisarla.','Walk the field with the detector and flag every mine before you step on it.','Geh mit dem Detektor übers Feld und markiere jede Mine, bevor du darauf trittst.')},r=>end(r,.67));
    else if(key==='mine')mgDefuse({title,df,lvl,intro:TX('Desactiva la mina con las manos, paso a paso y sin prisas.','Defuse the mine by hand, step by step, no rush.','Entschärfe die Mine von Hand, Schritt für Schritt.')},r=>end(r,.84));
    else if(key==='kit')mgWire({title,n:5,time:26+lvl,fails:2+Math.floor(lvl/2),intro:TX('Improvisa un puente en el circuito: conecta cada borne con su pareja antes de que se agote el tiempo.','Improvise a jumper on the circuit: connect each terminal to its match before time runs out.','Improvisiere eine Brücke an der Schaltung: Verbinde jede Klemme mit ihrem Gegenstück, bevor die Zeit abläuft.')},r=>end(r,1));
    else if(key==='route')mgSneak({title,lvl,df,lives:1+Math.floor(lvl/3),intro:TX('Cruza el campo ya limpio andando: tres escáneres barren franjas rojas por el suelo. Pasa por el hueco entre barridos y llega al aro verde.','Cross the cleared field on foot: three scanners sweep red bands across the ground. Slip through the gaps and reach the green ring.','Überquere das geräumte Feld zu Fuß: drei Scanner fegen rote Streifen über den Boden. Nutze die Lücken und erreiche den grünen Ring.')},r=>end(r,.6));
    else mgStamp({title,btn:TX('Colocar','Place','Setzen'),rounds:3,margin:lvl,speed:1.6+df*.25,intro:TX('Pulsa dentro de la ventana segura (zona verde) para cada carga.','Press inside the safe window (green zone) for each charge.','Drücke für jede Ladung im sicheren Fenster (grüne Zone).')},r=>end(r,.67));}
};

/* ---------- TORRE DE COMUNICACIONES ---------- */
const TORRE_ODD=[['📡','📡','📡','📻'],['📶','📶','📶','🔇'],['🛰️','🛰️','🛰️','📺'],['📻','📻','📻','🎙️'],['🔊','🔊','🔊','🔕'],['📟','📟','📟','☎️']];
const TORRE_EV=[['Sintonizar la frecuencia de la torre','Tune to the tower’s frequency','Auf die Frequenz des Turms einstellen'],['Copiar su firma de cifrado','Copy its encryption signature','Seine Verschlüsselungssignatur kopieren'],['Subir la potencia del emisor','Raise the transmitter power','Sendeleistung erhöhen'],['Inyectar la señal falsa','Inject the false signal','Das falsche Signal einspeisen'],['Borrar el rastro del origen','Wipe the origin trail','Die Herkunftsspur verwischen']];
ES_SC.torre={
  build(e){
    const sc=ES.sc,M=es3Mat;ES.d={};ES.beacons=[];
    sc.background=br3Tex(8,256,(g,W,H)=>{const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#04070f');gr.addColorStop(.5,'#0d1a2e');gr.addColorStop(.62,'#1b2c44');gr.addColorStop(1,'#0a121c');g.fillStyle=gr;g.fillRect(0,0,W,H);});sc.fog=new THREE.Fog('#0b1624',12,44);sc.add(new THREE.HemisphereLight(0x8fb0e8,0x1c2430,1.25));const mn=new THREE.DirectionalLight(0xb4c8ff,1.0);mn.position.set(-6,10,4);sc.add(mn);
    cmGround(sc,60,50,'#1e2a22',-12);
    for(const [x,z,s] of[[-11,-4,1.3],[11,-6,1.5],[-12,-12,1.6],[12,-14,1.4],[-9,-18,1.2]])cmTree(sc,x,z,s,'#1c3320');
    for(const [x,z,s] of[[-8,-2,1],[8,-3,1.2],[-6,-15,1],[7,-16,1.3]])cmRock(sc,x,z,s,'#3a3d40');
    /* torre de celosía */
    const steel=M('#8a929a',{roughness:.5,metalness:.7});
    for(let s=0;s<7;s++){const y0=s*2.3,w=3.4-s*.4,w2=3.4-(s+1)*.4;
      for(const [cx,cz] of[[-1,-1],[1,-1],[-1,1],[1,1]])es3Add(sc,new THREE.CylinderGeometry(.05,.06,2.35,6),steel,cx*(w+w2)/4,y0+1.15,-12+cz*(w+w2)/4);
      es3Add(sc,es3B(w2,.05,.05),steel,0,y0+2.3,-12+w2/2);es3Add(sc,es3B(w2,.05,.05),steel,0,y0+2.3,-12-w2/2);es3Add(sc,es3B(.05,.05,w2),steel,w2/2,y0+2.3,-12);es3Add(sc,es3B(.05,.05,w2),steel,-w2/2,y0+2.3,-12);
      const dg=es3Add(sc,es3B(.04,Math.hypot(2.3,w),.04),steel,0,y0+1.15,-12+w/2);dg.rotation.x=Math.atan(w/2.3)*.9;}
    es3Add(sc,new THREE.CylinderGeometry(.07,.09,3.4,8),steel,0,17.6,-12);
    for(const y of[16.2,8]){const bm=new THREE.MeshBasicMaterial({color:'#ff2a2a'});es3Add(sc,new THREE.SphereGeometry(.18,10,8),bm,0,y,-11.4);ES.beacons.push(bm);const l=new THREE.PointLight(0xff2a2a,0,12,1.6);l.position.set(0,y,-11);sc.add(l);bm.userData.l=l;}
    for(const [y,ry] of[[9.4,.5],[11.6,2.4]]){const d=es3Add(sc,new THREE.ConeGeometry(.8,.35,18,1,true),M('#d8dde2',{roughness:.4,metalness:.4,side:THREE.DoubleSide}),1.3*Math.cos(ry),y,-12+1.3*Math.sin(ry));d.rotation.set(Math.PI/2,0,ry);}
    /* caseta de control con puerta */
    es3Add(sc,es3B(3.4,2.6,2.6),M('#4a525a',{roughness:.7,metalness:.3}),5,1.3,-8);es3Add(sc,es3B(3.6,.15,2.8),M('#2f353b'),5,2.65,-8);es3Add(sc,es3B(.95,1.95,.07),M('#232a30',{roughness:.5,metalness:.5}),4.2,.98,-6.67);es3Add(sc,es3B(.5,.5,.05),M('#ffd88a',{emissive:'#ffb23d',emissiveIntensity:1}),5.6,1.5,-6.67);
    const lamp=new THREE.PointLight(0xffd9a0,1.6,8,1.5);lamp.position.set(4.2,2.4,-6.2);sc.add(lamp);
    es3Hot('lock',TX('Puerta de control','Control door','Kontrolltür'),[4.2,1,-6.6],[1.3,2.1,1.2],[3.6,-2.6],[4.2,1.1,-6.6]);
    es3Set(sc,'tent',-6.8,-8.6,.35,4.2,'w');es3Set(sc,'drum',-2.4,-9.6,0,1.0,'h');es3Set(sc,'radio',-1.2,-6.9,.25,1.3,'w');es3Set(sc,'drum',8.4,-9.6,0,1.0,'h');es3Set(sc,'sandbag',-.6,-5.3,0,2.6,'w');
    /* valla con un hueco */
    for(let x=-9;x<=9.1;x+=1.5){if(x>-7.6&&x<-5.4)continue;es3Add(sc,es3B(.07,1.9,.07),M('#59626a'),x,.95,-4);}
    for(const [a,b] of[[-9,-7.6],[-5.4,9]])es3Add(sc,es3B(b-a,1.8,.02),new THREE.MeshStandardMaterial({color:'#9fb4c4',transparent:true,opacity:.18,roughness:.3,metalness:.6}),(a+b)/2,.95,-4);
    es3Hot('sneak',TX('Hueco en la valla','Gap in the fence','Lücke im Zaun'),[-6.5,.9,-4],[2.4,1.9,1.4],[-6.5,.8],[-6.5,.9,-4]);
    /* generador y armario de gestión */
    if(!es3Set(sc,'gen',-3.6,-8.4,.2,1.6,'w'))es3Add(sc,es3B(1.5,.9,.8),M('#3a4a2a',{roughness:.7,metalness:.3}),-3.6,.45,-8.4);es3Add(sc,new THREE.CylinderGeometry(.08,.08,.8,8),M('#222'),-3.1,1.3,-8.4);
    es3Add(sc,es3B(.9,1.4,.55),M('#3a4350',{roughness:.5,metalness:.5}),1.6,.7,-7.2);const sm=new THREE.Mesh(new THREE.PlaneGeometry(.55,.32),new THREE.MeshBasicMaterial({map:hkScreen(TX('GESTIÓN TORRE','TOWER MGMT','TURMVERW.'),'#3cd8ff')}));sm.position.set(1.6,1.05,-6.91);sc.add(sm);
    es3Hot('mgmt',TX('Armario de gestión','Management cabinet','Verwaltungsschrank'),[1.6,.9,-7.2],[1.3,1.7,1.1],[1.6,-2.8],[1.6,1.0,-7.2]);
    /* equipo de análisis, receptor y emisor */
    for(const dx of[-.3,0,.3])es3Add(sc,es3B(.04,1.0,.04),M('#9aa4ae'),-4.4+dx,.5,-2.2+dx*.5).rotation.z=dx;const dsh=es3Add(sc,new THREE.ConeGeometry(.5,.25,18,1,true),M('#d8dde2',{side:THREE.DoubleSide,metalness:.4}),-4.4,1.15,-2.2);dsh.rotation.x=-1.1;
    es3Hot('dish',TX('Analizador de espectro','Spectrum analyzer','Spektrumanalysator'),[-4.4,.9,-2.2],[1.6,1.6,1.4],[-4.4,2.6],[-4.4,1.0,-2.2]);
    es3Add(sc,es3B(.85,.35,.55),M('#2f3a2a',{roughness:.6}),-1.6,.2,-2.6);const rs=new THREE.Mesh(new THREE.PlaneGeometry(.6,.32),new THREE.MeshBasicMaterial({map:hkScreen(TX('RX · CIFRADO','RX · CIPHER','RX · CHIFFRE'),'#4dff9a')}));rs.position.set(-1.6,.55,-2.75);rs.rotation.x=-.4;sc.add(rs);
    es3Hot('cipher',TX('Receptor con el canal cifrado','Receiver on the encrypted channel','Empfänger am verschlüsselten Kanal'),[-1.6,.4,-2.6],[1.4,1,1.2],[-1.6,2.8],[-1.6,.4,-2.6]);
    es3Add(sc,es3B(.7,.4,.5),M('#4a3a2a',{roughness:.6}),2,.2,-2.8);es3Add(sc,new THREE.CylinderGeometry(.03,.03,2.2,6),M('#9aa4ae',{metalness:.6}),2.3,1.3,-2.8);es3Add(sc,new THREE.TorusGeometry(.18,.02,6,14),M('#ffb23d',{emissive:'#ffb23d',emissiveIntensity:.8}),2.3,2.3,-2.8);
    es3Hot('trans',TX('Emisor portátil','Portable transmitter','Tragbarer Sender'),[2,.5,-2.8],[1.4,2.4,1.2],[2,2.8],[2,.8,-2.8]);
    /* personal */
    ES.guard=es3Npc(sc,'#1f2a3a',-2,-5.4,Math.PI/2,{model:'guardiad',tint:'#ffffff'});es3Npc(sc,'#222',6.8,-6.3,Math.PI*1.1,{model:'tecnico',tint:'#ffffff'});
    for(const id in ES.hs){const h=ES.hs[id];h.my=h.mk.position.y;}
    ES.tick=t=>{ES.beacons.forEach((m,i)=>{const on=Math.sin(t*2.4+i*1.5)>.2;m.color.setHex(on?0xff2a2a:0x3a0a0a);if(m.userData.l)m.userData.l.intensity=on?1.6:0;});
      if(ES.guard){ES.guard.position.x=Math.sin(t*.32)*4.6;ES.guard.rotation.y=Math.cos(t*.32)>0?Math.PI/2:-Math.PI/2;}};
  },
  phase(i){cmPhase('torre',i,[['dish','mgmt'],['cipher','trans'],['lock','sneak']],[[0,4.6,[0,3,-9]],[0,3.6,[0,1.2,-5]],[0,4.2,[1.5,1.3,-7]]],[TX('Estudiar la torre','Study the tower','Den Turm untersuchen'),TX('Las emisiones cifradas','The encrypted transmissions','Die verschlüsselten Sendungen'),TX('El control','The control room','Der Kontrollraum')]);},
  back(){ES_SC.hack.back();},
  hot(id){const m={dish:0,mgmt:1,cipher:0,trans:1,lock:0,sneak:1}[id];
    const intro={dish:TX('Analiza el espectro: en cada fila hay una emisión que no encaja con el resto. Es el punto débil.','Analyze the spectrum: each row has one transmission that does not fit. That is the weak point.','Analysiere das Spektrum: In jeder Reihe passt eine Sendung nicht. Das ist der Schwachpunkt.'),
      mgmt:TX('Entra en el sistema de gestión: salta entre nodos sin dejar rastro.','Get into the management system: hop between nodes leaving no trace.','Dringe in das Verwaltungssystem ein: Hüpfe zwischen Knoten, ohne Spuren zu hinterlassen.'),
      cipher:TX('Rompe el cifrado: adivina el código de 4 colores con los intentos que tienes.','Break the cipher: guess the 4-colour code with the tries you have.','Brich die Chiffre: Errate den 4-Farben-Code mit deinen Versuchen.'),
      trans:TX('Ordena el procedimiento para emitir una señal falsa sin que te rastreen.','Order the procedure to send a false signal without being traced.','Ordne den Ablauf, um ein falsches Signal zu senden, ohne verfolgt zu werden.'),
      lock:TX('Burla la cerradura: pulsa cuando la ganzúa esté en la zona verde. Cuatro pines.','Bypass the lock: press when the pick is in the green zone. Four pins.','Überliste das Schloss: Drücke, wenn der Dietrich in der grünen Zone ist. Vier Stifte.'),
      sneak:TX('Cuélate por el hueco de la valla esquivando la patrulla.','Slip through the gap in the fence dodging the patrol.','Schlüpfe durch die Zaunlücke und weiche der Patrouille aus.')}[id];
    const mg={dish:TX('minijuego: lo que no encaja','minigame: what does not fit','Minispiel: was nicht passt'),mgmt:TX('minijuego: saltar entre nodos','minigame: node hopping','Minispiel: Knotensprung'),cipher:TX('minijuego: descifrar','minigame: decode','Minispiel: entschlüsseln'),trans:TX('minijuego: orden de pasos','minigame: step order','Minispiel: Schrittfolge'),lock:TX('minijuego: ganzúa','minigame: lockpick','Minispiel: Dietrich'),sneak:TX('minijuego: sigilo','minigame: stealth','Minispiel: Schleichen')}[id];
    ES.lastHot=id;es3OptPanel(m,mg,intro);},
  refresh(){ES.lastHot?ES_SC.torre.hot(ES.lastHot):ES_SC.torre.back();},
  run(i){const o=ES.op.st[ES.ph].o[i],lvl=es3Lvl(i),df=ES.of.df,key=['dish','mgmt','cipher','trans','lock','sneak'][ES.ph*2+i],end=(r,t)=>es3OptEnd(i,r,t),title=LT(o[0]);
    if(key==='dish')mgOdd({title,time:24+lvl*2,rows:TORRE_ODD,sub:TX('En cada fila hay una emisión que no encaja con el resto. Señálala.','Each row has one transmission that does not fit. Point it out.','In jeder Reihe passt eine Sendung nicht. Zeige sie.')},r=>end(r,.8));
    else if(key==='mgmt')mgRoute({title,icon:'💻',goal:'🔓',haz:'🛡️',unit:TX('Rastro','Trace','Spur'),lvl:lvl,hint:lvl>=3?1:0,intro:TX('Salta de nodo en nodo hasta el sistema de gestión. Los nodos con escudo (🛡️) vigilan: evítalos y no dejes demasiado rastro.','Hop node to node to the management system. Shielded nodes (🛡️) are monitored: avoid them and keep your trace low.','Hüpfe von Knoten zu Knoten bis zum Verwaltungssystem. Abgeschirmte Knoten (🛡️) werden überwacht: Meide sie und halte die Spur klein.')},r=>end(r,1));
    else if(key==='cipher')mgCode({title,tries:7+Math.floor(lvl/2)},r=>end(r,1));
    else if(key==='trans')mgOrder({title,seq:1,ev:TORRE_EV,n:5,time:30+lvl*3,hint:lvl>=3?1:0,sub:TX('Ordena el procedimiento, del primer paso al último.','Order the procedure from the first step to the last.','Ordne den Ablauf vom ersten bis zum letzten Schritt.')},r=>end(r,.8));
    else if(key==='lock')mgStamp({title,btn:TX('Forzar','Pick','Knacken'),rounds:4,margin:lvl,speed:1.5+df*.25,intro:TX('Pulsa cuando la ganzúa esté en la zona verde. Cuatro pines.','Press when the pick is in the green zone. Four pins.','Drücke, wenn der Dietrich in der grünen Zone ist. Vier Stifte.')},r=>end(r,.75));
    else mgStealth({title,lives:1+Math.floor(lvl/3)},r=>end(r,.6));}
};

/* ---------- RASTREAR A UN DESERTOR ---------- */
const DES_ODD=[['👣','👣','👣','🐾'],['🥾','🥾','🥾','🐗'],['🍂','🍂','🍂','🚬'],['🪵','🪵','🪵','🧣'],['🌿','🌿','🌿','🩸'],['🪨','🪨','🪨','🥫']];
const DES_EV=[['Encontrar la estrella polar','Find the pole star','Den Polarstern finden'],['Orientar el mapa con la brújula','Align the map with the compass','Die Karte mit dem Kompass einnorden'],['Medir el rumbo hacia el paso','Take a bearing to the pass','Den Kurs zum Pass bestimmen'],['Fijar una referencia lejana','Fix a distant landmark','Einen fernen Orientierungspunkt festlegen'],['Estimar la distancia recorrida','Estimate the distance covered','Die zurückgelegte Strecke schätzen']];
ES_SC.desertor={
  build(e){
    const sc=ES.sc,M=es3Mat;ES.d={};
    sc.background=new THREE.Color('#c98a5a');sc.fog=new THREE.Fog('#b8855e',10,38);sc.add(new THREE.HemisphereLight(0xffd6a0,0x3a2f24,1.35));const sun=new THREE.DirectionalLight(0xffb070,1.2);sun.position.set(-8,5,2);sc.add(sun);
    cmGround(sc,80,70,'#5a5a34',-14);
    /* sendero */
    const tr=cmGround(sc,2.4,40,'#7a6648',-10);tr.position.y=.012;
    for(let k=0;k<14;k++){const z=2-k*1.6;es3Add(sc,es3B(.14,.02,.28),M('#3c2f1e',{roughness:1}),-.35+(k%2)*.7+Math.sin(k)*.15,.03,z);}
    for(const [x,z,s] of[[-9,-2,1.3],[-11,-7,1.5],[9,-4,1.4],[11.5,-9,1.6],[-10,-13,1.4],[10,-15,1.5],[-5,-18,1.2],[5,-20,1.4],[-13,-4,1.6],[13,-2,1.5],[-12,-17,1.5]])cmTree(sc,x,z,s,'#334a28');
    for(const [x,z,s] of[[-3,-6,1.2],[3.4,-7,1.4],[-4,-9.5,1.6],[3,-10.5,1.1],[0,-9,1.9],[-2,-11,1.3],[4,-12,1.7]])cmRock(sc,x,z,s,'#7b6f60');
    /* campamento abandonado */
    if(!es3Set(sc,'tent',-4.4,-3.4,.5,3.8,'w')){const tent=es3Add(sc,new THREE.ConeGeometry(1.5,1.5,4),M('#5a6a3a',{roughness:.9}),-4.2,.75,-3.2);tent.rotation.y=Math.PI/4;}
    es3Set(sc,'cot',-6.4,-1.2,.7,1.9,'w');if(es3Set(sc,'lantern',-1.9,-1.9,0,.36,'h')){const ll=new THREE.PointLight(0xffb060,.9,5,1.6);ll.position.set(-1.9,.5,-1.9);sc.add(ll);}
    es3Add(sc,new THREE.CylinderGeometry(.35,.4,.12,10),M('#2a2420',{roughness:1}),-2.6,.06,-2.4);for(let k=0;k<5;k++)es3Add(sc,es3B(.5,.05,.06),M('#3a2a1c'),-2.6,.12,-2.4).rotation.y=k*1.2;
    es3Add(sc,es3B(.5,.3,.4),M('#6a5a3a'),-3,.15,-1.6);
    es3Hot('tracks',TX('Huellas en el barro','Tracks in the mud','Spuren im Schlamm'),[0,.1,-1.5],[2.6,.6,3.4],[0,2.8],[0,.1,-1.5]);
    es3Npc(sc,'#8a6a3a',4.2,-3.4,Math.PI*1.2,{model:'civil',tint:'#ffffff'});
    es3Hot('witness',TX('Pastor de la zona','Local shepherd','Hirte der Gegend'),[4.2,1,-3.4],[1.4,2.2,1.4],[2.4,.2],[4.2,1.2,-3.4]);
    /* terreno duro y orientación */
    for(const [x,z] of[[-1.4,-7],[1,-8],[0,-9.6],[-2.2,-9]])cmRock(sc,x,z,1.5+(x>0?.3:0),'#6a5f52');
    es3Hot('terrain',TX('Pedregal','Scree slope','Geröllhalde'),[0,.7,-8.4],[3.6,1.6,3.2],[0,-3.2],[0,.6,-8.4]);
    cmRock(sc,-4.6,-8,1.6,'#6a5f52');es3Add(sc,es3B(1.3,.1,.9),M('#8a7a5a',{roughness:.8}),-4.6,.7,-8);es3Add(sc,es3B(.9,.01,.6),M('#e2d6a8'),-4.6,.76,-8);es3Add(sc,new THREE.CylinderGeometry(.09,.09,.03,12),M('#b8860b',{metalness:.7}),-4.2,.78,-8.1);
    es3Hot('stars',TX('Mapa y brújula','Map and compass','Karte und Kompass'),[-4.6,.85,-8],[1.8,1.2,1.4],[-4.6,-4.4],[-4.6,.85,-8]);
    /* cueva y el desertor */
    for(const [x,z,s] of[[-2.6,-15.6,2.4],[2.6,-15.4,2.6],[0,-16.6,3.2],[-1.2,-15.2,1.6],[1.4,-15.2,1.7]])cmRock(sc,x,z,s,'#6a5f52');
    es3Add(sc,new THREE.CircleGeometry(1.5,20),new THREE.MeshBasicMaterial({color:'#050403'}),0,1.2,-15.05);
    const lc=new THREE.PointLight(0xff8a3a,1.2,6,1.6);lc.position.set(0,1.2,-14);sc.add(lc);
    ES.dz=es3Npc(sc,'#445',0,-13.6,0,{model:'veterano',tint:'#ffffff',anim:'stand'});
    es3Hot('talk',TX('El desertor','The deserter','Der Deserteur'),[0,1.1,-13.6],[1.6,2.2,1.6],[0,-8.6],[0,1.3,-13.6]);
    es3Add(sc,es3B(.35,1.6,.35),M('#4a3a28'),3.4,.8,-12.6);es3Add(sc,es3B(1.4,.12,.12),M('#6a4a2a'),3.4,1.5,-12.6);
    es3Hot('subdue',TX('Flanco rocoso','Rocky flank','Felsflanke'),[3.2,.9,-12.8],[1.8,1.6,1.8],[3.6,-8],[3.2,.9,-12.8]);
    for(const id in ES.hs){const h=ES.hs[id];h.my=h.mk.position.y;}
    ES.tick=t=>{lc.intensity=1.1+Math.sin(t*9)*.25+Math.sin(t*13)*.15;};
  },
  phase(i){cmPhase('desertor',i,[['tracks','witness'],['terrain','stars'],['talk','subdue']],[[0,6,[0,.8,-3]],[0,-.5,[0,.7,-9]],[0,-6,[0,1.2,-14]]],[TX('Su rastro','His trail','Seine Spur'),TX('El terreno','The terrain','Das Gelände'),TX('Acorralado','Cornered','In die Enge getrieben')]);},
  back(){ES_SC.hack.back();},
  hot(id){const m={tracks:0,witness:1,terrain:0,stars:1,talk:0,subdue:1}[id];
    const intro={tracks:TX('Sigue las huellas: en cada fila hay una marca que no es de la naturaleza, algo que él dejó al pasar.','Follow the tracks: each row has a mark that is not natural, something he left behind.','Folge den Spuren: In jeder Reihe ist ein Zeichen, das nicht natürlich ist, etwas, das er zurückließ.'),
      witness:TX('El pastor lo vio pasar. Lee su estado de ánimo y elige el tono para sonsacarle.','The shepherd saw him pass. Read his mood and pick the tone to draw it out.','Der Hirte sah ihn vorbeigehen. Lies seine Stimmung und wähle den Ton, um es aus ihm herauszuholen.'),
      terrain:TX('Mantén el paso sobre el pedregal: pulsa en cada zancada (zona verde).','Keep your stride over the scree: press on each step (green zone).','Halte den Schritt auf der Geröllhalde: Drücke bei jedem Schritt (grüne Zone).'),
      stars:TX('Orienta el mapa y la brújula: ordena los pasos del primero al último.','Set the map and compass: order the steps from first to last.','Richte Karte und Kompass aus: Ordne die Schritte vom ersten bis zum letzten.'),
      talk:TX('Está asustado y armado: convéncelo de que se rinda eligiendo bien el tono.','He is scared and armed: talk him into surrendering by picking the right tone.','Er hat Angst und ist bewaffnet: Überrede ihn zur Aufgabe, indem du den richtigen Ton wählst.'),
      subdue:TX('Si intenta huir, reduce su carrera: pulsa la dirección en la que se mueve.','If he runs, cut him off: press the direction he moves.','Wenn er flieht, schneide ihm den Weg ab: Drücke die Richtung, in die er sich bewegt.')}[id];
    const mg={tracks:TX('minijuego: lo que no encaja','minigame: what does not fit','Minispiel: was nicht passt'),witness:TX('minijuego: interrogatorio','minigame: questioning','Minispiel: Befragung'),terrain:TX('minijuego: el paso','minigame: the pace','Minispiel: der Schritt'),stars:TX('minijuego: orden de pasos','minigame: step order','Minispiel: Schrittfolge'),talk:TX('minijuego: convencer','minigame: persuade','Minispiel: Überzeugen'),subdue:TX('minijuego: reducirlo','minigame: subdue','Minispiel: überwältigen')}[id];
    ES.lastHot=id;es3OptPanel(m,mg,intro);},
  refresh(){ES.lastHot?ES_SC.desertor.hot(ES.lastHot):ES_SC.desertor.back();},
  run(i){const o=ES.op.st[ES.ph].o[i],lvl=es3Lvl(i),df=ES.of.df,key=['tracks','witness','terrain','stars','talk','subdue'][ES.ph*2+i],end=(r,t)=>es3OptEnd(i,r,t),title=LT(o[0]);
    if(key==='tracks')mgOdd({title,time:24+lvl*2,rows:DES_ODD,sub:TX('En cada fila hay una marca que no es natural. Señálala.','Each row has one mark that is not natural. Point it out.','In jeder Reihe ist ein unnatürliches Zeichen. Zeige es.')},r=>end(r,.8));
    else if(key==='witness')mgTalk({title,intro:TX('El pastor desconfía de los forasteros: acierta el tono varias veces antes de que se calle.','The shepherd distrusts strangers: hit the right tone several times before he clams up.','Der Hirte misstraut Fremden: Triff mehrmals den richtigen Ton, bevor er schweigt.'),target:4,fails:3+Math.floor(lvl/3),hint:lvl>=2?2:0,
      states:[{e:'😟',t:TX('«Yo no he visto a nadie…»','“I haven’t seen anyone…”','„Ich habe niemanden gesehen…“')},{e:'😠',t:TX('«Siempre vienen a molestar a la gente honrada.»','“They always come to bother honest folk.”','„Immer belästigt man ehrliche Leute.“')},{e:'🤔',t:TX('«Si me compensáis las molestias, quizá recuerde.»','“If you make it worth my while, I might remember.”','„Wenn sich das für mich lohnt, erinnere ich mich vielleicht.“')}],
      tones:[TX('Tranquilizarle y ser amable','Reassure him and be kind','Ihn beruhigen und freundlich sein'),TX('Hablarle con firmeza','Speak firmly','Bestimmt mit ihm sprechen'),TX('Ofrecerle unas monedas','Offer a few coins','Ein paar Münzen anbieten')]},r=>end(r,1));
    else if(key==='terrain')mgStamp({title,btn:TX('Paso','Step','Schritt'),rounds:4,margin:lvl,speed:1.5+df*.25,intro:TX('Pulsa en cada zancada, dentro de la zona verde. Cuatro pasos difíciles.','Press on each stride inside the green zone. Four hard steps.','Drücke bei jedem Schritt in der grünen Zone. Vier schwierige Schritte.')},r=>end(r,.67));
    else if(key==='stars')mgOrder({title,seq:1,ev:DES_EV,n:5,time:30+lvl*3,hint:lvl>=3?1:0,sub:TX('Ordena la orientación, del primer paso al último.','Order the navigation from the first step to the last.','Ordne die Orientierung vom ersten bis zum letzten Schritt.')},r=>end(r,.8));
    else if(key==='talk')mgTalk({title,intro:TX('Está acorralado y asustado: acierta el tono antes de que haga una locura.','He is cornered and frightened: hit the right tone before he does something rash.','Er ist in die Enge getrieben und verängstigt: Triff den richtigen Ton, bevor er etwas Unüberlegtes tut.'),target:4,fails:3+Math.floor(lvl/3),hint:lvl>=2?2:0,
      states:[{e:'😰',t:TX('«¡No volveré! ¡Me fusilarán!»','“I won’t go back! They’ll shoot me!”','„Ich gehe nicht zurück! Man erschießt mich!“')},{e:'😡',t:TX('«¡Largo de aquí, no tengo nada que perder!»','“Get out, I’ve nothing to lose!”','„Verschwindet, ich habe nichts zu verlieren!“')},{e:'😢',t:TX('«Solo quería volver a casa…»','“I only wanted to go home…”','„Ich wollte nur nach Hause…“')}],
      tones:[TX('Prometerle un trato justo','Promise him fair treatment','Ihm eine faire Behandlung versprechen'),TX('Mantener la calma y la distancia','Stay calm and keep distance','Ruhig bleiben und Abstand halten'),TX('Comprender su deseo','Understand his wish','Seinen Wunsch verstehen')]},r=>end(r,1));
    else mgDuel({title,mode:'melee',rounds:6,lvl,intro:TX('Intenta escapar por los lados: pulsa la dirección hacia la que se mueve para cortarle el paso.','He tries to slip away: press the direction he moves to cut him off.','Er versucht zu entkommen: Drücke die Richtung seiner Bewegung, um ihm den Weg abzuschneiden.')},r=>end(r,.67));}
};
