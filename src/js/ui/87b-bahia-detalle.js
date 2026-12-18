/* ====== BAHÍA DE MECHS · DETALLE: el mech en su GLB, mapa de ranuras y refit de componentes con repuestos y horas de técnico ======
   La modificación crea (o reutiliza) un diseño propio con el mismo chasis: así el resto del juego (batalla, ficha, 3D) lo ve como cualquier mech. */
const BY={m:null,D0:null,D:null,open:false};
const BAY3={ok:null,r:null,sc:null,cam:null,cv:null,raf:0,yaw:.7,pitch:.14,dist:8.2,mdl:null,mkey:'',spin:true,drag:null,fb:null,try:0,ctr:null};
const byEng=d=>(typeof engOf==='function'?engOf(d):'');
const byLim=()=>BY.m&&BY.m.sys===S.loc&&!BY.m.wreck&&!BY.m.loan&&!B&&repairQuote(BY.m).work===0;
function byWhy(){const m=BY.m;if(!m)return '';
  if(m.loan)return TX('Mech cedido por tu empleador: no se puede modificar.','Loaned mech: it cannot be modified.','Leihgabe: kann nicht umgebaut werden.');
  if(m.sys!==S.loc)return TX('Está guardado en otro sistema.','It is stored in another system.','Steht in einem anderen System.');
  if(m.wreck)return TX('Inutilizado: repáralo antes de modificarlo.','Wrecked: repair it first.','Zerstört: erst reparieren.');
  if(repairQuote(m).work>0)return TX('Repáralo antes: no se modifica un mech con daños ni sin munición.','Repair it first: a damaged or empty mech cannot be refitted.','Erst reparieren: beschädigte Mechs können nicht umgebaut werden.');
  if(!S.techs)return TX('Necesitas al menos un técnico.','You need at least one technician.','Du brauchst mindestens einen Techniker.');
  return '';}
const byCopy=D=>({...D,ar:{...D.ar},wp:D.wp.map(x=>[...x]),am:D.am.map(x=>[...x]),eq:(D.eq||[]).map(x=>[...x])});
function byBase(key){const d=MECHS[key],D=designFrom(key);D.n=d.n;D.v=d.v;D.skin=((typeof MODEL_MAP==='object'&&(MODEL_MAP.mechs||{})[key])||d.skin||'');D.en=byEng(d);D.base=d.c;return D;}
function byWlist(){const D=BY.D0,ok=new Set();
  Object.keys(MECHS).forEach(k=>{const x=MECHS[k];if(!x.custom&&mechAvail(k))(x.wp||[]).concat(x.am||[]).forEach(a=>ok.add(a[0]));});
  const w=wh();Object.keys(w.wep).forEach(k=>w.wep[k]>0&&ok.add(k));D.wp.concat(D.am).forEach(a=>ok.add(a[0]));
  return weaponList(D.clan).filter(k=>ok.has(k)).sort((a,b)=>WPN[a].n.localeCompare(WPN[b].n));}
/* ----- distribución de ranuras de un diseño (sin tocar el catálogo real) ----- */
function byLay(D){const d0=MECHS[BY.m.key];MECHS.__bay={...D,en:byEng(d0),custom:true,c:0};delete LC.__bay;const L=layout('__bay');delete LC.__bay;delete MECHS.__bay;return L;}
const SLABB={shoulder:'Hmb',upper:'Sup',lower:'Inf',hand:'Man',hip:'Cad',foot:'Pie'};
function byMap(D){
  const L=byLay(D),crit=D===BY.D&&!byChanged()?BY.m.st.crit:{},gone=BY.m.st.gone||{},cnt0={},cnt={},nw={w:new Set(),a:new Set(),q:new Set()};
  const key=(x,l)=>x[0]+'|'+x[1];
  BY.D0.wp.forEach(x=>{const k=key(x);cnt0['w'+k]=(cnt0['w'+k]||0)+1;});BY.D0.am.forEach(x=>{const k=key(x);cnt0['a'+k]=(cnt0['a'+k]||0)+x[2];});(BY.D0.eq||[]).forEach(x=>{const k=key(x);cnt0['q'+k]=(cnt0['q'+k]||0)+1;});
  D.wp.forEach((x,i)=>{const k='w'+key(x);cnt[k]=(cnt[k]||0)+1;if(cnt[k]>(cnt0[k]||0))nw.w.add(i);});
  D.am.forEach((x,i)=>{const k='a'+key(x);cnt[k]=(cnt[k]||0)+x[2];if(cnt[k]>(cnt0[k]||0))nw.a.add(i);});
  (D.eq||[]).forEach((x,i)=>{const k='q'+key(x);cnt[k]=(cnt[k]||0)+1;if(cnt[k]>(cnt0[k]||0))nw.q.add(i);});
  const col=l=>{const blocks=[];let s=0;const arr=L[l]||[];
    while(s<arr.length){const it=arr[s];let n=1;const same=(a,b)=>a.t===b.t&&(a.t==='w'||a.t==='a'||a.t==='q'?a.i===b.i:a.t==='act'?false:true);
      if(it.t!=='act'&&it.t!=='e')while(s+n<arr.length&&same(it,arr[s+n]))n++;
      let cls='',lab='',tip='';
      if(it.t==='w'){const k=D.wp[it.i][0];cls='w'+(nw.w.has(it.i)?' nw':'');lab=WPN[k].n;tip=lab+' · '+WPN[k].tn+' t';}
      else if(it.t==='a'){const k=D.am[it.i][0];cls='a'+(nw.a.has(it.i)?' nw':'');lab=TX('Mun. ','Ammo ','Mun. ')+WPN[k].n;tip=lab;}
      else if(it.t==='q'){cls='q'+(nw.q.has(it.i)?' nw':'');lab=EQ[it.k]?EQ[it.k].n:it.k;tip=lab;}
      else if(it.t==='act'){cls='x';lab=SLABB[it.k]||it.k;}
      else if(it.t==='e'){cls='e';lab='';}
      else{cls='c';lab={eng:TX('Motor','Engine','Motor'),gyro:TX('Giroscopio','Gyro','Gyro'),sens:TX('Sensores','Sensors','Sensoren'),cock:TX('Cabina','Cockpit','Cockpit'),life:TX('Soporte vital','Life supp.','Lebenserh.')}[it.t]||it.t;}
      let dm=false;for(let q=s;q<s+n;q++)if((crit[l]||[]).includes(q))dm=true;
      if(gone[l]&&D===BY.D&&!byChanged())dm=true;
      blocks.push(`<div class="sl ${cls}${dm?' dm':''}" style="flex:${n} 0 ${n*17}px" title="${esc(tip||lab)}"><span>${esc(lab)}</span></div>`);s+=n;}
    return `<div class="sc sc-${l}"><b>${LS[l]}</b><div class="sk">${blocks.join('')}</div></div>`;};
  return `<div class="smap">${['H','LA','LT','CT','RT','RA','LL','RL'].map(col).join('')}</div>`;
}
const byChanged=()=>JSON.stringify([BY.D.wp,BY.D.am,BY.D.eq||[]])!==JSON.stringify([BY.D0.wp,BY.D0.am,BY.D0.eq||[]]);
/* ----- diferencias, coste, repuestos y tiempo de técnico ----- */
function byDiff(){
  const A=BY.D0,B=BY.D,ms=(L,f)=>{const o={};L.forEach(x=>{const k=x[0]+'|'+x[1];o[k]=(o[k]||0)+f(x);});return o;};
  const df=(a,b)=>{const add={},rem={};for(const k in b)if(b[k]>(a[k]||0))add[k]=b[k]-(a[k]||0);for(const k in a)if(a[k]>(b[k]||0))rem[k]=a[k]-(b[k]||0);return {add,rem};};
  return {wp:df(ms(A.wp,()=>1),ms(B.wp,()=>1)),am:df(ms(A.am,x=>x[2]),ms(B.am,x=>x[2])),eq:df(ms(A.eq||[],()=>1),ms(B.eq||[],()=>1))};
}
function byPlan(){
  const D=BY.D,s1=dstats(D),rat=s1.rat,dft=dfTons(D),df=byDiff(),stk=whStock(),disc=techDisc();
  const eqT=k=>eqVal(k,'t',D.clan,D.t,rat,dft),eqC=k=>eqVal(k,'c',D.clan,D.t,rat,dft);
  let cost=0,saved=0,work=0;const buy=[],use=[],back={wep:{}},lines=[];
  const addK={},remK={};
  for(const [k,n] of Object.entries(df.wp.add)){const w=k.split('|')[0];addK[w]=(addK[w]||0)+n;work+=n*(14*WPN[w].tn+20);}
  for(const [k,n] of Object.entries(df.wp.rem)){const w=k.split('|')[0];remK[w]=(remK[w]||0)+n;work+=n*(8*WPN[w].tn+10);}
  for(const w of new Set([...Object.keys(addK),...Object.keys(remK)])){const net=(addK[w]||0)-(remK[w]||0);
    if(net>0){for(let i=0;i<net;i++){if((stk.wep[w]||0)>0){stk.wep[w]--;saved+=WPN[w].c;use.push(w);}else{cost+=WPN[w].c;buy.push(w);}}}
    else if(net<0)back.wep[w]=-net;}
  for(const [k,n] of Object.entries(df.am.add)){const w=k.split('|')[0];cost+=n*WPN[w].at;work+=6*n;}
  for(const [k,n] of Object.entries(df.am.rem)){work+=3*n;}
  for(const [k,n] of Object.entries(df.eq.add)){const e=k.split('|')[0];cost+=n*eqC(e);work+=n*(12*eqT(e)+15);}
  for(const [k,n] of Object.entries(df.eq.rem)){const e=k.split('|')[0];work+=n*(6*eqT(e)+8);}
  cost=Math.round(cost*disc);saved=Math.round(saved*disc);work=Math.round(work);
  const days=work?Math.max(1,Math.ceil(work/(Math.max(1,S.techs)*80))):0;
  return {cost,saved,work,days,buy,use,back,df,s1};
}
function byCheck(){
  const D=BY.D,s0=dstats(BY.D0),s1=dstats(D),errs=s1.errs.filter(e=>!/Sobrepeso|Faltan|nombre/.test(e)&&!s0.errs.includes(e));
  const off=Math.max(0,s0.tot-D.t),tot=s1.tot-off;if(tot>D.t+1e-9)errs.push(TX('Sobrepeso de ','Overweight by ','Übergewicht ')+ft(tot-D.t)+' t');
  if(s1.slfree<s1.fl&&s1.slfree<s0.slfree)errs.push(TX('Faltan ranuras para el chasis','Not enough critical slots','Zu wenige Slots'));
  return {errs,s0,s1,tot,free:Math.max(0,D.t-tot)};
}
/* ----- vista del modal ----- */
function byHTML(){
  const m=BY.m,d=MECHS[m.key],D=BY.D,ck=byCheck(),s1=ck.s1,pl=byPlan(),ch=byChanged(),why=byWhy(),hp=stHp(m.st,m.key),i=S.mechs.indexOf(m)+1;
  const pil=S.warriors.find(w=>w.id===m.pilot),wl=byWlist(),el=eqList(D.clan);
  const okApply=ch&&!why&&!ck.errs.length&&pl.cost<=S.cb&&!!(pl.work);
  const stat=(a,b)=>`<div class="bst"><small>${a}</small><b>${b}</b></div>`;
  const left=l=>FREE[l]-s1.used[l];
  const wRows=D.wp.map(([k,l],ix)=>`<div class="wr"><span></span><div>${esc(WPN[k].n)} <span class="sub">· ${LOCN[l]} · ${WPN[k].tn} t · ${WPN[k].sl} ${TX('ranuras','slots','Slots')} · ${TX('calor','heat','Hitze')} ${WPN[k].heat*(WPN[k].ultra?2:1)}</span></div><button class="btn sm dan" data-act="bywdel" data-i="${ix}" ${why?'disabled':''}>✕</button></div>`).join('');
  const aRows=D.am.map(([k,l,t],ix)=>`<div class="wr"><span></span><div>${TX('Munición','Ammo','Munition')} ${esc(WPN[k].n)} <span class="sub">· ${LOCN[l]} · ${t} t</span></div><button class="btn sm dan" data-act="byadel" data-i="${ix}" ${why?'disabled':''}>−1 t</button></div>`).join('');
  const eRows=(D.eq||[]).map(([k,l],ix)=>`<div class="wr"><span></span><div>${esc(EQ[k].n)} <span class="sub">· ${LOCN[l]}</span></div><button class="btn sm dan" data-act="byedel" data-i="${ix}" ${why?'disabled':''}>✕</button></div>`).join('');
  const locOpt=sel=>LOCS.map(l=>`<option value="${l}" ${l===sel?'selected':''}>${LOCN[l]} (${left(l)} ${TX('libres','free','frei')})</option>`).join('');
  const ammoW=wl.filter(k=>WPN[k].am);
  const parts=(pl.use.length?`<div class="sub ok">${TX('Del almacén','From stock','Aus dem Lager')}: ${pl.use.map(k=>esc(WPN[k].n)).join(', ')}</div>`:'')+(pl.buy.length?`<div class="sub">${TX('A comprar','To buy','Zu kaufen')}: ${pl.buy.map(k=>esc(WPN[k].n)).join(', ')}</div>`:'')
    +(Object.keys(pl.back.wep).length?`<div class="sub">${TX('Al almacén','To stock','Ins Lager')}: ${Object.entries(pl.back.wep).map(([k,n])=>(n>1?n+'× ':'')+esc(WPN[k].n)).join(', ')}</div>`:'');
  return `<div class="bayd"><div class="rowh"><div><h3>${TX('Bahía','Bay','Bucht')} ${String(i).padStart(2,'0')} · ${esc(d.n)} <small>${esc(d.v)}</small></h3><div class="sub">${d.t} t · ${TX('mov','move','Bew.')} ${d.w}/${Math.ceil(d.w*1.5)}${d.j?'/'+d.j:''} · ${esc(SYS[m.sys]?SYS[m.sys].n:'?')}${d.clan?' · Clan':''}${d.custom?' · '+TX('variante propia','custom variant','Eigenvariante'):''}</div></div><button class="btn sm" data-act="close">✕</button></div>
  <div class="bayrow"><div class="baystage" id="baystage"><div class="bay-tag">${esc(d.n)} ${esc(d.v)}</div><div class="bay-hint">${TX('Arrastra para girar · rueda para acercar','Drag to rotate · wheel to zoom','Ziehen zum Drehen · Rad zum Zoomen')}</div></div>
   <div class="bayside">${stat(TX('Estado','Status','Zustand'),Math.round(hp*100)+' %')}${stat(TX('Piloto','Pilot','Pilot'),pil?esc(pil.name.split(' ').slice(-1)[0]):'—')}${stat(TX('Peso','Weight','Gewicht'),ft(ck.tot)+' / '+d.t+' t')}${stat(TX('Calor / disip.','Heat / diss.','Hitze / Abf.'),s1.heat+' / '+s1.diss)}${stat(TX('Ranuras libres','Free slots','Freie Slots'),s1.slfree)}${stat(TX('Técnicos','Technicians','Techniker'),S.techs+' · '+(S.techs*80)+' h/'+TX('día','day','Tag'))}</div></div>
  <h4 class="bayh2">${TX('Ranuras','Critical slots','Slots')} <small>${TX('amarillo: armas · naranja: munición · cian: equipo · gris: motor, giroscopio y cabina · rojo: dañado','yellow: weapons · orange: ammo · cyan: equipment · grey: engine, gyro, cockpit · red: damaged','gelb: Waffen · orange: Munition · cyan: Ausrüstung · grau: Motor, Gyro, Cockpit · rot: beschädigt')}</small></h4>${byMap(D)}
  <h4 class="bayh2">${TX('Modificar componentes','Refit components','Komponenten umbauen')}</h4>
  ${why?`<div class="sub warn">${why}</div>`:`<div class="sub">${TX('Quita y monta armas, munición y equipo. Cada cambio gasta piezas del almacén (o compra las que falten) y horas de técnico; el mech queda inmovilizado esos días.','Remove and mount weapons, ammo and equipment. Each change uses stock parts (or buys what is missing) and technician hours; the mech is out of action meanwhile.','Waffen, Munition und Ausrüstung aus- und einbauen. Jede Änderung verbraucht Lagerteile (oder kauft Fehlendes) und Technikerstunden.')}</div>`}
  <div class="bwl">${wRows||''}${aRows}${eRows}</div>
  <div class="rowc"><select id="byw">${wl.map(k=>`<option value="${k}">${esc(WPN[k].n)} · ${WPN[k].tn} t · ${WPN[k].sl} ${TX('r.','sl.','Sl.')}</option>`).join('')}</select><select id="bywl">${locOpt('RT')}</select><button class="btn sm pri" data-act="bywadd" ${why?'disabled':''}>${TX('Montar arma','Mount weapon','Waffe montieren')}</button></div>
  <div class="rowc"><select id="bya">${ammoW.map(k=>`<option value="${k}">${esc(WPN[k].n)}</option>`).join('')}</select><select id="byal">${locOpt('LT')}</select><button class="btn sm" data-act="byaadd" ${why?'disabled':''}>+1 t ${TX('munición','ammo','Munition')}</button></div>
  <div class="rowc"><select id="bye">${el.map(k=>`<option value="${k}">${esc(EQ[k].n)}</option>`).join('')}</select><select id="byel">${locOpt('CT')}</select><button class="btn sm" data-act="byeadd" ${why?'disabled':''}>${TX('Montar equipo','Mount equipment','Ausrüstung montieren')}</button></div>
  <div class="bsum ${ck.errs.length?'bad':''}">
   <div class="rowh"><b>${TX('Resumen del cambio','Change summary','Änderungsübersicht')}</b><span>${ch?'':TX('sin cambios','no changes','keine Änderungen')}</span></div>
   <div class="sub">${TX('Peso','Weight','Gewicht')} ${ft(ck.tot)} t · ${TX('libre','free','frei')} ${ft(ck.free)} t · ${TX('calor','heat','Hitze')} ${s1.heat}/${s1.diss}${s1.heat>s1.diss?' <span class="warn">('+TX('sobrecalentará','will overheat','überhitzt')+')</span>':''}</div>
   ${ck.errs.length?`<div class="sub bad">${ck.errs.map(esc).join(' · ')}</div>`:''}
   ${ch?`<div class="sub">${TX('Coste','Cost','Kosten')}: <b>${fmt(pl.cost)} C</b>${pl.saved?` <span class="ok">(${TX('el almacén aporta','stock provides','Lager liefert')} ${fmt(pl.saved)} C)</span>`:''} · ${TX('trabajo','work','Arbeit')} ${pl.work} h · <b>${pl.days} ${TX('día(s)','day(s)','Tag(e)')}</b> ${TX('con','with','mit')} ${S.techs} ${TX('técnico(s)','tech(s)','Techniker')}</div>${parts}${pl.cost>S.cb?`<div class="sub bad">${TX('Fondos insuficientes.','Insufficient funds.','Nicht genug Geld.')}</div>`:''}`:''}
  </div>
  <div class="btns"><button class="btn pri" data-act="byapply" ${okApply?'':'disabled'}>${TX('Aplicar modificación','Apply refit','Umbau durchführen')}</button><button class="btn" data-act="byreset" ${ch?'':'disabled'}>${TX('Descartar cambios','Discard changes','Verwerfen')}</button><button class="btn" data-act="bysheet">${TX('Ficha de registro','Record sheet','Datenblatt')}</button><button class="btn" data-act="close">${TX('Cerrar','Close','Schließen')}</button></div></div>`;
}
function byRender(){
  const r=$('#mroot'),mo=r.querySelector('.modal'),a=mo?mo.scrollTop:0,b=mo&&mo.firstElementChild?mo.firstElementChild.scrollTop:0;
  modal(byHTML());const mo2=r.querySelector('.modal');if(mo2){mo2.scrollTop=a;if(mo2.firstElementChild)mo2.firstElementChild.scrollTop=b;}
  bay3Mount();
}
function bayOpen(m){
  if(!m)return;BY.m=m;BY.D0=byBase(m.key);BY.D=byCopy(BY.D0);byRender();
}
/* ----- 3D ----- */
function bay3Init(){
  if(BAY3.ok===false||typeof THREE==='undefined')return false;if(BAY3.r)return true;
  try{
    const r=new THREE.WebGLRenderer({antialias:true});if(!r.getContext())throw 0;r.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;if(THREE.SRGBColorSpace)r.outputColorSpace=THREE.SRGBColorSpace;r.domElement.className='baycv';r.domElement.setAttribute('aria-label','Mech en la bahía');
    const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(34,1.6,.1,80);sc.background=new THREE.Color('#04090e');sc.fog=new THREE.Fog('#04090e',16,34);
    const M=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.7,metalness:.5},o||{})),bx=(w,h,d,mt,x,y,z)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mt);q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;return q;};
    sc.add(new THREE.HemisphereLight(0x8fb4d0,0x1a232c,.25));
    const key=new THREE.SpotLight(0xfff0d8,14,30,.5,.5,1.6);key.position.set(3.5,12,5);key.target.position.set(0,2,0);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0004;sc.add(key,key.target);
    const rim=new THREE.PointLight(0x3cd8ff,4,16,1.8);rim.position.set(-6,4.5,-4);sc.add(rim);const warm=new THREE.PointLight(0x4dff9a,3,14,1.8);warm.position.set(6,3.5,-3);sc.add(warm);
    const fl=new THREE.Mesh(new THREE.CircleGeometry(20,48),M('#18232d',{roughness:.85,metalness:.3}));fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;sc.add(fl);
    const pad=new THREE.Mesh(new THREE.CylinderGeometry(3.4,3.5,.16,48),M('#0f1820',{metalness:.7}));pad.position.y=.08;pad.receiveShadow=true;sc.add(pad);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(3.25,.05,8,72),new THREE.MeshBasicMaterial({color:0x4dff9a}));ring.rotation.x=Math.PI/2;ring.position.y=.17;sc.add(ring);
    const ring2=new THREE.Mesh(new THREE.TorusGeometry(2.4,.025,8,72),new THREE.MeshBasicMaterial({color:0x3cd8ff}));ring2.rotation.x=Math.PI/2;ring2.position.y=.17;sc.add(ring2);
    if(typeof br3Hazard==='function'){const hz=new THREE.Mesh(new THREE.RingGeometry(3.55,4.1,64),new THREE.MeshBasicMaterial({map:br3Hazard(),side:THREE.DoubleSide}));hz.rotation.x=-Math.PI/2;hz.position.y=.02;sc.add(hz);}
    /* pórticos de mantenimiento */
    for(const sx of [-1,1]){const g=new THREE.Group();g.position.set(sx*5.6,0,-1.5);g.add(bx(.35,8,.35,M('#243342'),0,4,0),bx(.2,.2,3.2,M('#243342'),0,6.8,1.5),bx(1.1,.22,1.6,M('#1a2733'),0,3.3,1),bx(.08,.08,2.8,new THREE.MeshBasicMaterial({color:sx<0?0x3cd8ff:0x4dff9a}),0,7,1.4));sc.add(g);}
    sc.add(bx(18,9,.4,M('#16222d'),0,4.5,-8));for(let i=-3;i<=3;i++)sc.add(bx(.12,8,.1,new THREE.MeshBasicMaterial({color:0x1e3d52}),i*2.4,4.5,-7.75));
    sc.add(bx(18,.12,.12,new THREE.MeshBasicMaterial({color:0x3cd8ff}),0,1.2,-7.7),bx(18,.12,.12,new THREE.MeshBasicMaterial({color:0x4dff9a}),0,8,-7.7));
    GFX3.tone(r,.55);GFX3.env(r,sc,'bay');GFX3.mats(sc,r,.6);BAY3.ctr=new THREE.Vector3(0,1.7,0);BAY3.r=r;BAY3.sc=sc;BAY3.cam=cam;BAY3.cv=r.domElement;BAY3.ring2=ring2;bay3Bind(BAY3.cv);BAY3.ok=true;return true;
  }catch(e){BAY3.ok=false;BAY3.r=null;return false;}
}
function bay3Bind(cv){
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture&&cv.setPointerCapture(e.pointerId);BAY3.drag=[e.clientX,e.clientY];BAY3.spin=false;});
  cv.addEventListener('pointermove',e=>{if(!BAY3.drag)return;BAY3.yaw-=(e.clientX-BAY3.drag[0])*.008;BAY3.pitch=Math.max(-.05,Math.min(.8,BAY3.pitch+(e.clientY-BAY3.drag[1])*.005));BAY3.drag=[e.clientX,e.clientY];});
  const up=()=>{BAY3.drag=null;clearTimeout(BAY3.tm);BAY3.tm=setTimeout(()=>{BAY3.spin=true;},4000);};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',e=>{e.preventDefault();BAY3.dist=Math.max(4.5,Math.min(14,BAY3.dist+e.deltaY*.01));},{passive:false});
}
/* mech de cajas, por si el modelo GLB no existe o está desactivado */
function bay3Fallback(){
  const g=new THREE.Group(),M=new THREE.MeshStandardMaterial({color:0x8a7a52,roughness:.6,metalness:.5});
  const b=(w,h,d,x,y,z)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),M);q.position.set(x,y,z);q.castShadow=true;g.add(q);};
  b(.9,1.1,.7,0,2.3,0);b(.5,.4,.5,0,3.1,.1);b(.35,1.5,.35,-.8,2,0);b(.35,1.5,.35,.8,2,0);b(.4,1.7,.45,-.35,.85,0);b(.4,1.7,.45,.35,.85,0);return g;
}
const bayMK=()=>BY.m?BY.m.key+'|'+(typeof mdLivKey==='function'?mdLivKey({d:MECHS[BY.m.key],side:'p'}):''):'';
function bay3Model(){
  if(!BAY3.sc||!BY.m)return;const key=BY.m.key,mk=bayMK();if(BAY3.mdl&&BAY3.mkey===mk)return;
  const d=MECHS[key];let g=null;
  try{if(typeof mdInst==='function')g=mdInst({d,side:'p'},{h:3.6,s:1});}catch(e){g=null;}
  const pending=!g&&typeof mdOff==='function'&&!mdOff()&&typeof mdKey==='function'&&mdKey({d})&&!(typeof MD3!=='undefined'&&MD3.fails.has(mdKey({d}).f+'|'+mdKey({d}).c));
  if(!g&&pending){if(!BAY3.fb){BAY3.fb=bay3Fallback();BAY3.sc.add(BAY3.fb);}return;}  /* se reintenta cuando termina de cargar */
  if(BAY3.mdl)BAY3.sc.remove(BAY3.mdl);if(BAY3.fb){BAY3.sc.remove(BAY3.fb);BAY3.fb=null;}
  if(!g)g=bay3Fallback();
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});GFX3.mats(g,BAY3.r,.35);
  const bb=new THREE.Box3().setFromObject(g),sz=bb.getSize(new THREE.Vector3());
  g.position.y+=.17-bb.min.y;g.position.x-=(bb.min.x+bb.max.x)/2;g.position.z-=(bb.min.z+bb.max.z)/2;
  const grp=new THREE.Group();grp.add(g);BAY3.sc.add(grp);BAY3.mdl=grp;BAY3.mkey=mk;BAY3.ctr.set(0,Math.max(1.5,sz.y*.5+.17),0);BAY3.hgt=sz.y;BAY3.dist=Math.max(7,sz.y*2.5);
}
function bay3Mount(){
  const st=document.getElementById('baystage');if(!st)return;
  if(typeof mdOff==='function'&&mdOff()&&0)return;
  if(!bay3Init()){st.classList.add('nogl');return;}
  if(BAY3.cv.parentNode!==st)st.insertBefore(BAY3.cv,st.firstChild);
  bay3Model();BAY3.r.setSize(st.clientWidth||600,st.clientHeight||360,false);BAY3.cam.aspect=(st.clientWidth||600)/(st.clientHeight||360);BAY3.cam.updateProjectionMatrix();
  if(!BAY3.raf)BAY3.raf=requestAnimationFrame(bay3Loop);
}
function bay3Loop(){
  if(!BAY3.r||!BAY3.cv.isConnected){BAY3.raf=0;return;}
  BAY3.raf=requestAnimationFrame(bay3Loop);const cv=BAY3.cv,t=performance.now()/1000;
  if(cv.clientWidth&&(cv.width!==Math.round(cv.clientWidth*BAY3.r.getPixelRatio())||cv.height!==Math.round(cv.clientHeight*BAY3.r.getPixelRatio()))){BAY3.r.setSize(cv.clientWidth,cv.clientHeight,false);BAY3.cam.aspect=cv.clientWidth/cv.clientHeight;BAY3.cam.updateProjectionMatrix();}
  if(!BAY3.mdl||BAY3.fb||(BY.m&&BAY3.mkey!==bayMK())){if(BY.m&&(++BAY3.try%20===0))bay3Model();}
  if(BAY3.spin)BAY3.yaw+=.004;if(BAY3.ring2)BAY3.ring2.rotation.z=t*.4;
  const c=BAY3.ctr,d=BAY3.dist;BAY3.cam.position.set(c.x+Math.sin(BAY3.yaw)*Math.cos(BAY3.pitch)*d,c.y+Math.sin(BAY3.pitch)*d,c.z+Math.cos(BAY3.yaw)*Math.cos(BAY3.pitch)*d);BAY3.cam.lookAt(c);
  BAY3.r.render(BAY3.sc,BAY3.cam);
}
/* ----- acciones ----- */
function byApply(){
  const m=BY.m,D=BY.D,why=byWhy(),ck=byCheck(),pl=byPlan();
  if(why||ck.errs.length||!byChanged()||pl.cost>S.cb||!pl.work)return;
  const d0=MECHS[m.key],st=dstats(D);
  /* diseño propio: se reutiliza uno idéntico o se crea una variante nueva del mismo chasis */
  S.customs=S.customs||[];
  const sig=o=>JSON.stringify([o.n,o.t,o.w,o.j,o.hs,!!o.dh,o.ar,o.wp,o.am,o.eq||[],o.en||'']);
  const probe={n:D.n,t:D.t,w:D.w,j:D.j,hs:D.hs,dh:D.dh||D.clan,ar:D.ar,wp:D.wp,am:D.am,eq:D.eq||[],en:byEng(d0)};
  let rec=S.customs.find(c=>c.n===D.n&&sig(c)===sig(probe)&&c.t===D.t);
  if(!rec){
    const root=String(d0.v).replace(/-R\d*$/,''),nth=S.customs.filter(c=>c.n===D.n&&String(c.v).indexOf(root+'-R')===0).length+1;
    rec={id:newId()};S.customs.push(rec);
    const base=d0.custom&&d0.c?d0.c:BY.D0.base,delta=st.cost-dstats(BY.D0).cost;
    Object.assign(rec,{skin:D.skin||'',n:D.n,v:root+'-R'+nth,clan:!!D.clan,t:D.t,w:D.w,j:D.j,hs:D.hs,dh:D.dh||D.clan,ff:D.ff,xl:!!D.xl,es:!!D.es,en:byEng(d0),ar:{...D.ar},wp:D.wp.map(x=>[...x]),am:D.am.map(x=>[...x]),eq:(D.eq||[]).map(x=>[...x]),c:Math.max(100000,Math.round((base+delta)/1000)*1000),af:st.arP,y:d0.y});
  }
  regCustoms();
  const stk=whStock(),w=wh();pl.use.forEach(k=>{stk.wep[k]=(stk.wep[k]||0)-1;});w.wep=stk.wep;
  const sold=whAdd({arm:0,isp:0,loc:0,ieq:0,wep:{...pl.back.wep},cmp:{}});
  S.cb-=pl.cost;const old=MECHS[m.key],oldName=old.n+' '+old.v,key='C'+rec.id;
  m.key=key;m.st=freshState(key);m.nm=0;
  addDays(pl.days);
  jlog(`${TX('Refit','Refit','Umbau')}: ${oldName} → ${rec.n} ${rec.v} (${fmt(pl.cost)} C, ${pl.work} h, ${pl.days} ${TX('día(s)','day(s)','Tag(e)')}${sold?' · '+TX('excedente vendido','surplus sold','Überschuss verkauft')+' '+fmt(sold)+' C':''}).`);
  save();BY.m=S.mechs.find(x=>x.id===m.id);BY.D0=byBase(BY.m.key);BY.D=byCopy(BY.D0);hubView();byRender();
}
Object.assign(ACT,{
  mech(d){bayOpen(S.mechs.find(m=>m.id==d.id));},
  bywadd(){const D=BY.D,k=$('#byw').value,l=$('#bywl').value,st=dstats(D);if(st.used[l]+WPN[k].sl>FREE[l])return toast(TX('No caben '+WPN[k].sl+' ranuras en '+LOCN[l]+'.','Not enough slots in '+LOCN[l]+'.','Nicht genug Slots in '+LOCN[l]+'.'));D.wp.push([k,l]);byRender();},
  bywdel(d){BY.D.wp.splice(+d.i,1);byRender();},
  byaadd(){const D=BY.D,k=$('#bya').value,l=$('#byal').value,st=dstats(D);if(st.used[l]+1>FREE[l])return toast(TX('No quedan ranuras libres en '+LOCN[l]+'.','No free slots in '+LOCN[l]+'.','Keine freien Slots in '+LOCN[l]+'.'));const b=D.am.find(x=>x[0]===k&&x[1]===l);if(b)b[2]++;else D.am.push([k,l,1]);byRender();},
  byadel(d){const b=BY.D.am[+d.i];b[2]--;if(b[2]<=0)BY.D.am.splice(+d.i,1);byRender();},
  byeadd(){const D=BY.D,k=$('#bye').value,l=$('#byel').value,st=dstats(D),n=eqVal(k,'sl',D.clan,D.t,st.rat,dfTons(D));
    if(st.used[l]+n>FREE[l])return toast(TX('No caben '+n+' ranuras en '+LOCN[l]+'.','Not enough slots in '+LOCN[l]+'.','Nicht genug Slots in '+LOCN[l]+'.'));
    if(EQ[k].loc==='legs'&&!['LL','RL'].includes(l))return toast(EQ[k].n+': '+TX('solo en las piernas.','legs only.','nur in den Beinen.'));
    if(!D.clan&&EQ[k].loc&&EQ[k].loc.is==='torso'&&!['CT','LT','RT'].includes(l))return toast(EQ[k].n+': '+TX('solo en los torsos.','torsos only.','nur in den Torsi.'));
    D.eq=D.eq||[];if(EQ[k].nocrit&&D.eq.some(x=>x[0]===k&&x[1]===l))return toast(TX('Ya hay uno en esa ubicación.','Already mounted there.','Bereits dort montiert.'));D.eq.push([k,l]);byRender();},
  byedel(d){BY.D.eq.splice(+d.i,1);byRender();},
  byreset(){BY.D=byCopy(BY.D0);byRender();},
  byapply(){byApply();},
  bysheet(){mechDetail(BY.m);}
});
if(typeof MD3==='object'){const _r=MD3.redraw;MD3.redraw=function(){_r.apply(this,arguments);try{if(BAY3.r&&BAY3.cv.isConnected)bay3Model();}catch(e){}};}
