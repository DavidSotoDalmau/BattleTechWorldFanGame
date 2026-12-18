/* Escenas 3D de los seis encargos restantes: estación orbital, rescate en la montaña, escolta diplomática,
   persecución, milicia y bestia. Mismo esquema que minas/torre/desertor: 3 fases con dos puntos brillantes
   (una habilidad por punto) y un minijuego por punto. Los textos de cada punto salen del propio encargo. */
ES_OPS3.push('orbita','rescate','escolta','persec','milicia','bestia');

/* minijuego por habilidad: [clase, umbral] — las clases se resuelven en cm6Run */
const CM6_MG={
  orbita:[['stealth','zgo'],['code','nav'],['simon','tec'],['logs','sci'],['stamp','dem'],['stamp2','spc']],
  rescate:[['stealth','clm'],['code','nav'],['simon','srg'],['odd','med'],['stealth','sur'],['stamp','swm']],
  escolta:[['odd','pro'],['stamp','ldr'],['simon','act'],['code','neg'],['stealth','sec'],['simon','prc']],
  persec:[['stamp','drv'],['stealth','run'],['stamp2','acr'],['simon','clm'],['stamp','mar'],['stamp2','thr']],
  milicia:[['simon','tra'],['stamp','ldr'],['code','stg'],['stealth','tac'],['odd','adm'],['logs','com']]
  ,bestia:[['stealth','tkr'],['odd','ani'],['stamp','arm'],['stamp2','thr'],['simon','ani'],['code','neg']]
};
const CM6_ODD={
  orbita:[['🔩','🔩','🔩','🪛'],['🛰️','🛰️','🛰️','☄️'],['🔋','🔋','🔋','🔌'],['🧯','🧯','🧯','🔥'],['⚙️','⚙️','⚙️','🔧'],['💡','💡','💡','🔦']],
  rescate:[['🪢','🪢','🪢','⛓️'],['🩹','🩹','🩹','🧷'],['💉','💉','💉','🩸'],['🧊','🧊','🧊','🔥'],['🥾','🥾','🥾','🧦'],['⛰️','⛰️','⛰️','🏔️']],
  escolta:[['🍷','🍷','🍷','🥂'],['🪑','🪑','🪑','🛋️'],['👔','👔','👔','🧥'],['📜','📜','📜','📃'],['🕯️','🕯️','🕯️','💡'],['🍽️','🍽️','🍽️','🔪']],
  persec:[['🚗','🚗','🚗','🚕'],['🏢','🏢','🏢','🏬'],['🚦','🚦','🚦','🚧'],['👟','👟','👟','👞'],['🧱','🧱','🧱','📦'],['🛵','🛵','🛵','🏍️']],
  milicia:[['🎯','🎯','🎯','⭕'],['📦','📦','📦','🧰'],['🪖','🪖','🪖','🎩'],['🔫','🔫','🔫','🔧'],['📻','📻','📻','📞'],['🥫','🥫','🥫','🍞']],
  bestia:[['🐄','🐄','🐄','🐃'],['🐕','🐕','🐕','🐺'],['🌾','🌾','🌾','🐾'],['🪵','🪵','🪵','🦴'],['🐑','🐑','🐑','🐐'],['🐓','🐓','🐓','🦅']]
};
const CM6_INTRO={
  stealth:[['Llega al otro lado (🚪) sin que te detecten. Cada paso tuyo mueve el peligro.','Reach the far side (🚪) without being caught. Each step of yours moves the danger.','Erreiche die andere Seite (🚪), ohne entdeckt zu werden. Jeder Schritt bewegt die Gefahr.'],['minijuego: abrirse paso','minigame: getting through','Minispiel: sich durchschlagen']],
  code:[['Deduce el código con las pistas de cada intento.','Deduce the code from each attempt’s clues.','Errate den Code anhand der Hinweise jedes Versuchs.'],['minijuego: el código','minigame: the code','Minispiel: der Code']],
  simon:[['Memoriza la secuencia y repítela.','Memorize the sequence and repeat it.','Merke dir die Folge und wiederhole sie.'],['minijuego: secuencia','minigame: sequence','Minispiel: Folge']],
  logs:[['Revisa los registros y encuentra lo que no cuadra.','Go through the logs and find what does not add up.','Prüfe die Protokolle und finde, was nicht stimmt.'],['minijuego: los registros','minigame: the logs','Minispiel: die Protokolle']],
  stamp:[['Pulsa cuando el indicador esté en la zona verde.','Press when the marker is in the green zone.','Drücke, wenn der Marker in der grünen Zone ist.'],['minijuego: el momento justo','minigame: perfect timing','Minispiel: der richtige Moment']],
  stamp2:[['Pulsa en la zona verde: aquí el margen es muy corto.','Press in the green zone: the margin is very tight here.','Drücke in der grünen Zone: Der Spielraum ist hier sehr knapp.'],['minijuego: precisión','minigame: precision','Minispiel: Präzision']],
  odd:[['En cada fila hay un elemento que no encaja. Señálalo.','Each row has one item that does not fit. Point it out.','In jeder Reihe passt ein Element nicht. Zeige es.'],['minijuego: lo que no encaja','minigame: what does not fit','Minispiel: was nicht passt']],
  spot:[['Encuentra los detalles ocultos en la escena antes de que se acabe el tiempo.','Find the hidden details in the scene before time runs out.','Finde die versteckten Details in der Szene, bevor die Zeit abläuft.'],['minijuego: buscar detalles','minigame: spot the details','Minispiel: Details suchen']]
};
function cm6Run(id,i){
  const o=ES.op.st[ES.ph].o[i],lvl=es3Lvl(i),df=ES.of.df,title=LT(o[0]),end=(r,t)=>es3OptEnd(i,r,t),k=CM6_MG[id][ES.ph*2+i][0];
  if(k==='stealth')mgStealth({title,lives:1+Math.floor(lvl/3),intro:TX(...CM6_INTRO.stealth[0])},r=>end(r,.6));
  else if(k==='code')mgCode({title,tries:7+Math.floor(lvl/2)},r=>end(r,1));
  else if(k==='simon')mgSimon({title,len:5+df-Math.floor(lvl/2),replay:lvl>=2?1:0,intro:TX(...CM6_INTRO.simon[0])},r=>end(r,1));
  else if(k==='logs')mgLogs({title,n:4,time:20+lvl*2},r=>end(r,1));
  else if(k==='stamp')mgStamp({title,rounds:3+(df>0?1:0),margin:lvl,speed:1.5+df*.25,intro:TX(...CM6_INTRO.stamp[0])},r=>end(r,.67));
  else if(k==='stamp2')mgStamp({title,rounds:4,margin:lvl,speed:1.8+df*.25,intro:TX(...CM6_INTRO.stamp2[0])},r=>end(r,.7));
  else if(k==='odd')mgOdd({title,time:24+lvl*2,rows:CM6_ODD[id],sub:TX(...CM6_INTRO.odd[0])},r=>end(r,.8));
  else mgSpot({n:3,time:24+lvl*2,hint:lvl>=3?1:0,title},r=>end(r,1));
}
function cm6Hot(id,hid){
  const m=ES.hot6[hid],k=CM6_MG[id][ES.ph*2+m][0],I=CM6_INTRO[k==='stamp2'?'stamp2':k];
  ES.lastHot=hid;es3OptPanel(m,TX(...I[1]),TX(...I[0]));
}
function cm6Def(id,cfg){
  ES_SC[id]={
    build(e){
      const sc=ES.sc;ES.d={};ES.hot6={};ES.anim6=[];
      cfg.env(sc);
      cfg.spots.forEach((ph,p)=>ph.forEach((s,k)=>{const o=ES.op.st[p].o[k];ES.hot6[s.id]=k;es3Hot(s.id,LT(o[0]),s.pos,s.size||[1.8,1.4,1.8],s.stand,s.pos);}));
      for(const hid in ES.hs){const h=ES.hs[hid];h.my=h.mk.position.y;}
      ES.tick=t=>{for(const f of ES.anim6)f(t);};
    },
    phase(i){cmPhase(id,i,cfg.spots.map(ph=>ph.map(s=>s.id)),cfg.cams,cfg.titles.map(t=>TX(t[0],t[1],t[2])));},
    back(){ES_SC.hack.back();},
    hot(hid){cm6Hot(id,hid);},
    refresh(){ES.lastHot?ES_SC[id].hot(ES.lastHot):ES_SC[id].back();},
    run(i){cm6Run(id,i);}
  };
}
const cm6Up=(g,y)=>{if(g)g.position.y=y;return g;};
const cm6Fog=(sc,bg,near,far,hemi,gnd,dirCol,dirI)=>{sc.background=new THREE.Color(bg);sc.fog=new THREE.Fog(bg,near,far);sc.add(new THREE.HemisphereLight(hemi,gnd,1.35));const d=new THREE.DirectionalLight(dirCol||0xffffff,dirI==null?1:dirI);d.position.set(5,9,6);sc.add(d);};
const cm6Pt=(sc,col,i,d,x,y,z)=>{const l=new THREE.PointLight(col,i,d,1.6);l.position.set(x,y,z);sc.add(l);return l;};
const cm6Fence=(sc,x0,x1,z,h)=>{const M=es3Mat;for(let x=x0;x<=x1+.01;x+=1.2)es3Add(sc,es3B(.1,h||1,.1),M('#6a4a2b'),x,(h||1)/2,z);for(const y of[.35,.75])es3Add(sc,es3B(x1-x0,.08,.06),M('#7a5a36'),(x0+x1)/2,y*(h||1),z);};

/* ---------- ESTACIÓN ORBITAL ---------- */
cm6Def('orbita',{
  env(sc){const M=es3Mat;
    cm6Fog(sc,'#04070c',16,48,0x8fb4e0,0x1a222c,0xcfe0ff,.7);
    /* módulo: suelo, techo y muros */
    cmGround(sc,13,26,'#2a323c',-9);const ce=cmGround(sc,13,26,'#1d242c',-9);ce.rotation.x=Math.PI/2;ce.position.y=4.6;
    es3Add(sc,es3B(.3,4.6,26),M('#3a4552',{metalness:.5,roughness:.5}),-6.5,2.3,-9);es3Add(sc,es3B(.3,4.6,26),M('#3a4552',{metalness:.5,roughness:.5}),6.5,2.3,-9);
    es3Add(sc,es3B(13,4.6,.3),M('#2f3a46',{metalness:.5}),0,2.3,-22);
    for(let z=-3;z>-21;z-=3.6){es3Add(sc,es3B(12.6,.08,.1),M('#6adfff',{emissive:'#3cc8ff',emissiveIntensity:.9}),0,4.55,z);es3Add(sc,es3B(.08,.08,3),M('#4dff9a',{emissive:'#2adf7a',emissiveIntensity:.8}),-6.3,.1,z+1.2);es3Add(sc,es3B(.08,.08,3),M('#4dff9a',{emissive:'#2adf7a',emissiveIntensity:.8}),6.3,.1,z+1.2);}
    cm6Pt(sc,0x6adfff,1.8,14,0,3.6,-6);cm6Pt(sc,0xff8a3a,1.3,10,-3,2,-14);cm6Pt(sc,0x4dff9a,1.1,10,4,2,-18);
    /* ventanal con la Tierra y un satélite */
    const pl=new THREE.Mesh(new THREE.SphereGeometry(14,40,28),es3Mat('#2a5d9a',{roughness:.8,metalness:0,emissive:'#0a2a4a',emissiveIntensity:.6}));pl.position.set(-6,-6,-44);sc.add(pl);
    const sp=[];const rg=GFX.rng(77);for(let i=0;i<500;i++)sp.push((rg()-.5)*160,(rg()-.2)*70,-60-rg()*30);const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));sc.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xdfeaff,size:1.1,sizeAttenuation:false,fog:false})));
    es3Add(sc,es3B(12,.4,.2),M('#10161d'),0,3.9,-21.9);es3Add(sc,es3B(.2,2.6,.2),M('#10161d'),-2,2.5,-21.9);es3Add(sc,es3B(.2,2.6,.2),M('#10161d'),2,2.5,-21.9);
    const sat=es3Set(sc,'sat',-3.4,-34,.5,5,'w');if(sat){sat.position.y=2.2;ES.anim6.push(t=>{sat.rotation.y=.5+t*.25;sat.position.y=2.2+Math.sin(t*.4)*.3;});}
    /* esclusa al fondo, consolas y carga flotante */
    es3Set(sc,'airlock',3.2,-21.6,0,3.0,'w');
    es3Set(sc,'cmdcon',-4.2,-8.5,Math.PI*.5,2.3,'w');es3Set(sc,'cmdcon',4.2,-13,-Math.PI*.5,2.3,'w');
    const deb=[];for(let k=0;k<9;k++){const m=es3Add(sc,es3B(.25+rg()*.4,.08+rg()*.2,.2+rg()*.3),M(k%3?'#6a737d':'#8a5a3a',{metalness:.5,roughness:.6}),(rg()-.5)*5,1.2+rg()*2.4,-4-rg()*5);m.userData.s=[rg()*2,rg()*2,rg()*2];deb.push(m);}
    ES.anim6.push(t=>{for(const m of deb){m.rotation.x=t*m.userData.s[0]*.5;m.rotation.y=t*m.userData.s[1]*.5;m.position.y+=Math.sin(t+m.userData.s[2]*3)*.0015;}});
    es3Npc(sc,'#c8cdd2',-3.4,-9.4,Math.PI*.5,{model:'tecnico'});es3Npc(sc,'#c8cdd2',3,-14,-Math.PI*.5,{model:'piloto'});
    es3Set(sc,'crate',-2.6,-16,.4,1.1,'w');es3Set(sc,'drum',1,-18,0,1.0,'h');es3Set(sc,'crate',5.4,-6,.2,1.0,'w');
    es3Add(sc,es3B(.5,.5,2.6),M('#c8cdd2',{metalness:.5}),-4.3,3.4,-14);es3Add(sc,es3B(.5,.5,2.6),M('#c8cdd2',{metalness:.5}),4.3,3.5,-10);
    es3Add(sc,es3B(.04,1.8,.04),M('#ff5a42',{emissive:'#ff3a22',emissiveIntensity:1}),-6.3,2.2,-12);
  },
  spots:[[{id:'zgo',pos:[-2.2,1.8,-5],size:[2.6,2.4,2.6],stand:[-2.2,-2.4]},{id:'nav',pos:[-4.2,1.2,-8.5],size:[1.6,1.6,2.4],stand:[-2.6,-8.5]}],
    [{id:'tec',pos:[-6.2,2.3,-12],size:[.8,2.4,2.4],stand:[-4.6,-12]},{id:'sci',pos:[4.2,1.2,-13],size:[1.6,1.6,2.4],stand:[2.6,-13]}],
    [{id:'dem',pos:[-2.6,.9,-16],size:[1.8,1.6,1.8],stand:[-1.2,-14]},{id:'spc',pos:[3.2,1.6,-21],size:[3.2,3,1.4],stand:[3,-18.6]}]],
  cams:[[0,3.2,[-2,1.8,-6]],[0,-6,[0,1.8,-12]],[0,-12,[0,1.8,-18]]],
  titles:[['Moverse a la deriva','Drifting through the module','Durch das Modul treiben'],['Sellar la brecha','Sealing the breach','Die Bresche abdichten'],['Presurizar y acoplar','Pressurize and dock','Druck aufbauen und andocken']]
});

/* ---------- RESCATE EN LA MONTAÑA ---------- */
cm6Def('rescate',{
  env(sc){const M=es3Mat;
    cm6Fog(sc,'#b9ccdb',16,52,0xeaf4ff,0x7a8a98,0xfff4e0,1.1);
    cmGround(sc,80,60,'#dfe8ee',-14);
    /* pared de roca y cumbres */
    for(const [x,z,s,c] of[[-8,-17,5,'#66625c'],[-3,-20,6.5,'#5a5650'],[4,-19,5.4,'#6c6862'],[10,-16,4.4,'#5e5a54'],[-12,-14,3.6,'#625e58']]){const m=es3Add(sc,new THREE.ConeGeometry(s*.9,s*2.4,6),M(c,{roughness:1}),x,s*1.2,z);m.rotation.y=x;es3Add(sc,new THREE.ConeGeometry(s*.45,s*.8,6),M('#f4f8fb',{roughness:.9}),x,s*2.15,z).rotation.y=x;}
    for(const [x,z,s] of[[-9,-5,1.4],[10,-6,1.6],[-11,-10,1.3],[11,-12,1.5],[6,-17,1.2]])cmTree(sc,x,z,s,'#2c4a3a');
    for(const [x,z,s] of[[-7,-3,1.2],[8,-3.4,1],[-4,-11,1.4],[2,-14,1.1],[-9,-8,.9]])cmRock(sc,x,z,s,'#7a7770');
    /* río helado */
    const rv=es3Add(sc,new THREE.PlaneGeometry(40,2.6),M('#7fb8d8',{roughness:.2,metalness:.2}),0,.03,-3.2);rv.rotation.x=-Math.PI/2;
    for(const x of[-2.4,2.6]){es3Add(sc,es3B(.04,.04,3),M('#e0c070'),x,.5,-3.2).rotation.y=Math.PI/2;}
    es3Add(sc,es3B(9,.05,.05),M('#e0c070'),0,.9,-2.2);
    /* campamento */
    es3Set(sc,'tent',-6.4,-9.2,.4,4.2,'w');es3Set(sc,'heli',7,-10.5,-.7,6.4,'w');es3Set(sc,'stretcher',-2.6,-7.2,.3,2.4,'w');es3Set(sc,'cot',-4.2,-6.4,.6,2.2,'w');
    es3Set(sc,'crate',3.4,-6.2,.3,1.0,'w');es3Set(sc,'crate',3.8,-7,-.2,.9,'w');es3Set(sc,'lantern',-1.1,-8.4,0,.5,'h');
    es3Npc(sc,'#b0402f',-2.6,-8.2,0,{model:'tecnico'});es3Npc(sc,'#3a5a8a',-1.2,-10,.8,{model:'veterano'});es3Npc(sc,'#7a6a3a',.6,-11,-.5,{model:'civil'});es3Npc(sc,'#7a6a3a',5.2,-8.4,2.6,{model:'piloto'});es3Npc(sc,'#7a6a3a',-4.6,-7.2,1,{model:'empleada'});
    for(let k=0;k<5;k++)es3Add(sc,es3B(.03,.9,.03),M('#e8e8e8'),-3.6+k*.15,.45,-14).rotation.z=.15;
    es3Add(sc,es3B(.025,6.5,.025),M('#d89a3a'),-6,3.3,-16.4).rotation.z=.04;
    cm6Pt(sc,0xffe0a0,1,7,-1.1,1.1,-8.4);
  },
  spots:[[{id:'clm',pos:[-6,3,-16],size:[4.4,5,2],stand:[-5,-12.5]},{id:'nav',pos:[3.6,.7,-6.6],size:[2.4,1.4,2.2],stand:[2,-4.6]}],
    [{id:'srg',pos:[-2.6,.7,-7.2],size:[2.6,1.2,1.6],stand:[-1.2,-5.2]},{id:'med',pos:[-4.4,.7,-6.4],size:[2,1.2,1.8],stand:[-5.6,-4.6]}],
    [{id:'sur',pos:[-.2,1,-11],size:[3.6,1.8,2.2],stand:[1.6,-8.6]},{id:'swm',pos:[0,.4,-3.2],size:[7,1,3],stand:[0,-.8]}]],
  cams:[[0,3.2,[-1,1.8,-9]],[0,2.8,[-3,.9,-7]],[0,2.4,[0,.8,-7]]],
  titles:[['Llegar hasta ellos','Reaching them','Zu ihnen gelangen'],['Atender al herido','Treating the injured','Den Verletzten versorgen'],['Sacarlos de la montaña','Getting them off the mountain','Sie vom Berg holen']]
});

/* ---------- ESCOLTA DIPLOMÁTICA ---------- */
cm6Def('escolta',{
  env(sc){const M=es3Mat;
    cm6Fog(sc,'#1a1214',18,50,0xffe6c8,0x3a2a22,0xffd9a8,.7);
    cmGround(sc,22,26,'#4a3426',-9);
    /* alfombra roja */
    es3Add(sc,es3B(2.2,.02,15),M('#8a1d2a',{roughness:1}),0,.03,-5.5);
    for(const s of[-1,1]){es3Add(sc,es3B(.3,5.2,26),M('#6a5042',{roughness:.9}),s*11,2.6,-9);for(let z=-2;z>-20;z-=4.5){es3Add(sc,es3B(.5,3.6,.5),M('#8a6a50'),s*10.7,1.8,z);es3Add(sc,new THREE.CylinderGeometry(.12,.12,.5,10),M('#ffe3a0',{emissive:'#ffb84a',emissiveIntensity:1.1}),s*10.2,3.2,z);cm6Pt(sc,0xffc880,1.1,8,s*9.6,3.1,z);}}
    es3Add(sc,es3B(22,5.2,.3),M('#5a4538',{roughness:.9}),0,2.6,-22);const ce=cmGround(sc,22,26,'#2b1f1a',-9);ce.rotation.x=Math.PI/2;ce.position.y=5.2;
    /* cortinas y estandartes */
    for(const x of[-6,0,6])es3Add(sc,es3B(2.2,3.4,.06),M(x?'#1d3a6a':'#8a1d2a',{roughness:1}),x,2.8,-21.8);
    /* mesas de banquete y sillas */
    es3Set(sc,'banq',-5.4,-9.5,0,3.3,'w');es3Set(sc,'banq',5.4,-9.5,0,3.3,'w');es3Set(sc,'banq',-2.6,-16,0,3.3,'w');es3Set(sc,'banq',2.8,-16,0,3.3,'w');
    for(const [cx,cz] of[[-5.4,-9.5],[5.4,-9.5],[-2.6,-16],[2.8,-16]])for(let a=0;a<4;a++){const an=a*Math.PI/2+.4;es3Set(sc,'chair',cx+Math.cos(an)*1.55,cz+Math.sin(an)*1.55,-an+Math.PI/2+Math.PI,1.1,'h');}
    es3Set(sc,'limo',9,-3.6,-Math.PI/2+.25,4.7,'w');
    es3Set(sc,'podium',0,-20.4,0,1.9,'h');
    es3Npc(sc,'#2a2f3a',-5.4,-8.2,Math.PI,{model:'mercader',sit:true});es3Npc(sc,'#7a2a3a',5.4,-8.2,Math.PI,{model:'empleada',sit:true});es3Npc(sc,'#3a5a4a',-2.6,-14.7,Math.PI,{model:'inspectora'});es3Npc(sc,'#3a3a5a',0,-2.4,0,{model:'piloto'});es3Npc(sc,'#3a3a5a',-2,-3.4,.2,{model:'guardiai'});es3Npc(sc,'#3a3a5a',2,-3.4,-.2,{model:'guardiad'});es3Npc(sc,'#3a3a5a',8,-1.6,Math.PI/2,{model:'guardiad'});
    es3Add(sc,new THREE.TorusGeometry(1.2,.05,8,40),M('#ffd27a',{emissive:'#ffb84a',emissiveIntensity:1,metalness:.8}),0,4.3,-12).rotation.x=Math.PI/2;
  },
  spots:[[{id:'pro',pos:[0,.9,-3.6],size:[2.8,1.8,2.4],stand:[0,-1.4]},{id:'ldr',pos:[0,1.4,-19.4],size:[2.6,2.6,1.4],stand:[0,-17.6]}],
    [{id:'act',pos:[5.4,1.4,-10],size:[3.4,2,3],stand:[3.2,-7.6]},{id:'neg',pos:[-5.4,1.4,-10],size:[3.4,2,3],stand:[-3.2,-7.6]}],
    [{id:'sec',pos:[8.6,1,-3.6],size:[2,1.8,5],stand:[6.6,-1.8]},{id:'prc',pos:[0,1.8,-16],size:[6.8,2.2,3.4],stand:[0,-13.2]}]],
  cams:[[0,2.6,[0,1.4,-9]],[0,-3,[0,1.4,-12]],[0,2.6,[1,1.4,-10]]],
  titles:[['La llegada a la corte','Arriving at court','Die Ankunft bei Hof'],['La cena','The banquet','Das Bankett'],['Algo no cuadra','Something is off','Etwas stimmt nicht']]
});

/* ---------- PERSECUCIÓN POR LA CIUDAD ---------- */
cm6Def('persec',{
  env(sc){const M=es3Mat;
    cm6Fog(sc,'#8a9aa8',16,48,0xdfe8f0,0x4a5058,0xfff0d0,1.0);
    cmGround(sc,60,60,'#3a3e44',-14);
    /* calle con marcas y aceras */
    for(let z=-1;z>-30;z-=2.4)es3Add(sc,es3B(.15,.02,1.2),M('#e8e0b0'),0,.035,z);
    for(const s of[-1,1]){es3Add(sc,es3B(3.4,.2,60),M('#8a8d90',{roughness:1}),s*6.2,.1,-14);}
    /* edificios */
    const cols=['#7a6a5a','#5a6a7a','#8a7a64','#6a5a58','#566a62'];let k=0;
    for(const s of[-1,1])for(let z=-2;z>-28;z-=5.4){const h=5+((k*37)%7);es3Add(sc,es3B(5,h,5),M(cols[k%5],{roughness:.9}),s*10.2,h/2,z);for(let y=1.6;y<h-.8;y+=1.5)for(const dz of[-1.4,0,1.4])es3Add(sc,es3B(.05,.7,.7),M('#cfe2ee',{emissive:'#6a8aa0',emissiveIntensity:.35}),s*7.65,y,z+dz);k++;}
    /* farolas */
    for(const s of[-1,1])for(let z=-3;z>-26;z-=7){es3Add(sc,new THREE.CylinderGeometry(.06,.08,3.6,8),M('#2a2f36',{metalness:.6}),s*5.1,1.8,z);es3Add(sc,es3B(.5,.1,.14),M('#ffe3a0',{emissive:'#ffcf6a',emissiveIntensity:1}),s*4.85,3.6,z);}
    /* coches aparcados, vallas, contenedores y cajas */
    es3Set(sc,'jeep',-3.3,-5.4,Math.PI/2+.15,3.2,'w');es3Set(sc,'limo',3.4,-9.6,Math.PI/2+.12,4.6,'w');
    es3Set(sc,'crate',4.9,-5.8,.3,1.0,'w');es3Set(sc,'crate',5.3,-6.6,-.2,.9,'w');cm6Up(es3Set(sc,'crate',5.1,-6.1,.1,.8,'w'),.9);es3Set(sc,'drum',4.7,-8.2,0,1.0,'h');es3Set(sc,'drum',5.4,-8.8,0,1.0,'h');
    es3Set(sc,'barrera',0,-10,0,3.4,'w');es3Set(sc,'sandbag',-4.6,-14.4,.2,2.4,'w');
    es3Npc(sc,'#3a3a3a',0,-17.4,Math.PI,{model:'mercader'});es3Npc(sc,'#7a5a3a',-5.5,-3.4,.5,{model:'civil'});es3Npc(sc,'#7a5a3a',5.6,-4.2,-.5,{model:'empleada'});es3Npc(sc,'#7a5a3a',-5.4,-9.6,1,{model:'guardiad'});
    /* cornisas y pasarela entre tejados */
    es3Add(sc,es3B(9,.2,1.4),M('#5a5a5a',{metalness:.5}),0,5.2,-18.8);es3Add(sc,es3B(.1,1,9),M('#a0a4a8'),-6.2,3.4,-9).rotation.z=.04;
  },
  spots:[[{id:'drv',pos:[-3.3,1,-5.4],size:[3.4,1.6,1.8],stand:[-1.6,-3.2]},{id:'run',pos:[0,.6,-9.4],size:[4.6,1.4,2],stand:[0,-6.6]}],
    [{id:'acr',pos:[0,3.2,-18.8],size:[8,2.2,2.2],stand:[0,-15.8]},{id:'clm',pos:[-6.6,3,-12],size:[1.6,5.6,4.6],stand:[-4.6,-11]}],
    [{id:'mar',pos:[0,1.2,-17.4],size:[1.8,2.4,1.8],stand:[0,-14.6]},{id:'thr',pos:[5,.7,-7],size:[2.4,1.6,3.4],stand:[3,-6]}]],
  cams:[[0,3.4,[0,1.2,-9]],[0,-2,[0,2,-15]],[0,-3,[0,1.6,-14]]],
  titles:[['Tras sus pasos','On his heels','Ihm auf den Fersen'],['Por vallas y tejados','Over fences and rooftops','Über Zäune und Dächer'],['Darle caza','Running him down','Ihn stellen']]
});

/* ---------- INSTRUIR A LA MILICIA ---------- */
cm6Def('milicia',{
  env(sc){const M=es3Mat;
    cm6Fog(sc,'#a9c4d8',16,52,0xfff2dc,0x5a6a3a,0xffe6b8,1.15);
    cmGround(sc,80,60,'#6e8244',-14);cmGround(sc,14,14,'#8a7a50',-8).position.y=.01;
    for(const [x,z,s] of[[-12,-6,1.4],[12,-8,1.6],[-13,-14,1.5],[13,-16,1.3],[-8,-20,1.3]])cmTree(sc,x,z,s);
    for(const [x,z,s] of[[-9,-3,1],[9.4,-3,1.1],[-11,-10,1.2]])cmRock(sc,x,z,s);
    cmHouse(sc,-11,-18,5,2.8,4,'#8a7b64','#6a3a2a');cmHouse(sc,10,-19,4.4,3,3.6,'#7a6a52','#55382a');
    /* campo de tiro */
    for(let k=0;k<5;k++)es3Set(sc,'dummy',-4+k*2,-13.6,.05*(k-2),2.1,'h');
    es3Add(sc,es3B(10,.4,.6),M('#7a5a36'),0,.2,-11.6);for(const x of[-5,5])es3Add(sc,es3B(.3,1.6,.3),M('#5a4630'),x,.8,-11.6);
    es3Set(sc,'lookout',-8,-9.6,.4,6.2,'h');es3Set(sc,'tent',8.4,-8.4,-.4,4.4,'w');es3Set(sc,'crate',3.8,-6,.3,1.0,'w');es3Set(sc,'crate',4.6,-6.4,-.2,1.0,'w');cm6Up(es3Set(sc,'crate',3.9,-6.2,.1,.9,'w'),.9);
    es3Set(sc,'desk',6.2,-4.6,-Math.PI/2,2.4,'w');es3Set(sc,'radio',-3.6,-6.4,.3,1.2,'w');es3Set(sc,'sandbag',-1.5,-9.6,0,2.8,'w');es3Set(sc,'jeep',-8.6,-3.6,.9,3.2,'w');es3Set(sc,'drum',9.8,-5.6,0,1,'h');
    for(let k=0;k<6;k++)es3Npc(sc,['#6a7a4a','#5a6a3a','#7a7a52'][k%3],-3+k*1.1,-8+((k*7)%3)*.9,0,{model:['guardiad','guardiai','civil','guardiad','empleada','guardiai'][k]});es3Npc(sc,'#6a7a4a',0,-6.6,Math.PI,{model:'veterano'});
    cmFlag(sc,0,-2,'#2a5aaa');
  },
  spots:[[{id:'tra',pos:[0,1,-9.2],size:[7,2,3.6],stand:[0,-6.2]},{id:'ldr',pos:[-1,1,-3.6],size:[4.6,2,3],stand:[2.6,-2.2]}],
    [{id:'stg',pos:[6.2,1,-4.6],size:[2.6,1.4,2.4],stand:[4.2,-3.2]},{id:'tac',pos:[-8,3,-9.6],size:[2,6,2],stand:[-5.8,-8]}],
    [{id:'adm',pos:[4.2,.7,-6.2],size:[2.4,1.6,2.2],stand:[2.4,-4.6]},{id:'com',pos:[-3.6,.7,-6.4],size:[1.8,1.4,1.8],stand:[-2,-4.8]}]],
  cams:[[0,4,[0,1.2,-9]],[0,4,[0,1.6,-6.5]],[0,4,[0,1,-6]]],
  titles:[['Los reclutas','The recruits','Die Rekruten'],['Defender el pueblo','Defending the village','Das Dorf verteidigen'],['Provisiones y radios','Supplies and radios','Vorräte und Funk']]
});

/* ---------- UNA BESTIA EN EL GANADO ---------- */
cm6Def('bestia',{
  env(sc){const M=es3Mat;
    cm6Fog(sc,'#7a8a98',14,46,0xdde4e8,0x4a5a34,0xc8d4ff,.8);
    cmGround(sc,80,60,'#5c7a3a',-14);
    for(const [x,z,s] of[[-11,-6,1.5],[12,-7,1.6],[-12,-14,1.4],[13,-15,1.5],[3,-21,1.6],[-4,-22,1.4]])cmTree(sc,x,z,s,'#2a4a2a');
    for(const [x,z,s] of[[-6,-4,1],[9,-3.6,1.2],[6,-12,1.4]])cmRock(sc,x,z,s);
    es3Set(sc,'barn',-8.4,-11.6,.3,7.2,'w');cm6Fence(sc,-6,8,-2.2,1.1);cm6Fence(sc,-6,8,-16.5,1.1);
    es3Set(sc,'cow',-3.4,-8.4,.6,2.0,'w');es3Set(sc,'cow',-5.6,-10.4,-.5,2.0,'w');es3Set(sc,'cow',-1.2,-11.6,2.2,2.0,'w');es3Set(sc,'cow',-6.8,-7.2,1.4,2.0,'w');
    const hurt=es3Set(sc,'cow',-2.8,-9.6,1.6,2.0,'w');if(hurt)hurt.rotation.z=1.2,hurt.position.y=.6;
    es3Set(sc,'beast',7,-14.6,-.9,3.8,'h');cm6Pt(sc,0xff3a2a,1.2,8,6.4,1.2,-13.6);
    for(const [x,z] of[[3.6,-6.4],[3.2,-7.4],[3.9,-8.3],[3.3,-9.3]]){const m=es3Add(sc,new THREE.CylinderGeometry(.22,.22,.04,10),M('#3a2a1a',{roughness:1}),x,.03,z);m.scale.z=1.4;}
    for(const [x,z] of[[1.6,-3.6],[2.4,-11.4],[-.4,-13]]){const h=es3Add(sc,new THREE.CylinderGeometry(.5,.5,.8,14),M('#c8a84a',{roughness:1}),x,.4,z);h.rotation.z=Math.PI/2;}
    es3Set(sc,'crate',5.6,-4.2,.4,.9,'w');es3Set(sc,'jeep',6.4,-2.6,Math.PI/2+.5,3.2,'w');
    es3Npc(sc,'#7a5a3a',1.2,-4,.3,{model:'veterano'});es3Npc(sc,'#4a6a8a',3.2,-3.4,-.3,{model:'civil'});es3Npc(sc,'#8a3a3a',-.2,-2.8,.6,{model:'empleada'});es3Npc(sc,'#8a3a3a',4.8,-4.6,-.8,{model:'tecnico'});
  },
  spots:[[{id:'tkr',pos:[3.5,.3,-7.8],size:[1.8,1,4],stand:[2,-5.6]},{id:'ani',pos:[-1.6,.8,-3.2],size:[2.6,1.6,2],stand:[0,-1.2]}],
    [{id:'arm',pos:[2,1,-10.4],size:[4,2,2.6],stand:[1,-6.4]},{id:'thr',pos:[7,1.6,-14.4],size:[3,3.2,3],stand:[4.6,-9.4]}],
    [{id:'ani2',pos:[-4.2,.8,-7.4],size:[4.2,1.6,4.2],stand:[-2.6,-3.6]},{id:'neg',pos:[2.2,1,-3.8],size:[3.6,2,2.4],stand:[3.2,-1.6]}]],
  cams:[[0,4,[2,.8,-8]],[0,4,[3,1.2,-10]],[0,4,[-2,1,-8]]],
  titles:[['Dar con su rastro','Finding its trail','Seiner Spur folgen'],['Cara a cara','Face to face','Auge in Auge'],['Tras la bestia','After the beast','Nach dem Raubtier']]
});
