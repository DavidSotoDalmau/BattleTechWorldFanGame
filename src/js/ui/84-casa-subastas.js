/* ====== CASA DE SUBASTAS (ciudad): compras para la unidad en la escena 3D de subasta ====== */
/* Lotes: piezas (blindaje, estructura, armas, componentes), BattleMechs completos (poco frecuentes) y cazas (rarísimos). */
const HOUSE_PROP={motor:'prop_motor.glb',actuadores:'prop_actuadores.glb',miomero:'prop_miomero.glb'};
const HOUSE_PACK=[
  ()=>({n:L3('Motor de fusión','Fusion engine','Fusionsreaktor'),prop:'motor',it:[['cmp:eng',1],['ieq',10+rnd(20)]]}),
  ()=>({n:L3('Actuadores y giroscopio','Actuators and gyroscope','Aktuatoren und Gyroskop'),prop:'actuadores',it:[['cmp:gyro',1],['ieq',20+rnd(30)]]}),
  ()=>({n:L3('Bobinas de miómero','Myomer bundles','Myomer-Bündel'),prop:'miomero',it:[['isp',80+rnd(120)],['loc',1]]}),
  ()=>({n:L3('Blindaje y estructura','Armor and structure','Panzerung und Struktur'),it:[['arm',150+rnd(300)],['isp',30+rnd(90)]]}),
  ()=>{const cw=pmClanW(),pool=Object.keys(WPN).filter(k=>WPN[k].c>0&&WPN[k].sl&&!cw.has(k)&&WPN[k].dmg!=null).sort(()=>Math.random()-.5).slice(0,2+rnd(3));return {n:L3('Armas surtidas','Assorted weapons','Gemischte Waffen'),it:pool.map(k=>['wep:'+k,WPN[k].sl>=4?1:1+rnd(3)])};},
  ()=>({n:L3('Chasis desmontados','Stripped chassis','Zerlegte Chassis'),it:[['loc',1+rnd(3)],['isp',40+rnd(80)]]}),
  ()=>{const ks=Object.keys(CMPN).sort(()=>Math.random()-.5).slice(0,2);return {n:L3('Componentes de mech','Mech components','Mech-Komponenten'),it:ks.map(k=>['cmp:'+k,1]).concat([['ieq',10+rnd(25)]])};},
  ()=>({n:L3('Munición y equipo','Ammo and gear','Munition und Ausrüstung'),it:[['ieq',30+rnd(60)],['arm',60+rnd(120)]]})
];
const houseVal=it=>it.reduce((a,[id,n])=>a+pmBase(id)*n,0);
/* qué se subasta depende del mundo: población, dueño y si es zona sin ley */
const HOUSE_OUTLAW=['PIR','IND','MH','OA','TC','RIM','ABN','UND','MERC','IP','ST','DD','SKC','DS'];
function houseCtx(){
  const o=OWN(S.loc),pop=POP(S.loc),tier=pop>=4e9?3:pop>=1.5e9?2:pop>=2e8?1:0,out=!o||HOUSE_OUTLAW.includes(o);
  return {o,pop,tier,out,fac:o&&FNAME[o]?FNAME[o]:null,mechP:[.07,.15,.22,.30][tier]*(out?.7:1),maxT:[50,70,85,100][tier],aeroP:out?(tier>=2?.02:0):[0,.015,.04,.08][tier],usedP:out?.85:tier>=2?.4:.6,mult:out?.8:tier===3?1.1:1};
}
function houseOrigin(c,kind){
  if(c.out)return kind==='mech'?TX('rescatado por chatarreros','salvaged by scrappers','von Schrotthändlern geborgen'):TX('botín y chatarra sin papeles','loot and scrap without papers','Beute und Schrott ohne Papiere');
  return TX('excedentes de '+(c.fac||'las fuerzas locales'),'surplus of '+(c.fac||'the local forces'),'Überschüsse von '+(c.fac||'den lokalen Streitkräften'));
}
function houseLotOne(k,used,c){
  c=c||houseCtx();
  const r=Math.random(),yr=Math.floor(dkey()/100),rd5=v=>Math.max(1000,Math.round(v/500)*500);
  if(!used.aero&&r<c.aeroP){const ks=Object.keys(AFT).filter(x=>AFT[x].y<=yr);if(ks.length){used.aero=1;const a=pick(ks),d=AFT[a],T=rd5(d.c*(.55+Math.random()*.25)*c.mult);
    return {k,kind:'aero',key:a,T,desc:TX('un caza aeroespacial '+d.n+' ('+d.v+') con su bodega de mantenimiento','an aerospace fighter '+d.n+' ('+d.v+') with its maintenance cradle','ein Raumjäger '+d.n+' ('+d.v+') samt Wartungsgestell')+' · '+houseOrigin(c,'aero'),short:d.n+' '+d.v,reads:[],start:rd5(T*.25)};}}
  if(r<c.aeroP+c.mechP){const ks=Object.keys(MECHS).filter(x=>!MECHS[x].clan&&!MECHS[x].custom&&mechAvail(x)&&MECHS[x].c<=9e6&&MECHS[x].t<=c.maxT);if(ks.length){const m=pick(ks),u=Math.random()<c.usedP,T=rd5(MECHS[m].c*(u?.6:.92)*(.9+Math.random()*.2)*c.mult);
    return {k,kind:'mech',key:m,used:u,T,desc:TX('un BattleMech '+mechLabel(m)+(u?' usado, con desgaste':' en buen estado'),'a BattleMech '+mechLabel(m)+(u?', used and worn':' in good condition'),'ein BattleMech '+mechLabel(m)+(u?', gebraucht':' in gutem Zustand'))+' · '+houseOrigin(c,'mech'),short:mechLabel(m),reads:[],start:rd5(T*.22)};}}
  const p=pick(HOUSE_PACK)(),val=houseVal(p.it),T=rd5(val*(.8+Math.random()*.4)*c.mult);
  return {k,kind:'parts',it:p.it,prop:p.prop,T,desc:p.it.map(([id,n])=>n+' × '+pmName(id)).join(', ')+' · '+houseOrigin(c,'parts'),short:LT(p.n),reads:[],start:rd5(T*.2)};
}
function houseInit(e){
  const used={},c=houseCtx(),lots=['A','B','C'].map(k=>houseLotOne(k,used,c));
  return {house:true,ctx:c,lots,acts:5,cap:Math.max(0,S.cb),chosen:null,best:Math.max(...lots.map(l=>l.T))};
}
/* ¿cabe lo comprado? */
function houseFits(l){
  if(!l)return false;if(l.kind==='aero')return (S.aero||[]).length<aeroCap();if(l.kind==='mech')return true;
  const sv=l.it.map(([id])=>[id,pmHave(id)]);l.it.forEach(([id,n])=>pmSet(id,pmHave(id)+n));const ok=whUsed()<=whCap()+1e-9;sv.forEach(([id,v])=>pmSet(id,v));return ok;
}
/* figuras sobre la tarima del lote: un mech o un caza */
function houseLotMesh(sc,l,z,rust){
  if(l.prop){try{const b=mdBytes(HOUSE_PROP[l.prop]),t=glbParse(b),c=t.clone(true),bb=new THREE.Box3().setFromObject(c),sz=bb.getSize(new THREE.Vector3()),k=1.5/Math.max(sz.x,sz.y,sz.z),ct=bb.getCenter(new THREE.Vector3());
    c.scale.multiplyScalar(k);c.position.set(-6.1-ct.x*k,.18+(sz.y*k)/2-ct.y*k,z-ct.z*k);if(typeof GFX3==='object')GFX3.mats(c,ES.r);sc.add(c);es3Add(sc,es3B(1.7,.12,1.7),es3Mat('#2a2e33',{roughness:.6,metalness:.5}),-6.1,.24,z);return;}catch(e){}}
  /* mechs y cazas con su modelo 3D real (los mismos de la batalla), mirando a la sala */
  try{const cat=l.kind==='aero'?'aero':'mechs',MM=(typeof MODEL_MAP==='object'&&MODEL_MAP)||{};let f=(MM[cat]||{})[l.key];if(!f&&cat==='mechs'&&typeof mdFallback==='function'&&MECHS[l.key])f=mdFallback('mechs',l.key,MECHS[l.key]);
    const b=f&&mdBytes(f);if(b){const t=mdNorm(glbParse(b),cat,null,f),c=t.clone(true),big=cat==='mechs'?3.1:3.0;c.scale.setScalar(big);c.position.set(-6.1,cat==='aero'?.55:.18,z);if(typeof GFX3==='object')GFX3.mats(c,ES.r);sc.add(c);es3Add(sc,es3B(1.9,.12,1.9),es3Mat('#2a2e33',{roughness:.6,metalness:.5}),-6.1,.24,z);return;}}catch(e){}
  const M=es3Mat,c=rust?'#6b5a44':'#566a54',m=M(c,{roughness:.6,metalness:.5}),dk=M('#2a2e33',{roughness:.7,metalness:.5}),x=-6.1;
  if(l.kind==='mech'){
    for(const s of[-1,1]){es3Add(sc,es3B(.32,1.1,.38),m,x,.75,z+s*.34);es3Add(sc,es3B(.42,.2,.6),dk,x+.08,.28,z+s*.34);es3Add(sc,es3B(.3,.34,.7),m,x,1.5,z+s*.7);}
    es3Add(sc,es3B(.9,.8,1.0),m,x,1.65,z);es3Add(sc,es3B(.5,.34,.5),dk,x+.1,2.25,z);es3Add(sc,es3B(.9,.2,.2),dk,x+.55,1.55,z-.55);es3Add(sc,es3B(.9,.2,.2),dk,x+.55,1.55,z+.55);
    const ra=es3Add(sc,new THREE.CylinderGeometry(.08,.08,1.2,8),dk,x+.9,1.55,z-.55);ra.rotation.z=Math.PI/2;const rb=es3Add(sc,new THREE.CylinderGeometry(.08,.08,1.2,8),dk,x+.9,1.55,z+.55);rb.rotation.z=Math.PI/2;
  }else{
    es3Add(sc,es3B(1.9,.34,.46),m,x,.62,z);es3Add(sc,es3B(.5,.28,.34),dk,x+.9,.7,z);
    for(const s of[-1,1]){const w=es3Add(sc,es3B(.8,.06,1.0),m,x-.1,.58,z+s*.7);w.rotation.y=s*.5;es3Add(sc,es3B(.28,.5,.06),dk,x-.85,.9,z+s*.18);}
    es3Add(sc,es3B(.18,.24,.1),dk,x-.2,.45,z+.45);es3Add(sc,es3B(.18,.24,.1),dk,x-.2,.45,z-.45);
  }
}
function houseOpen(){
  const e={id:'house',op:'subasta',house:true,rew:0,df:0,cl:'—'};
  ENC={of:e,i:0,ok:0,ko:0,pend:null,used:false,log:[],actor:null};closeModal();
  if(!es3Can('subasta')||!es3Open(e)){ENC=null;return false;}
  const b=document.querySelector('#es3 [data-act="esskip"]');if(b)b.textContent=TX('Salir','Leave','Verlassen');
  return true;
}
function houseFinish(){
  const D=ES.d,l=D&&D.lots.find(x=>x.k===D.chosen),r=D&&D.res,L=[];let got=false;
  if(l&&r&&r.won){
    const fee=D.pfail?Math.round(r.paid*.15):0,tot=Math.min(S.cb,r.paid+fee);S.cb-=tot;got=true;
    L.push(TX('Pagas '+fmt(r.paid)+' C por el lote '+l.k+(fee?' y '+fmt(fee)+' C de tasas.':'.'),'You pay '+fmt(r.paid)+' C for lot '+l.k+(fee?' plus '+fmt(fee)+' C in fees.':'.'),'Du zahlst '+fmt(r.paid)+' C für Los '+l.k+(fee?' plus '+fmt(fee)+' C Gebühren.':'.')));
    if(l.kind==='mech'){S.mechs.push(mkMech(l.key,l.used));L.push(TX('El '+mechLabel(l.key)+' entra en tu hangar'+(l.used?' (hay que repararlo).':'.'),'The '+mechLabel(l.key)+' joins your hangar'+(l.used?' (needs repairs).':'.'),'Der '+mechLabel(l.key)+' kommt in deinen Hangar'+(l.used?' (braucht Reparatur).':'.')));}
    else if(l.kind==='aero'){S.aero=S.aero||[];S.apool=S.apool||[];S.aero.push({id:newId(),key:l.key,pil:S.apool.length?S.apool.shift():aeroPilotNew(),st:null,m:0});L.push(TX('El '+AFT[l.key].n+' queda en tu hangar aeroespacial.','The '+AFT[l.key].n+' is in your aerospace hangar.','Der '+AFT[l.key].n+' steht in deinem Raumhangar.'));}
    else{l.it.forEach(([id,n])=>{let have=pmHave(id),k=n;while(k>0){pmSet(id,have+k);if(whUsed()<=whCap()+1e-9)break;k--;}if(k<n)pmSet(id,have+k);L.push('+'+k+' × '+pmName(id));});L.push(TX('Todo va a tu almacén.','Everything goes to your warehouse.','Alles geht in dein Lager.'));}
    ENC.log.forEach(id=>{const w=S.warriors.find(x=>x.id===id);if(w)w.xp+=3;});
    jlog(TX('Casa de subastas: compras '+l.short+' por '+fmt(r.paid+fee)+' C.','Auction house: you buy '+l.short+' for '+fmt(r.paid+fee)+' C.','Auktionshaus: Du kaufst '+l.short+' für '+fmt(r.paid+fee)+' C.'));
  }else L.push(TX('Sales de la casa de subastas sin comprar nada.','You leave the auction house without buying anything.','Du verlässt das Auktionshaus, ohne etwas zu kaufen.'));
  es3Close();ENC=null;save();topBar();
  modal(`<h3>${TX('Casa de subastas','Auction house','Auktionshaus')}</h3>${L.map(t=>`<p>${esc(t)}</p>`).join('')}<div class="btns last"><button class="btn pri" data-act="scend">${TX('Volver a la ciudad','Back to the city','Zurück in die Stadt')}</button></div>`,true);
}
