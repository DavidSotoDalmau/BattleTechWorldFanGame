/* ====== AEROTECH: cazas aeroespaciales ====== */
/* Valores de juego simplificados a partir de los cazas de los TRO 3025/3050 (masa, empuje seguro/máximo, integridad estructural, blindaje por arco y armamento). Precios: estimaciones propias. */
const AFT={
 CSR:{n:'Corsair',v:'CSR-V12',t:50,ts:6,tm:9,si:6,ar:{N:24,L:18,R:18,A:12},hs:10,fuel:70,bb:2,wp:[['ML','N'],['ML','N'],['SRM4','N'],['ML','L'],['ML','R'],['MG','A']],c:3600000,y:0},
 LTN:{n:'Lightning',v:'LTN-G15',t:50,ts:6,tm:9,si:7,ar:{N:28,L:22,R:22,A:14},hs:12,fuel:80,bb:2,wp:[['LL','N'],['ML','N'],['ML','L'],['ML','R'],['SL','A']],c:4200000,y:0},
 SL21:{n:'Shilone',v:'SL-21',t:65,ts:4,tm:6,si:7,ar:{N:32,L:26,R:26,A:20},hs:12,fuel:90,bb:5,wp:[['LL','N'],['SRM6','N'],['ML','L'],['ML','R'],['MG','A']],c:5400000,y:0},
 SL15:{n:'Slayer',v:'SL-15',t:80,ts:5,tm:8,si:8,ar:{N:36,L:30,R:30,A:20},hs:14,fuel:90,bb:4,wp:[['PPC','N'],['LL','N'],['ML','L'],['ML','L'],['ML','R'],['ML','R'],['ML','A']],c:6800000,y:0},
 TRB:{n:'Thunderbird',v:'TRB-D36',t:100,ts:4,tm:6,si:9,ar:{N:42,L:36,R:36,A:24},hs:16,fuel:100,bb:6,wp:[['PPC','N'],['PPC','N'],['LL','L'],['LL','R'],['ML','A']],c:8000000,y:0},
 STU:{n:'Stuka',v:'STU-K5',t:100,ts:4,tm:6,si:9,ar:{N:44,L:38,R:38,A:26},hs:18,fuel:100,bb:8,wp:[['AC10','N'],['LL','N'],['LL','L'],['LL','R'],['ML','A']],c:8500000,y:0},
 CHP:{n:'Chippewa',v:'CHP-W5',t:90,ts:5,tm:8,si:9,ar:{N:40,L:34,R:34,A:22},hs:16,fuel:100,bb:4,wp:[['LL','N'],['LL','N'],['ML','L'],['ML','R'],['ML','A']],c:9500000,y:3050}
};
const AK={
 cap:{n:'Patrulla de superioridad aérea',b:60000},
 esc:{n:'Escolta de convoy',b:54000},
 int:{n:'Interdicción de DropShip',b:95000},
 gnd:{n:'Ataque a tierra',b:72000}
};
const AARC={N:'proa',L:'ala de babor',R:'ala de estribor',A:'popa',X:'todo el contorno'};
const aeroCap=()=>fleetFtr();
const aeroYear=()=>Math.floor(dkey()/100);
const aeroPilotNew=()=>({id:newId(),name:uniqueName(),g:4+rnd(2),p:4+rnd(2),w:0,k:0,m:0});
const aeroFlyable=a=>!!a.pil&&a.pil.w<2&&aeroCond(a)>.25;
function aeroCond(a){
  const d=AFT[a.key];if(!a.st)return 1;let c=0,m=0;
  for(const k of ['N','L','R','A']){c+=a.st.ar[k];m+=d.ar[k];}c+=a.st.si*4;m+=d.si*4;
  const crit=(a.st.eng||0)+(a.st.fc||0)+(a.st.av||0)+(a.st.wk||[]).filter(x=>!x).length;
  return clamp(c/m-crit*.04,0,1);
}
function aeroRepairCost(a){return Math.round(AFT[a.key].c*(1-aeroCond(a))*.35/1000)*1000;}
function aeroMonthly(){return (S.aero||[]).reduce((s,a)=>s+AFT[a.key].t*60+(a.pil?2500:0),0)+(S.apool||[]).length*2000;}
/* AT2: cuatro bandas de alcance (corto 6, medio 12, largo 20, extremo 25) con +0/+2/+4/+8; la banda máxima del arma se deduce de su alcance terrestre */
const AT_BANDS=[6,12,20,25],AT_BMOD=[0,2,4,8];
const atBandMax=k=>{const r=WPN[k].r[2];return r<=3?0:r<=10?1:r<=21?2:3;};
function aeroWD(k,scale){
  const w=WPN[k];
  const o={k,dmg:w.cl?(w.st?w.cl*w.dmg:Math.round(w.cl*w.dmg*.65)):w.dmg,heat:w.heat,r:w.r.map(x=>x*scale)};
  if(scale==='F'){const br=atBandMax(k),mx=AT_BANDS[br];o.br=br;o.r=[Math.min(6,mx),Math.min(12,mx),mx];o.grp=['lrm','srm','ssrm','mrm','atm'].includes(w.fam)?5:0;}
  return o;
}
function aeroSum(d){
  const cnt={};d.wp.forEach(([k])=>{cnt[k]=(cnt[k]||0)+1;});
  const ar=Object.values(d.ar).reduce((a,b)=>a+b,0);
  return `${d.t} t · empuje ${d.ts}/${d.tm} · estructura ${d.si} · blindaje ${ar} · ${d.bb} bombas · ${Object.entries(cnt).map(([k,n])=>(n>1?n+'× ':'')+WPN[k].n).join(', ')}`;
}
/* ---- hangar (pestaña Mercado) ---- */
function aeroOwn(){
  S.aero=S.aero||[];S.apool=S.apool||[];const cap=aeroCap(),n=S.aero.length;
  const own=S.aero.map(a=>{const d=AFT[a.key],cond=aeroCond(a),rc=aeroRepairCost(a),p=a.pil;
    return `<div class="card"><div class="rowh"><div class="who">${p?GFX.avatar(p.name,{sz:46,w:p.w||0,alt:p.name}):GFX.empty(46)}<div><b>${d.n}</b> <span class="sub">${d.v}</span><div class="sub">Estado ${Math.round(cond*100)} % · ${a.m||0} misión(es)</div>
    <div class="sub">${p?`Piloto: ${esc(p.name)} · artillería ${p.g} · pilotaje ${p.p}${p.w?`<span> · ${p.w} herida(s)</span>`:''}${p.k?`<span> · ${p.k} derribo(s)</span>`:''}`:'<span class="warn">Sin piloto</span>'}</div></div></div></div>
    <div class="btns">${pcW()&&!(p&&p.pc)?`<button class="btn sm" data-act="aerpc" data-id="${a.id}">Pilotar tú</button>`:''}${p&&p.pc?`<button class="btn sm" data-act="aerpcx" data-id="${a.id}">Bajar del caza</button>`:''}${p?'':`<button class="btn sm pri" data-act="aerh" data-id="${a.id}" ${S.apool.length||S.cb>=30000?'':'disabled'}>${S.apool.length?'Asignar piloto de la reserva':'Contratar piloto 30.000 C'}</button>`}
    <button class="btn sm" data-act="aerr" data-id="${a.id}" ${rc>0&&S.cb>=rc?'':'disabled'}>Reparar ${rc?fmt(rc)+' C':'(intacto)'}</button><button class="btn sm dan" data-act="aers" data-id="${a.id}">Vender ${fmt(AFT[a.key].c*.5*Math.max(.4,cond))} C</button></div></div>`;}).join('')||'<div class="sub">Aún no tienes cazas.</div>';
  return `<p class="sub">Bahías de cazas de toda la flota (${fleetKeys().length} DropShip${fleetKeys().length>1?'s':''}${jumpKeys().length?' + '+jumpKeys().length+' JumpShip'+(jumpKeys().length>1?'s':''):''}): <b>${n}/${cap}</b>. Mantenimiento: ${fmt(aeroMonthly())} C/mes. Pilotos de reserva: ${S.apool.length}.</p>${own}`;
}
function aeroMarket(){
  S.aero=S.aero||[];S.apool=S.apool||[];const cap=aeroCap(),n=S.aero.length,yr=aeroYear();
  const shop=Object.entries(AFT).filter(([k,d])=>d.y<=yr).map(([k,d])=>`<div class="card"><div class="rowh"><div><h3>${d.n} <small>${d.v}</small></h3><div class="sub">${aeroSum(d)}</div></div><button class="btn sm pri" data-act="aerb" data-k="${k}" ${S.cb>=d.c&&n<cap?'':'disabled'}>Comprar ${fmt(d.c)} C</button></div></div>`).join('');
  return `<h2 style="margin-top:22px">Hangar aeroespacial · AeroTech</h2><p class="sub">Cazas para misiones aéreas y aeroespaciales (en Contratos). Bahías de cazas de toda la flota (${fleetKeys().length} DropShip${fleetKeys().length>1?'s':''}${jumpKeys().length?' + '+jumpKeys().length+' JumpShip'+(jumpKeys().length>1?'s':''):''}): <b>${n}/${cap}</b>. Lo que compres lo gestionas en <b>Mi unidad</b>.</p>
  <h3>Cazas a la venta</h3>${shop}`;
}
/* ---- misiones aéreas ---- */
function aeroJobGen(){
  const inh=inhab(S.loc),n=inh?3+rnd(2):2,L=[],ks=Object.keys(AK).filter(k=>k!=='gnd'||inh);
  for(let i=0;i<n;i++){const k=pick(ks),r=Math.random(),df=r<.3?0:r<.65?1:r<.9?2:3;
    L.push({id:newId(),k,df,rew:Math.round(AK[k].b*JM[df]*(.85+Math.random()*.3)/500)*500,days:1,cl:pick(CLIENTS)});}
  S.ajobs={sys:S.loc,day:S.day,list:L};
}
function aeroJobsEnsure(){if(!S.ajobs||S.ajobs.sys!==S.loc||S.day-S.ajobs.day>=7){aeroJobGen();save();}return S.ajobs.list;}
function aeroDesc(j){
  const sy=esc(SYS[S.loc].n);
  switch(j.k){
    case 'cap':return `${esc(j.cl)} paga por despejar de cazas hostiles el espacio sobre ${sy}. Habrá cazas piratas o de un rival.`;
    case 'esc':return `Un convoy de ${esc(j.cl)} debe llegar al punto de salto en ${sy}. Protege la nave de carga de los asaltantes.`;
    case 'int':return `Un DropShip hostil opera cerca de ${sy}. Destrúyelo: tiene baterías de defensa y cazas de escolta.`;
    default:return `Fuerzas hostiles ocupan una zona de ${sy}. Destruye al menos el 60 % de sus vehículos; hay defensa antiaérea. Usa las bombas.`;
  }
}
function aeroCard(){
  S.aero=S.aero||[];const L=aeroJobsEnsure(),ready=S.aero.filter(aeroFlyable).length,best=L.reduce((a,j)=>Math.max(a,j.rew),0);
  return `<div class="card"><div class="rowh"><div><h3>Misiones aéreas · AeroTech</h3><div class="sub">${L.length} oferta(s) en ${esc(SYS[S.loc].n)} · hasta ${fmt(best)} C · ${ready} caza(s) listo(s). Combate aeroespacial por turnos.</div></div></div>
  <div class="btns"><button class="btn pri" data-act="aerov">Ver misiones</button><button class="btn" data-act="aerhg">Hangar</button></div></div>`;
}
function aeroJobsModal(){
  S.aero=S.aero||[];const L=aeroJobsEnsure(),ready=S.aero.filter(aeroFlyable).length;
  modal(`<h2>Misiones aéreas en ${esc(SYS[S.loc].n)}</h2><p class="sub">Cada misión lleva 1 día. Cobras al cumplirla. Los cazas dañados se reparan en el hangar y las bombas gastadas cuestan 4.000 C cada una.</p>
  ${L.map(j=>`<div class="card"><div class="rowh"><div><h3>${AK[j.k].n}</h3><div class="sub">Cliente: ${esc(j.cl)}</div></div><div style="text-align:right"><span class="chip">${JDIFF[j.df]}</span><div><b>${fmt(j.rew)} C</b></div></div></div><p class="sub" style="margin:6px 0">${aeroDesc(j)}</p><div class="btns" style="margin-top:4px"><button class="btn pri sm" data-act="aeracc" data-id="${j.id}" ${ready?'':'disabled'}>Aceptar</button></div></div>`).join('')||'<p class="sub">No hay ofertas ahora mismo.</p>'}
  ${ready?'':'<div class="sub bad">Necesitas al menos un caza con piloto y en condiciones de volar (compra uno en el Mercado).</div>'}
  <div class="btns last"><button class="btn" data-act="aernew">Buscar más (1 día)</button><button class="btn pri" data-act="close">Cerrar</button></div>`);
}
let AQ=null;
function aeroSquadModal(){
  const j=S.ajobs.list.find(x=>x.id===AQ.jid);if(!j){closeModal();return;}
  modal(`<h2>${AK[j.k].n}</h2><p class="sub">${aeroDesc(j)}</p><div class="sub">Dificultad: <b>${JDIFF[j.df]}</b> · envía de 1 a 4 cazas.</div>
  <h3>Escuadrilla</h3>
  ${S.aero.map(a=>{const d=AFT[a.key],on=AQ.ids.includes(a.id),ok=aeroFlyable(a);return `<div class="card rowh"><div><b>${d.n}</b> <span class="sub">${d.v}</span><div class="sub">${a.pil?esc(a.pil.name)+' · artillería '+a.pil.g+' · pilotaje '+a.pil.p:'sin piloto'} · estado ${Math.round(aeroCond(a)*100)} %</div></div><button class="btn sm ${on?'pri':''}" data-act="aerq" data-id="${a.id}" ${ok?'':'disabled'}>${ok?on?'En la escuadrilla':'Enviar':'No disponible'}</button></div>`;}).join('')}
  <div class="btns last"><button class="btn" data-act="aerov">Volver</button><button class="btn pri" data-act="aergo" ${AQ.ids.length?'':'disabled'}>Despegar</button></div>`);
}
/* ---- motor táctico ---- */
let AT=null;
const atEnt=id=>AT.ents.find(x=>x.id===id);
const atAlive=x=>x.si>0&&!x.fled;
const atHeatMod=h=>h>=24?4:h>=17?3:h>=13?2:h>=8?1:0;
const atOwn=()=>AT.ents.filter(x=>x.side==='p'&&x.kind==='ftr');
const atFoes=()=>AT.ents.filter(x=>x.side==='e');
function atBase(o){return Object.assign({id:++AT.uid,side:'e',kind:'ftr',name:'',short:'',q:0,r:0,f:0,vq:0,vr:0,heat:0,sd:false,lc:false,fled:false,eng:0,fc:0,av:0,w:0,kills:0,bombs:0,fuel:999,fuelMax:999,hs:99,wp:[],plan:null,path:[],tpS:0,tpM:0,tp:0,gun:5,pln:5,vmax:0},o);}
function atFighter(side,key,pil,x,y,f,st,gunMod){
  const d=AFT[key],h=fromOff(x,y);
  const e=atBase({side,kind:'ftr',key,short:d.n,name:d.n+(side==='p'?' · '+pil.name:''),q:h.q,r:h.r,f,gun:pil.g,pln:pil.p,w:pil.w||0,
    ar:{...d.ar},arMax:{...d.ar},si:d.si,siMax:d.si,tpS:d.ts,tpM:d.tm,hs:d.hs,fuel:d.fuel,fuelMax:d.fuel,bombs:d.bb,
    wp:d.wp.map(([k,arc])=>{const w=aeroWD(k,'F');return {...w,arc,ok:true,ammo:WPN[k].am?WPN[k].am:null};})});
  if(st){e.ar={...st.ar};e.si=st.si;e.eng=st.eng||0;e.fc=st.fc||0;e.av=st.av||0;e.sens=st.sn||0;e.hs=Math.max(1,e.hs-(st.hl||0));e.hsl=st.hl||0;e.tpS=Math.max(0,e.tpS-2*e.eng);e.tpM=Math.floor(e.tpS*1.5);(st.wk||[]).forEach((ok,i)=>{if(e.wp[i]){e.wp[i].ok=ok;if(st.am&&st.am[i]!=null)e.wp[i].ammo=st.am[i];}});}
  e.vmax=Math.min(2*e.tpM,10);
  const sp=side==='p'?2:2;e.vq=DIRS[f][0]*sp;e.vr=DIRS[f][1]*sp;
  return e;
}
function atStatic(side,kind,name,short,x,y,ar,si,wps,skill,scale){
  const h=fromOff(x,y),a=Object.assign({},ar);
  return atBase({side,kind,name,short,q:h.q,r:h.r,f:0,ar:a,arMax:{...a},si,siMax:si,gun:skill,wp:wps.map(([k])=>({...aeroWD(k,scale),arc:'X',ok:true,ammo:null}))});
}
function atStart(jid,ids){
  const j=S.ajobs.list.find(x=>x.id===jid);if(!j)return;
  const mine=ids.map(i=>S.aero.find(a=>a.id===i)).filter(Boolean);if(!mine.length)return;
  const yr=aeroYear(),df=j.df,nP=mine.length;
  AT={uid:0,ents:[],turn:0,phase:'move',decl:[],ev:[],over:null,job:j,mis:{k:j.k},maxT:j.k==='esc'?13:j.k==='gnd'?10:12,ui:{sel:null,tgt:null,asg:new Set()},v:{x:0,y:0,s:1},atm:j.k==='gnd',gndN:0};
  const ys=nP===1?[9]:nP===2?[6,12]:nP===3?[5,9,13]:[4,7,11,14];
  mine.forEach((a,i)=>{const e=atFighter('p',a.key,a.pil,3,ys[i],2,a.st);e.src=a.id;e.vq=2;e.vr=-1;e.f=1;e.bombs=(j.k==='gnd'||j.k==='int')?AFT[a.key].bb:0;e.b0=e.bombs;AT.ents.push(e);});
  const pool=['LTN','CSR','SL21'];if(df>=1)pool.push('SL15');if(df>=3)pool.push('TRB','STU');if(df>=3&&yr>=3050)pool.push('CHP');
  const skill=()=>df>=3?4:df===2?4+rnd(2):df===1?5:5+rnd(2);
  const mkEn=(n,x0,ys0)=>{for(let i=0;i<n;i++){const k=pick(pool),g=skill(),e=atFighter('e',k,{g,p:g,w:0,name:'Piloto'},x0+rnd(3),ys0(i),4,null);e.name='Hostil · '+AFT[k].n;e.bombs=0;e.vq=-2;e.vr=1;e.hs=AFT[k].hs;AT.ents.push(e);}};
  const nE=clamp(Math.round(nP*(.5+.15*df))+rnd(2),1,5);
  if(j.k==='cap'){mkEn(nE,21,i=>3+Math.floor(i*12/Math.max(1,nE-1))+(nE===1?5:0));}
  else if(j.k==='esc'){
    const c=atStatic('p','cnv','Nave de carga','Convoy',0,9,{N:50,L:40,R:40,A:30},16,[],5,1);c.vq=2;c.vr=-1;c.f=1;c.hs=99;AT.ents.push(c);AT.ents.forEach(x=>{if(x.kind==='ftr'&&x.side==='p'){x.q+=1;}});
    mkEn(clamp(nE-(df>=2?1:0),1,4),21,i=>4+Math.floor(i*10/Math.max(1,nE)));
  }else if(j.k==='int'){
    const cls=df>=3?'UNI':'LEO',spc=cls==='UNI'?{N:50,L:40,R:40,A:28}:{N:36,L:28,R:28,A:16},si=cls==='UNI'?45:30;
    const wps=cls==='UNI'?[['PPC'],['PPC'],['PPC'],['LL'],['LL'],['ML'],['ML'],['ML']]:[['PPC'],['PPC'],['LL'],['LL'],['ML'],['ML']];
    const d=atStatic('e','ds','DropShip hostil · '+DROPS[cls].n,DROPS[cls].n,20,9,spc,si,wps,4,2);d.big=true;AT.ents.push(d);
    mkEn(df>=2?2:1,17,i=>6+i*6);
  }else{
    const n=4+rnd(2)+(df>=2?1:0),aa=df>=1?2:1;AT.gndN=n;
    for(let i=0;i<n;i++)AT.ents.push(atStatic('e','gnd','Blindado '+(i+1),'Blindado',13+rnd(7),4+Math.floor(i*9/n)+rnd(2),{N:16},3,[['MG']],5,1));
    for(let i=0;i<aa;i++)AT.ents.push(atStatic('e','aa','Batería antiaérea '+(i+1),'Antiaérea',15+rnd(4),6+i*5,{N:20},3,[['AC5'],['AC5']],4,1));
    if(df>=2)mkEn(1,21,()=>9);
  }
  AT.ui.sel=atOwn()[0].id;atNewTurn();atBuildView();
}
/* atmósfera (AT2 pp.28-31, simplificada): −1 de velocidad por turno (rozamiento), a velocidad 0 el caza pierde un nivel de altitud y a nivel 0 se estrella;
   volar a ≥3 recupera un nivel (hasta 3); más del doble del empuje seguro exige tirada de control */
function atAtmo(x){
  if(x.alt==null)x.alt=3;
  const n=atSpeed(x.vq,x.vr);
  if(n>0){let bd=DIRS[0],bs=1e9;for(const D of DIRS){const s=atSpeed(x.vq-D[0],x.vr-D[1]);if(s<bs){bs=s;bd=D;}}x.vq-=bd[0];x.vr-=bd[1];}
  const v=atSpeed(x.vq,x.vr);
  if(v===0){x.alt--;AT.ev.push({k:'txt',t:`<b class="${x.side}">${esc(x.name)}</b> entra en pérdida y cae: altitud ${Math.max(0,x.alt)}.`});
    if(x.alt<=0){x.si=0;x.crash=true;AT.ev.push({k:'txt',t:`<b class="bad">${esc(x.name)} se estrella contra el suelo.</b>`});return;}}
  else if(v>=3&&x.alt<3)x.alt++;
  if(v>2*Math.max(1,x.tpS)){const r=atControl(x,v-2*x.tpS,'velocidad excesiva en atmósfera');if(!r.ok){x.lc=true;x.rm=r.margin>=5;}}
}
function atNewTurn(){
  AT.turn++;AT.phase='move';AT.decl=[];AT.ev=[];
  for(const x of AT.ents){if(!atAlive(x))continue;
    x.sd=x.kind==='ftr'&&(!!x.sdown||x.eng>=3);
    x.lcS=!!x.lc;
    if(AT.atm&&AT.turn>1&&x.kind==='ftr')atAtmo(x);
    if(!atAlive(x))continue;
    x.tp=(x.sd||x.lc||x.uc||x.fuel<=0)?0:Math.max(0,x.tpS);
    const xl=(x.sd||x.lc||x.uc||x.fuel<=0)?0:Math.max(0,x.tpM-x.tpS);
    x.plan={f:x.f,vq:x.vq,vr:x.vr,left:Math.min(x.tp,x.fuel),xl:Math.min(xl,Math.max(0,x.fuel-x.tp)),used:0,xu:0,roll:0};}
  AT.ui.tgt=null;AT.ui.asg=new Set();
  const sel=AT.ui.sel&&atEnt(AT.ui.sel);if(!sel||!atAlive(sel)){const o=atOwn().filter(atAlive)[0];if(o)AT.ui.sel=o.id;}
}
const atSel=()=>atEnt(AT.ui.sel);
const atSpeed=(vq,vr)=>hdist({q:0,r:0},{q:vq,r:vr});
const atPlanEnd=x=>({q:x.q+x.plan.vq,r:x.r+x.plan.vr});
function atSpend(x){const pl=x.plan;if(pl.left>0){pl.left--;pl.used++;return true;}if(pl.xl>0){pl.xl--;pl.used++;pl.xu++;return true;}return false;}
const atCanSpend=x=>x.plan.left+x.plan.xl>0;
/* AT2 p.8: «roll» (1 de empuje) invierte babor y estribor; el segundo del mismo turno exige tirada de control */
function atRoll(){const x=atSel();if(!x||!atCanSpend(x))return;atSpend(x);x.plan.roll=(x.plan.roll||0)+1;}
const atRArc=(x,arc)=>x.rolled?(arc==='L'?'R':arc==='R'?'L':arc):arc;
/* tirada de control (AT2 pp.8-10): 2D6 ≥ pilotaje +1 por casilla de piloto y de aviónica dañada (+mod); registra la tirada */
function atControl(x,mod,title){
  const need=x.pln+(x.w||0)+(x.av||0)+(AT.atm?2:0)+(mod||0),roll=r2(),dice=LD.slice(),ok=roll>=need;
  AT.ev.push({k:'chk',n:x.name,side:x.side,title:'Control: '+title,need,dice,roll,ok,okT:'Control mantenido',failT:'Pérdida de control'});
  return {ok,margin:need-roll,need,roll};
}
/* movimiento aleatorio (AT2 p.10): por cada punto de velocidad, 1D6: avanza 1 hex y gira 2I/1I/0/0/1D/2D */
function atRandomMove(x){
  const n=atSpeed(x.vq,x.vr);let f=x.f,q=x.q,r=x.r;const path=[{q,r}];
  for(let i=0;i<n;i++){const t=d6();q+=DIRS[f][0];r+=DIRS[f][1];path.push({q,r});f=(f+({1:-2,2:-1,3:0,4:0,5:1,6:2})[t]+6)%6;}
  x.f=f;x.vq=DIRS[f][0]*n;x.vr=DIRS[f][1]*n;x.path=path;x.q=q;x.r=r;
  AT.ev.push({k:'txt',t:`<b class="${x.side}">${esc(x.name)}</b> sufre movimiento aleatorio (${n} punto(s) de velocidad).`});
}
/* colisión accidental (AT2 p.20): masa/10 × velocidad neta, 1D6 de 6 = roce (mitad) */
const atMass=x=>x.kind==='ftr'?(AFT[x.key]?AFT[x.key].t:50):100;
function atCollide(a,o){
  const net=Math.max(1,atSpeed(a.vq-o.vq,a.vr-o.vr)),half=d6()===6,k=half?.5:1;
  const dA=Math.max(1,Math.floor(atMass(o)/10*net*k)),dO=Math.max(1,Math.floor(atMass(a)/10*net*k));
  AT.ev.push({k:'txt',t:`<b class="bad">¡Colisión!</b> ${esc(a.name)} y ${esc(o.name)} chocan${half?' de refilón':''} (velocidad neta ${net}): ${dA} y ${dO} puntos de daño.`});
  if(a.kind==='ftr')atHitFtr(a,o,dA,null,{dir:'nose',side:'L',lethal:true});else atDmg(a,'N',dA);
  if(o.kind==='ftr')atHitFtr(o,a,dO,null,{dir:atDirOf(o,a),side:atSideOf(o,a),lethal:true});else atDmg(o,'N',dO);
}
function atTurn(dir){const x=atSel();if(!x||!atCanSpend(x))return;atSpend(x);x.plan.f=(x.plan.f+dir+6)%6;}
function atAccel(k){const x=atSel();if(!x||!atCanSpend(x))return;const pl=x.plan,nq=pl.vq+k*DIRS[pl.f][0],nr=pl.vr+k*DIRS[pl.f][1];if(atSpeed(nq,nr)>x.vmax)return;atSpend(x);pl.vq=nq;pl.vr=nr;}
function atReset(){const x=atSel();if(!x)return;const tp=(x.sd||x.uc||x.fuel<=0)?0:Math.max(0,x.tpS),xl=(x.sd||x.uc||x.fuel<=0)?0:Math.max(0,x.tpM-x.tpS);x.plan={f:x.f,vq:x.vq,vr:x.vr,left:Math.min(tp,x.fuel),xl:Math.min(xl,Math.max(0,x.fuel-tp)),used:0,xu:0,roll:0};}
function atPathOf(x){
  const n=Math.max(Math.abs(x.vq),Math.abs(x.vr),Math.abs(x.vq+x.vr)),out=[];
  for(let i=0;i<=n;i++){const t=n?i/n:0,q=x.q+x.vq*t,r=x.r+x.vr*t,h=cubeRound(q,-q-r,r);out.push({q:h.q,r:h.r});}
  return out;
}
/* ángulo de ataque (AT2): a popa +0, a proa +1, de costado +2 */
function atAngle(a,t){if(t.kind!=='ftr'&&t.kind!=='ds')return 0;const ar=ARCMAP[arcOf(relAng(t,t.f,a))];return ar==='A'?0:ar==='N'?1:2;}
function atBay(a,w,t){
  if(a.sd)return {ok:false,why:'Apagado por calor'};
  if(a.uc)return {ok:false,why:'Piloto inconsciente'};
  if(!w.ok)return {ok:false,why:'Destruida'};
  if((a.fc||0)>=3)return {ok:false,why:'Control de tiro destruido'};
  if(w.ammo!=null&&w.ammo<=0)return {ok:false,why:'Sin munición'};
  const d=hdist(a,t);if(d>w.r[2])return {ok:false,why:'Fuera de alcance'};
  if(w.arc!=='X'&&ARCMAP[arcOf(relAng(a,a.f,t))]!==atRArc(a,w.arc))return {ok:false,why:'Fuera de arco'};
  const fighter=w.br!=null;
  const band=d<=6?0:d<=12?1:d<=20?2:3,parts=[['Artillero',a.gun],['Alcance',fighter?AT_BMOD[band]:(d<=w.r[0]?0:d<=w.r[1]?2:4)]];
  if(fighter){
    const ag=atAngle(a,t);if(ag)parts.push(['Ángulo de ataque ('+(ag===1?'a proa':'de costado')+')',ag]);
    if(t.kind==='ftr'&&atSpeed(t.vq,t.vr)===0)parts.push(['Objetivo a velocidad 0',-2]);
    const sec=AT.decl&&AT.decl.some(x=>x.a===a.id&&x.t!==t.id&&!x.bomb);if(sec)parts.push(['Objetivo secundario',1]);
    if(a.plan&&a.plan.xu>0)parts.push(['Superó el empuje seguro',2]);
    if(a.lc)parts.push(['Fuera de control',2]);
    const K=WPN[w.k]||{};if(K.lbx)parts.push(['LB-X',-1]);if(K.pl)parts.push(['Láser de pulsos',-2]);const hv=/^C?H[LMS]L$/.test(w.k);if(hv||K.tb)parts.push([hv?'Láser pesado':'MRM',1]);
    if(typeof a.tc!=='undefined'&&a.tc)parts.push(['Computadora de adquisición de blancos',-1]);
  }else if(t.kind==='ftr'&&atSpeed(t.vq,t.vr)>=6)parts.push(['Objetivo veloz',1]);
  if(a.fc)parts.push(['Control de tiro dañado',fighter?2*a.fc:a.fc]);
  if(a.sens)parts.push(['Sensores dañados',a.sens>=3?5:a.sens]);
  const hm=atHeatMod(a.heat);if(hm)parts.push(['Calor',hm]);
  if(a.w)parts.push(['Piloto herido',a.w]);
  const need=parts.reduce((x,y)=>x+y[1],0);
  return {ok:need<=12,need,parts,d,why:need>12?'Imposible':''};
}
function atBombOK(a,t){return a.bombs>0&&(t.kind==='gnd'||t.kind==='aa'||t.kind==='ds')&&atAlive(t)&&(a.path||[]).some(h=>h.q===t.q&&h.r===t.r);}
function atBombAtk(a,t){
  if(!atBombOK(a,t))return {ok:false,why:'No sobrevuelas el objetivo'};
  const parts=[['Artillero',a.gun],['Bombardeo en picado',2]];
  if(a.fc)parts.push(['Control de tiro dañado',a.fc]);if(a.w)parts.push(['Piloto herido',a.w]);
  const need=parts.reduce((x,y)=>x+y[1],0);return {ok:need<=12,need,parts,d:0,why:need>12?'Imposible':''};
}
function atAiMove(x){
  if(x.kind!=='ftr'){return;}
  const foes=AT.ents.filter(y=>y.side===(x.side==='e'?'p':'e')&&atAlive(y));if(!foes.length)return;
  const flee=x.si/x.siMax<.3||Object.values(x.ar).reduce((a,b)=>a+b,0)/Object.values(x.arMax).reduce((a,b)=>a+b,0)<.25;let best=null;
  for(const df of [0,1,-1,2,-2,3]){const c1=Math.abs(df);if(c1>x.tp)continue;const f=(x.f+df+6)%6;
    for(let k=-(x.tp-c1);k<=x.tp-c1;k++){
      const vq=x.vq+k*DIRS[f][0],vr=x.vr+k*DIRS[f][1];if(atSpeed(vq,vr)>x.vmax)continue;
      const q=x.q+vq,r=x.r+vr;let sc;
      if(!sbIn(q,r))sc=flee?600:-600;
      else{sc=0;for(const t of foes){const tp={q:t.q+t.vq,r:t.r+t.vr},d=hdist({q,r},tp);let mine=0,theirs=0;
          for(const b of x.wp){if(b.ok&&d<=b.r[2]&&(b.arc==='X'||ARCMAP[arcOf(relAng({q,r},f,tp))]===b.arc))mine+=b.dmg*(d<=b.r[1]?1:.6);}
          if(t.kind==='ftr')for(const b of t.wp){if(b.ok&&d<=b.r[2]&&(b.arc==='X'||ARCMAP[arcOf(relAng(tp,t.f,{q,r}))]===b.arc))theirs+=b.dmg*(d<=b.r[1]?1:.6);}
          const wgt=t.kind==='cnv'?1.6:1;
          sc+=flee?(-theirs*1.5+d*4):(mine*wgt-theirs*.6-Math.abs(d-7)*.7);}
        sc-=Math.abs(k)*.1+c1*.1;}
      if(AT.atm&&atSpeed(vq,vr)<2)sc-=60;
      if(!best||sc>best.sc)best={sc,f,vq,vr};}}
  if(best)x.plan={f:best.f,vq:best.vq,vr:best.vr,left:0,xl:0,used:0,xu:0};
}
function atApplyMove(){
  for(const x of AT.ents.filter(atAlive)){if(x.side==='e')atAiMove(x);}
  AT.ev=[{k:'sec',t:'Movimiento · turno '+AT.turn}];
  for(const x of AT.ents.filter(atAlive)){
    const pl=x.plan;
    if(x.kind==='cnv'){x.vq=2;x.vr=-1;}
    else if(x.kind==='ftr'){
      x.fuel=Math.max(0,x.fuel-(pl.used||0));
      if(x.lc){if(x.rm){atRandomMove(x);x.moved_=true;}}
      else{
        if((pl.roll||0)&1)x.rolled=!x.rolled;
        let lost=false,rm=false;
        const chk_=(title,mod)=>{const r=atControl(x,mod,title);if(!r.ok){lost=true;if(r.margin>=5)rm=true;}return r;};
        if((pl.roll||0)>=2)chk_('segundo «roll» del turno',0);
        if(pl.used>x.si){const ex=pl.used-x.si,r=atControl(x,ex,'alta G ('+pl.used+' de empuje contra SI '+x.si+')');if(!r.ok){x.si=Math.max(0,x.si-1);AT.ev.push({k:'txt',t:`La maniobra daña la estructura de ${esc(x.name)}: SI ${x.si+1}→${x.si}.`});}}
        const lim=2*Math.max(0,6-(x.w||0));
        if(pl.used>lim){const need=2+2*(x.w||0)+(pl.used-lim),roll=r2(),dice=LD.slice(),ok=roll>=need;AT.ev.push({k:'chk',n:x.name,side:x.side,title:'Alta G: daño al piloto ('+pl.used+' de empuje)',need,dice,roll,ok,okT:'Piloto ileso',failT:'Piloto herido'});
          if(!ok){const res=atCrit(x,'cr','N','L');AT.ev.push({k:'txt',t:`${esc(x.name)}: ${res}.`});}}
        if(pl.xu>0)chk_('sobreempuje',1);
        if(lost){x.lc=true;x.rm=rm;}
      }
      if(!x.moved_){x.f=pl.f;x.vq=pl.vq;x.vr=pl.vr;}
    }else{x.vq=0;x.vr=0;}
    if(x.moved_){x.moved_=false;}else{x.path=atPathOf(x);x.q+=x.vq;x.r+=x.vr;}
    if(!sbIn(x.q,x.r)){x.fled=true;AT.ev.push({k:'txt',t:`<b class="${x.side}">${esc(x.name)}</b> sale del mapa.`});}
  }
  for(const x of AT.ents.filter(y=>y.kind==='ftr'&&y.lcS&&atAlive(y))){
    for(const o of AT.ents.filter(y=>y!==x&&atAlive(y)&&(y.kind==='ftr'||y.kind==='cnv'))){
      if(!(x.path||[]).some(h=>h.q===o.q&&h.r===o.r))continue;
      const roll=r2();AT.ev.push({k:'txt',t:`${esc(x.name)} fuera de control cruza el hex de ${esc(o.name)}: ${roll} (colisiona con 10+).`});
      if(roll>=10){atCollide(x,o);break;}
    }
  }
  AT.phase='fire';AT.decl=[];AT.ui.tgt=null;AT.ui.asg=new Set();
  atCheck();if(AT.over)return;
  atAiFire();
}
/* presupuesto de calor: no pasar de 8 de calor neto (sin penalización a impactar ni riesgo de apagado) salvo que quede una sola arma */
function atBudget(x,list){
  if(x.kind!=='ftr')return list;let h=x.heat-x.hs+(x.eng?2*x.eng:0);const out=[];
  for(const d of list.sort((p,q)=>q.sc-p.sc)){const w=x.wp[d.w];if(h+w.heat>8&&out.length)continue;h+=w.heat;out.push(d);}
  return out;
}
function atAiFire(){
  for(const x of AT.ents.filter(y=>y.side==='e'&&atAlive(y))){
    const L=[];
    x.wp.forEach((w,i)=>{let best=null;for(const t of AT.ents.filter(y=>y.side==='p'&&atAlive(y))){const a=atBay(x,w,t);if(a.ok){const sc=w.dmg*P2(a.need)*(2-t.si/t.siMax)*(t.kind==='cnv'?1.5:1);if(!best||sc>best.sc)best={sc,t};}}
      if(best)L.push({a:x.id,w:i,t:best.t.id,sc:best.sc/Math.max(1,w.heat)});});
    for(const d of atBudget(x,L))AT.decl.push({a:d.a,w:d.w,t:d.t});}
}
function atAuto(x){
  AT.decl=AT.decl.filter(d=>d.a!==x.id);
  const foes=atFoes().filter(atAlive);
  const L=[];
  x.wp.forEach((w,i)=>{let best=null;for(const t of foes){const a=atBay(x,w,t);if(a.ok){const sc=w.dmg*P2(a.need)*(2-t.si/t.siMax)*(t.kind==='ftr'?1.2:1);if(!best||sc>best.sc)best={sc,t};}}
    if(best)L.push({a:x.id,w:i,t:best.t.id,sc:best.sc/Math.max(1,w.heat)});});
  for(const d of atBudget(x,L))AT.decl.push({a:d.a,w:d.w,t:d.t});
  if(x.bombs>0){let best=null;for(const t of foes){const a=atBombAtk(x,t);if(a.ok){const sc=P2(a.need)*(2-t.si/t.siMax);if(!best||sc>best.sc)best={sc,t};}}
    for(let b=0;best&&b<x.bombs;b++)AT.decl.push({a:x.id,bomb:b+1,t:best.t.id});}
}
/* localización de impactos en cazas (AT2, p.17): [armazón/arco, crítico] por 2D6 y dirección del ataque */
const AT_HL={
 nose:{2:'N/wp',3:'N/sn',4:'R/hs',5:'R/wp',6:'N/av',7:'N/ct',8:'N/fc',9:'L/wp',10:'L/hs',11:'N/gr',12:'N/wp'},
 aft:{2:'A/wp',3:'A/hs',4:'R/fu',5:'R/wp',6:'A/en',7:'A/ct',8:'A/en',9:'L/wp',10:'L/fu',11:'A/hs',12:'A/wp'},
 side:{2:'N/wp',3:'W/gr',4:'N/sn',5:'N/cr',6:'W/wp',7:'W/av',8:'W/bo',9:'A/ct',10:'A/en',11:'W/gr',12:'A/wp'}};
const AT_CN={wp:'Arma',sn:'Sensores',hs:'Disipador',fu:'Combustible',av:'Aviónica',ct:'Control',fc:'Control de tiro',gr:'Tren de aterrizaje',cr:'Tripulación',en:'Motor',bo:'Bomba'};
function atDirOf(t,a){const ar=ARCMAP[arcOf(relAng(t,t.f,a))];return ar==='N'?'nose':ar==='A'?'aft':'side';}
function atSideOf(t,a){return ARCMAP[arcOf(relAng(t,t.f,a))]==='R'?'R':'L';}
/* un impacto de daño dmg a un caza: localización, blindaje, mitad del exceso al SI, umbral de daño y críticos */
function atHitFtr(t,a,dmg,w,ov){
  const dir=ov?ov.dir:atDirOf(t,a),side=ov?ov.side:atSideOf(t,a);
  const groups=[];if(w&&w.grp&&dmg>w.grp){let r=dmg;while(r>0){groups.push(Math.min(w.grp,r));r-=w.grp;}}else groups.push(dmg);
  for(const g of groups){
    if(t.si<=0)break;
    const roll=r2(),code=AT_HL[dir][roll],[fa,cr]=code.split('/'),arc0=fa==='W'?side:fa,arcK=atRArc(t,arc0);
    if(ov&&ov.lethal&&g>2*(t.arMax[arcK]||0)){t.si=0;AT.ev.push({k:'txt',t:`El impacto destruye ${esc(t.name)}.`});break;}
    const a0=t.ar[arcK],s0=t.si,take=Math.min(a0,g),rem=g-take,thr=Math.ceil((t.arMax[arcK]||0)/10);
    t.ar[arcK]=a0-take;let sd=0;if(rem>0){sd=Math.floor(rem/2);t.si=Math.max(0,t.si-sd);}
    const pen=rem>0,over=g>thr;
    AT.ev.push({k:'sdmg',u:t.name,us:t.side,arc:arcK,dmg:g,a0,a1:t.ar[arcK],s0,s1:t.si});
    if(t.si<=0)break;
    if(over||pen){const n=over&&pen?2:1;for(let i=0;i<n&&t.si>0;i++){const cr2=r2(),dice=LD.slice();let res='';
      if(cr2>=8)res=atCrit(t,cr,arcK,side);
      AT.ev.push({k:'scrit',u:t.name,us:t.side,dice,roll:cr2,res:res||'Sin efecto ('+AT_CN[cr]+')'});}}
  }
  if(t.si<=0)AT.ev.push({k:'txt',t:`<b class="${t.side}">${esc(t.name)}</b> queda destruido.`});
}
function atCrit(t,c,arcK,side){
  switch(c){
    case 'wp':{const ok=t.wp.filter(b=>b.ok&&(b.arc===arcK||b.arc==='X'));if(!ok.length)return 'Arma: sin armas en esa zona';const b=pick(ok);b.ok=false;return 'Arma destruida: '+WPN[b.k].n+' ('+AARC[b.arc]+')';}
    case 'sn':t.sens=(t.sens||0)+1;return t.sens>=3?'Sensores destruidos (+5 para impactar)':'Sensores dañados (+1 para impactar)';
    case 'hs':t.hs=Math.max(0,t.hs-1);t.hsl=(t.hsl||0)+1;return 'Disipador destruido (−1 de disipación)';
    case 'fu':{const l=d6()+d6()+d6();t.fuel=Math.max(0,t.fuel-l);const x=r2();if(x>=10){t.si=0;return 'El depósito de combustible explota: caza destruido';}return 'Depósito perforado (−'+l+' de combustible)';}
    case 'av':t.av++;return 'Aviónica dañada (+1 a las tiradas de control)';
    case 'ct':{const need=t.pln+(t.w||0)+t.av,roll=r2();if(roll<need){t.lc=true;if(need-roll>=5)t.rm=true;return 'Control dañado: pierde el control ('+roll+'/'+need+')';}return 'Control dañado: mantiene el control ('+roll+'/'+need+')';}
    case 'fc':t.fc++;return t.fc>=3?'Control de tiro destruido: no puede disparar':'Control de tiro dañado (+2 para impactar)';
    case 'gr':t.gear=true;return 'Tren de aterrizaje dañado';
    case 'cr':{t.w++;if(t.w>=6){t.si=0;t.pdead=true;return 'El piloto muere y el caza se pierde';}
      const T=[0,3,5,7,10,11][t.w],roll=r2();if(roll<T){t.uc=true;return 'Piloto herido ('+t.w+'): pierde el conocimiento ('+roll+'/'+T+')';}return 'Piloto herido ('+t.w+'): sigue consciente ('+roll+'/'+T+')';}
    case 'en':{t.eng++;t.tpS=Math.max(0,t.tpS-2);t.tpM=Math.floor(t.tpS*1.5);t.heat+=2;if(t.eng>=3){t.sd=true;t.dead=true;t.tpS=0;t.tpM=0;return 'Motor destruido: apagado permanente';}return 'Motor dañado (−2 de empuje seguro, +2 de calor)';}
    case 'bo':if(t.bombs>0){t.bombs--;return 'Se pierde una bomba';}return 'Bomba: ninguna a bordo';
  }
  return '';
}
function atDmg(t,arcK,dmg){
  const a0=t.ar[arcK],s0=t.si,take=Math.min(a0,dmg),rem=dmg-take;t.ar[arcK]=a0-take;if(rem>0)t.si=Math.max(0,t.si-rem);
  AT.ev.push({k:'sdmg',u:t.name,us:t.side,arc:arcK,dmg,a0,a1:t.ar[arcK],s0,s1:t.si});
  if(t.si<=0)AT.ev.push({k:'txt',t:`<b class="${t.side}">${esc(t.name)}</b> queda destruido.`});
}
/* fase final (AT2 pp.12-13): disipación y eventos de calor con tirada de evitación contra el umbral más alto alcanzado */
const AT_HEAT={sd:[[14,4],[18,6],[22,8],[26,10],[30,99]],am:[[19,4],[23,6],[28,8]],pd:[[21,6],[27,9]],rm:[[5,5],[10,6],[15,7],[20,8],[25,10]]};
const atTh=(tab,h)=>{let r=null;for(const t of tab)if(h>=t[0])r=t;return r;};
function atAvoid(x,title,tn){const roll=r2(),dice=LD.slice(),ok=roll>=tn;AT.ev.push({k:'chk',n:x.name,side:x.side,title,need:tn,dice,roll,ok,okT:'Evitado',failT:'Efecto sufrido'});return ok;}
function atHeatEnd(){
  for(const x of AT.ents.filter(y=>y.kind==='ftr'&&atAlive(y))){
    if(x.lc&&x.lcS&&!x.sdown){const r=atControl(x,0,'recuperar el control');if(r.ok){x.lc=false;x.rm=false;}}
    if(x.eng)x.heat+=2*x.eng;
    x.heat=Math.max(0,x.heat-x.hs);const h=x.heat;
    if(h>0)AT.ev.push({k:'txt',t:`<b class="${x.side}">${esc(x.name)}</b>: calor ${h}.`});
    const sd=atTh(AT_HEAT.sd,h);
    if(x.sdown){if(!sd||(sd[1]<99&&atAvoid(x,'Calor '+h+': reiniciar el reactor',sd[1]))){x.sdown=false;AT.ev.push({k:'txt',t:`${esc(x.name)} reinicia el reactor.`});}}
    else if(sd&&(sd[1]>=99||!atAvoid(x,'Calor '+h+': evitar el apagado',sd[1]))){x.sdown=true;AT.ev.push({k:'txt',t:`<b class="bad">${esc(x.name)} se apaga por exceso de calor.</b>`});}
    const am=atTh(AT_HEAT.am,h);
    if(am&&!atAvoid(x,'Calor '+h+': evitar explosión de munición',am[1])){
      const c=x.wp.filter(w=>w.ammo>0&&!/GAUSS/.test(w.k));
      if(c.length){const dmg1=w=>WPN[w.k].dmg*(WPN[w.k].cl||1),b=c.sort((p,q)=>dmg1(q)*q.ammo-dmg1(p)*p.ammo)[0],d=dmg1(b)*b.ammo;b.ammo=0;b.ok=false;
        x.si=Math.max(0,x.si-d);AT.ev.push({k:'txt',t:`<b class="bad">¡Explota la munición de ${esc(WPN[b.k].n)} en ${esc(x.name)}!</b> ${d} puntos de daño a la estructura.`});
        if(x.si>0){const res=atCrit(x,'cr','N','L');AT.ev.push({k:'txt',t:`${esc(x.name)}: ${res}.`});}}}
    if(x.si<=0)continue;
    const pd=atTh(AT_HEAT.pd,h);
    if(pd&&!atAvoid(x,'Calor '+h+': evitar daño al piloto',pd[1])){const res=atCrit(x,'cr','N','L');AT.ev.push({k:'txt',t:`${esc(x.name)}: ${res}.`});}
    if(x.si<=0)continue;
    const rm=atTh(AT_HEAT.rm,h);
    if(rm&&!atAvoid(x,'Calor '+h+': evitar movimiento aleatorio',rm[1])){x.lc=true;x.rm=true;AT.ev.push({k:'txt',t:`${esc(x.name)} sufre un fallo de navegación: fuera de control y movimiento aleatorio.`});}
  }
}
function atFire(){
  AT.ev=[{k:'sec',t:'Fuego · turno '+AT.turn}];
  const plan=AT.decl.map(d=>{const a=atEnt(d.a),t=atEnt(d.t);if(d.bomb)return {a,t,bomb:1,att:atBombAtk(a,t)};const w=a.wp[d.w];return {a,t,w,att:atBay(a,w,t)};});
  for(const p of plan){
    if(!p.att.ok)continue;
    const roll=r2(),dice=LD.slice(),hit=roll>=p.att.need;
    AT.ev.push({k:'atk',a:p.a.name,as:p.a.side,t:p.t.name,ts:p.t.side,w:p.bomb?'Bomba de alto explosivo':WPN[p.w.k].n+' ('+p.w.dmg+')',wl:'',need:p.att.need,parts:p.att.parts,dice,roll,hit});
    if(p.bomb)p.a.bombs--;else{p.a.heat+=p.w.heat;if(p.w.ammo!=null)p.w.ammo--;}
    if(hit){const arcK=p.t.kind==='ftr'||p.t.kind==='ds'||p.t.kind==='cnv'?ARCMAP[arcOf(relAng(p.t,p.t.f,p.a))]:'N',was=p.t.si>0;
      if(p.t.kind==='ftr'&&!p.bomb)atHitFtr(p.t,p.a,p.w.dmg,p.w);else atDmg(p.t,arcK,p.bomb?10:p.w.dmg);
      if(was&&p.t.si<=0&&p.a.side==='p')p.a.kills++;}
  }
  AT.decl=[];AT.fired=true;atHeatEnd();atCheck();
}
function atCheck(){
  const P=atOwn(),pl=P.filter(atAlive),en=atFoes(),eAl=en.filter(atAlive),m=AT.mis.k;
  if(!pl.length){AT.over=P.some(x=>x.fled&&x.si>0)&&!P.some(x=>x.si<=0)?'retreat':'lose';return;}
  if(m==='cap'){if(!eAl.some(x=>x.kind==='ftr'))AT.over='win';else if(AT.turn>=AT.maxT&&AT.phase==='fire')AT.over='draw';}
  else if(m==='esc'){const c=AT.ents.find(x=>x.kind==='cnv');if(c.si<=0)AT.over='lose';else if(c.fled||!eAl.some(x=>x.kind==='ftr'))AT.over='win';else if(AT.turn>=AT.maxT&&AT.phase==='fire')AT.over='win';}
  else if(m==='int'){const d=en.find(x=>x.kind==='ds');if(d.si<=0)AT.over='win';else if(AT.turn>=AT.maxT&&AT.phase==='fire')AT.over='draw';}
  else{const g=en.filter(x=>x.kind==='gnd'),k=g.filter(x=>x.si<=0).length;if(k===g.length)AT.over='win';else if(AT.turn>=AT.maxT&&AT.phase==='fire')AT.over=k>=Math.ceil(g.length*.6)?'win':'draw';}
}
function atReport(){
  const ev=AT.ev;AT.ev=[];
  if(!AT.over&&!ev.some(e=>e.k!=='sec'&&e.k!=='txt'))return false;
  modal(`<h2>Tiradas</h2>${reportHTML(ev)}<div class="btns last"><button class="btn pri" data-act="atcont">${AT.over?'Terminar la misión ▶':'Continuar ▶'}</button></div>`,true);return true;
}
/* --- resultado --- */
function atEnd(res){
  const j=AT.job,lines=[];let bombsUsed=0,kills=0;
  for(const x of atOwn()){
    const a=S.aero.find(z=>z.id===x.src);if(!a)continue;
    bombsUsed+=(x.b0||0)-x.bombs;
    kills+=x.kills;
    if(x.si<=0){
      if(a.pil.pc){const pc=pcW();if(pc)pc.k=(pc.k||0)+x.kills;lines.push(`<b class="bad">Se pierde el ${AFT[a.key].n}</b>; te eyectas, gravemente herido, y sobrevives. Vuelves a estar sin caza asignado.`);}
      else if(x.pdead){lines.push(`<b class="bad">${esc(a.pil.name)} muere y se pierde el ${AFT[a.key].n}.</b>`);}
      else{const roll=r2();if(roll>=6){const p=a.pil;p.w=Math.min(2,x.w+1);p.k+=x.kills;S.apool=S.apool||[];S.apool.push(p);lines.push(`<b class="bad">Se pierde el ${AFT[a.key].n}</b>; ${esc(p.name)} se eyecta y sobrevive${p.w?' ('+p.w+' herida(s))':''}. Queda en la reserva de pilotos.`);}
        else lines.push(`<b class="bad">${esc(a.pil.name)} muere y se pierde el ${AFT[a.key].n}.</b>`);}
      S.aero=S.aero.filter(z=>z!==a);
    }else{
      a.st={ar:{...x.ar},si:x.si,eng:x.eng,fc:x.fc,av:x.av,sn:x.sens||0,hl:x.hsl||0,wk:x.wp.map(w=>w.ok),am:x.wp.map(w=>w.ammo)};
      a.m=(a.m||0)+1;const p=a.pil;p.m=(p.m||0)+1;p.k=(p.k||0)+x.kills;p.w=x.w;
      if(p.k>=3&&p.g>2&&!p.t1){p.g--;p.t1=1;lines.push(`${esc(p.name)} mejora su artillería (${p.g}).`);}
      if(p.m>=5&&p.p>2&&!p.t2){p.p--;p.t2=1;lines.push(`${esc(p.name)} mejora su pilotaje (${p.p}).`);}
      if(x.fled)lines.push(`${esc(p.name)} se retira del combate.`);
    }
  }
  S.apool=S.apool||[];
  let pay=0,salv=0;
  if(res==='win'||res==='draw'){
    const frac=res==='win'?1:.4;pay=Math.round(j.rew*frac/500)*500;
    if(res==='win')salv=atFoes().filter(x=>x.kind==='ftr'&&x.si<=0).reduce((s,x)=>s+Math.round(AFT[x.key].c*.12/1000)*1000,0);
    S.cb+=pay+salv;
    lines.unshift(res==='win'?`<b class="ok">Misión cumplida.</b> Cobras ${fmt(pay)} C${salv?` y recuperas material de cazas enemigos por ${fmt(salv)} C`:''}.`:`<b>Misión a medias.</b> El cliente paga solo el 40 %: ${fmt(pay)} C.`);
  }else lines.unshift(res==='retreat'?'<b>Retirada.</b> Sin pago.':'<b class="bad">Misión fracasada.</b> Sin pago.');
  const bc=Math.max(0,bombsUsed)*4000;if(bc){S.cb-=bc;lines.push(`Bombas gastadas: ${fmt(bc)} C.`);}
  addDays(j.days);
  S.ajobs.list=S.ajobs.list.filter(x=>x.id!==j.id);
  jlog(`Misión aérea «${AK[j.k].n}»: ${res==='win'?'cumplida':res==='draw'?'parcial':res==='retreat'?'retirada':'fracasada'}${pay?' (+'+fmt(pay+salv)+' C)':''}.`);
  save();AT=null;
  modal(`<h2>${AK[j.k].n}</h2>${lines.map(t=>`<p>${t}</p>`).join('')}<div class="btns last"><button class="btn pri" data-act="atdone">Volver a la base ▶</button></div>`,true);
}
/* --- interfaz --- */
function atBuildView(){
  $('#top').style.display='none';$('#nav').style.display='none';const v=$('#view');v.className='bt';
  v.innerHTML=`<div class="battle"><div class="hud"><b id="ah1"></b><span id="ah2"></span><button class="btn sm" data-act="atmenu">Menú</button></div><div class="cvw" id="acvw"><canvas id="acv"></canvas><div class="zoom"><button data-act="atzin" aria-label="Acercar">+</button><button data-act="atzout" aria-label="Alejar">−</button><button data-act="atctr" aria-label="Ver todo">◎</button></div></div><div class="sheet" id="asheet"></div></div>`;
  AT.cv=$('#acv');
  const stars=[];for(let i=0;i<110;i++)stars.push([Math.random(),Math.random(),Math.random()]);AT.stars=stars;
  atBind(AT.cv);if(window.ResizeObserver)new ResizeObserver(()=>atResize()).observe($('#acvw'));
  atUI();
  requestAnimationFrame(()=>{if(!AT)return;atResize();atFit();atUI();atDraw();});
}
function atResize(){if(!AT||!AT.cv||!AT.cv.isConnected)return;const p=AT.cv.parentElement,w=p.clientWidth,h=p.clientHeight,dpr=window.devicePixelRatio||1;AT.cv.width=w*dpr;AT.cv.height=h*dpr;AT.cv.style.width=w+'px';AT.cv.style.height=h+'px';AT.dpr=dpr;AT.cw=w;AT.ch=h;atDraw();}
function atFit(){const mw=(1.5*(SBW-1)+2)*SZS,mh=(Math.sqrt(3)*(SBH+.5))*SZS,s=clamp(Math.min((AT.cw||340)/mw,(AT.ch||300)/mh),.25,2);AT.v.s=s;AT.v.x=((AT.cw||340)-mw*s)/2+SZS*s;AT.v.y=((AT.ch||300)-mh*s)/2+SZS*s*.9;}
function atZoom(f,px,py){const a=px==null?AT.cw/2:px,b=py==null?AT.ch/2:py,ns=clamp(AT.v.s*f,.25,3),k=ns/AT.v.s;AT.v.x=a-(a-AT.v.x)*k;AT.v.y=b-(b-AT.v.y)*k;AT.v.s=ns;atDraw();}
function atBind(c){
  const ptr=new Map();let moved=0,pin=null;
  c.addEventListener('pointerdown',e=>{if(c.setPointerCapture)c.setPointerCapture(e.pointerId);ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;if(ptr.size===2){const [a,b]=[...ptr.values()];pin=Math.hypot(a.x-b.x,a.y-b.y);}});
  c.addEventListener('pointermove',e=>{if(!ptr.has(e.pointerId))return;const o=ptr.get(e.pointerId),n={x:e.clientX,y:e.clientY};
    if(ptr.size===1){const dx=n.x-o.x,dy=n.y-o.y;moved+=Math.abs(dx)+Math.abs(dy);if(moved>8){AT.v.x+=dx;AT.v.y+=dy;atDraw();}}
    else if(ptr.size===2){ptr.set(e.pointerId,n);const [a,b]=[...ptr.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pin){const r=c.getBoundingClientRect();atZoom(d/pin,(a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top);}pin=d;moved=99;return;}
    ptr.set(e.pointerId,n);});
  c.addEventListener('pointerup',e=>{const was=ptr.size===1&&moved<=8&&ptr.has(e.pointerId);ptr.delete(e.pointerId);if(ptr.size<2)pin=null;
    if(was){const r=c.getBoundingClientRect();atTap(e.clientX-r.left,e.clientY-r.top);}});
  c.addEventListener('pointercancel',e=>{ptr.delete(e.pointerId);pin=null;});
  c.addEventListener('wheel',e=>{e.preventDefault();const r=c.getBoundingClientRect();atZoom(e.deltaY<0?1.15:.87,e.clientX-r.left,e.clientY-r.top);},{passive:false});
}
function atTap(px,py){
  if(!AT||AT.over)return;
  const wx=(px-AT.v.x)/AT.v.s/SZS,wy=(py-AT.v.y)/AT.v.s/SZS,q=2/3*wx,r=-1/3*wx+Math.sqrt(3)/3*wy,h=cubeRound(q,-q-r,r);
  const x=AT.ents.filter(atAlive).find(s_=>s_.q===h.q&&s_.r===h.r);
  if(x&&x.side==='p'&&x.kind==='ftr'){AT.ui.sel=x.id;AT.ui.tgt=null;AT.ui.asg=new Set();}
  else if(x&&x.side==='e'){AT.ui.tgt=x.id;const me=atSel();AT.ui.asg=new Set(AT.decl.filter(d=>d.a===me.id&&d.t===x.id).map(d=>d.bomb?'b'+d.bomb:d.w));}
  atUI();atDraw();
}
function atDraw(){
  if(!AT||!AT.cv||!AT.cv.isConnected||!AT.cw)return;
  const cx=AT.cv.getContext('2d');if(!cx)return;const dpr=AT.dpr||1;
  cx.setTransform(dpr,0,0,dpr,0,0);GFX.spaceBG(cx,AT,!!AT.atm);
  cx.save();cx.translate(AT.v.x,AT.v.y);cx.scale(AT.v.s,AT.v.s);
  const hp=(x,y,s=SZS)=>{cx.beginPath();for(let i=0;i<6;i++){const a=Math.PI/3*i;cx[i?'lineTo':'moveTo'](x+s*Math.cos(a),y+s*Math.sin(a));}cx.closePath();};
  GFX.spaceGrid(cx,SBW,SBH,SZS,toPx,fromOff,!!AT.atm);
  const tri=(X,Y,f,col,al,fill)=>{const a=(-90+60*f)*Math.PI/180;cx.globalAlpha=al;cx.beginPath();cx.moveTo(X+Math.cos(a)*SZS*.8,Y+Math.sin(a)*SZS*.8);cx.lineTo(X+Math.cos(a+2.5)*SZS*.6,Y+Math.sin(a+2.5)*SZS*.6);cx.lineTo(X+Math.cos(a-2.5)*SZS*.6,Y+Math.sin(a-2.5)*SZS*.6);cx.closePath();if(fill){cx.fillStyle=col;cx.fill();}cx.strokeStyle=col;cx.lineWidth=2;cx.stroke();cx.globalAlpha=1;};
  const me=atSel();
  for(const x of AT.ents){
    if(x.si<=0||x.fled)continue;const [px,py]=toPx(x.q,x.r),X=px*SZS,Y=py*SZS,col=x.kind==='cnv'?'#5fb3a0':x.side==='p'?'#5d9be0':'#e0675c';
    if(x.kind==='ftr'||x.kind==='cnv'){const vend=toPx(x.q+x.vq,x.r+x.vr);cx.strokeStyle='#7ad0c8';cx.lineWidth=1.5;cx.setLineDash([4,3]);cx.beginPath();cx.moveTo(X,Y);cx.lineTo(vend[0]*SZS,vend[1]*SZS);cx.stroke();cx.setLineDash([]);}
    if(x===me&&AT.phase==='move'&&x.plan){const e=atPlanEnd(x),[ex,ey]=toPx(e.q,e.r);cx.strokeStyle='#d2b25f';cx.lineWidth=1.5;cx.beginPath();cx.moveTo(X,Y);cx.lineTo(ex*SZS,ey*SZS);cx.stroke();tri(ex*SZS,ey*SZS,x.plan.f,sbIn(e.q,e.r)?'#d2b25f':'#e0a24a',.6,false);}
    if(x===me&&AT.phase==='fire'){cx.strokeStyle='#d2b25f';cx.lineWidth=2;cx.beginPath();cx.arc(X,Y,SZS*1.05,0,7);cx.stroke();}
    if(x.id===AT.ui.tgt){cx.strokeStyle='#e0a24a';cx.lineWidth=3;cx.beginPath();cx.arc(X,Y,SZS*.95,0,7);cx.stroke();}
    if(x.kind==='ftr'){if(!(typeof mdFighter==='function'&&mdFighter(cx,X,Y,x.f,x.side,SZS,x.key||x.k)))GFX.fighter(cx,X,Y,x.f,col,SZS,Math.abs(x.vq)+Math.abs(x.vr)>0);}
    else if(x.kind==='cnv')GFX.ship(cx,X,Y,x.f,col,'MRC',SZS,false);
    else if(x.kind==='ds'){hp(X,Y,SZS*.95);cx.fillStyle=col;cx.fill();cx.strokeStyle='#fff';cx.lineWidth=1.5;cx.stroke();}
    else GFX.tank(cx,X,Y,col,SZS,x.kind==='aa');
    cx.fillStyle='#e4e8e2';cx.font='bold 10px sans-serif';cx.textAlign='center';cx.fillText(x.short,X,Y+SZS*1.15);
    const tot=Object.values(x.ar).reduce((s_,v)=>s_+v,0),mt=Object.values(x.arMax).reduce((s_,v)=>s_+v,0),a=mt?tot/mt:0;
    cx.fillStyle='rgba(0,0,0,.5)';cx.fillRect(X-14,Y-SZS*1.05,28,4);cx.fillStyle=a>.5?'#5fb383':a>.25?'#e0a24a':'#e0675c';cx.fillRect(X-14,Y-SZS*1.05,28*a,4);
    cx.fillStyle='#5d9be0';cx.fillRect(X-14,Y-SZS*1.05+5,28*(x.si/x.siMax),3);
  }
  cx.restore();
}
function atBars(x){return Object.keys(x.ar).map(k=>`<div class="sub" style="display:flex;gap:6px;align-items:center"><span style="width:56px">${ARCN[k]||'blindaje'}</span><div class="bar" style="flex:1;margin:3px 0"><i class="${x.ar[k]/x.arMax[k]>.66?'':x.ar[k]/x.arMax[k]>.33?'warn':'bad'}" style="width:${pct(x.ar[k]/x.arMax[k])}"></i></div><b>${x.ar[k]}/${x.arMax[k]}</b></div>`).join('');}
function atGoal(){
  switch(AT.mis.k){
    case 'cap':return 'Objetivo: derribar o ahuyentar a todos los cazas hostiles.';
    case 'esc':return 'Objetivo: que la nave de carga salga viva por el borde derecho del mapa o resista hasta el final.';
    case 'int':return 'Objetivo: destruir el DropShip hostil. Los bombardeos cuentan: sobrevuela el objetivo.';
    default:return 'Objetivo: destruir al menos el 60 % de los vehículos. Las bombas se lanzan al sobrevolar un objetivo.';
  }
}
function atUI(){
  if(!AT)return;const own=atOwn(),me=atSel(),foes=atFoes().filter(x=>x.kind!=='cnv');
  const h1=$('#ah1'),h2=$('#ah2');if(h1)h1.textContent='Turno '+AT.turn+'/'+AT.maxT;if(h2)h2.textContent=AT.over?'Misión terminada':AT.phase==='move'?'Movimiento':'Fuego';
  let h=`<div class="sub">${atGoal()}</div><div class="pk" style="margin-top:6px">${own.map(x=>`<button class="btn sm ${x.id===AT.ui.sel?'on':''}" data-act="atsel" data-id="${x.id}" ${atAlive(x)?'':'disabled'}>${esc(x.short)} ${x.si>0&&!x.fled?x.si+'/'+x.siMax:x.fled?'retirado':'perdido'}</button>`).join('')}</div>`;
  if(!me||!atAlive(me)){const s0=$('#asheet');if(s0)s0.innerHTML=h;return;}
  const crit=[me.eng?`<span> · motor −${2*me.eng}</span>`:'',me.fc?`<span> · tiro +${2*me.fc}</span>`:'',me.sens?`<span> · sensores +${me.sens>=3?5:me.sens}</span>`:'',me.av?`<span> · aviónica +${me.av}</span>`:'',me.w?`<span> · ${me.w} herida(s)</span>`:'',me.sd?'<span> · apagado por calor</span>':''].join('');
  h+=`<div class="rowh" style="margin-top:6px"><div><b class="p">${esc(me.name)}</b><div class="sub">Estructura ${me.si}/${me.siMax} · calor ${me.heat} · combustible ${me.fuel}/${me.fuelMax} · bombas ${me.bombs}${crit}</div></div><span class="sub">Vel. ${atSpeed(me.vq,me.vr)} hex/turno${AT.atm?' · altitud '+(me.alt==null?3:me.alt):''}</span></div>${atBars(me)}`;
  if(AT.phase==='move'&&!AT.over){
    const pl=me.plan,e=atPlanEnd(me),inside=sbIn(e.q,e.r),can=atCanSpend(me),over=pl.left<=0&&pl.xl>0;
    h+=`<div class="sub" style="margin-top:6px">Empuje seguro: <b>${pl.left}</b>/${Math.min(Math.max(0,me.tpS),me.fuel)}${pl.xl+pl.xu>0?` · sobreempuje disponible: <b>${pl.xl}</b>`:''} · velocidad prevista ${atSpeed(pl.vq,pl.vr)}/${me.vmax} hex/turno</div>
    <div class="sub ${inside?'':'warn'}">${inside?(pl.xu>0?'⚠ Has gastado '+pl.xu+' punto(s) de sobreempuje: habrá tirada de control.':'Tu caza seguirá su inercia (línea dorada) hasta el hexágono marcado.'):'⚠ Con este plan saldrás del mapa y abandonarás el combate.'}</div>
    <div class="btns"><button class="btn" data-act="atturn" data-d="-1" ${can?'':'disabled'}>⟲ Girar</button><button class="btn" data-act="atturn" data-d="1" ${can?'':'disabled'}>Girar ⟳</button><button class="btn" data-act="atacc" data-k="1" ${can?'':'disabled'}>Acelerar</button><button class="btn" data-act="atacc" data-k="-1" ${can?'':'disabled'}>Frenar</button><button class="btn" data-act="atroll" ${can?'':'disabled'}>Roll ⇄</button><button class="btn" data-act="atreset">Reiniciar</button></div>
    <div class="sub">Girar, acelerar o frenar cuestan 1 punto de empuje (y 1 de combustible)${over?'; ahora estás gastando sobreempuje':''}. Un caza no puede detenerse en seco: mantiene su velocidad.</div>
    <div class="btns last"><button class="btn pri" data-act="atgo">Confirmar movimiento (toda la escuadrilla) ▶</button></div>`;
  }else if(AT.phase==='fire'&&!AT.over){
    h+=`<div class="pk" style="margin-top:6px">${foes.map(x=>`<button class="btn sm ${x.id===AT.ui.tgt?'on':''}" data-act="atpick" data-id="${x.id}" ${atAlive(x)?'':'disabled'}>${esc(x.short)} ${x.si>0&&!x.fled?x.si+'/'+x.siMax:x.fled?'huyó':'destruido'}</button>`).join('')}</div>`;
    const t=AT.ui.tgt&&atEnt(AT.ui.tgt);
    if(t&&atAlive(t)){
      h+=`<div class="sub" style="margin-top:6px">Objetivo: <b class="e">${esc(t.name)}</b> a ${hdist(me,t)} hex.${t.kind==='ftr'||t.kind==='ds'?' · ataque por '+ARCN[ARCMAP[arcOf(relAng(t,t.f,me))]]:''}</div>${atBars(t)}`;
      me.wp.forEach((w,i)=>{const a=atBay(me,w,t),on=AT.ui.asg.has(i),other=AT.decl.some(d=>d.a===me.id&&d.w===i&&d.t!==t.id);
        h+=`<div class="wr ${a.ok?'':'dis'}"><input type="checkbox" data-act="attb" data-i="${i}" data-chg="1" ${on?'checked':''} ${a.ok?'':'disabled'}><div>${WPN[w.k].n}<span class="sub"> · ${AARC[w.arc]} · ${w.dmg} de daño · ${w.r.join('/')}${w.ammo!=null?`<span> · munición ${w.ammo}</span>`:''}${other?'<span> · asignada a otro objetivo</span>':''}</span></div><b>${a.ok?pct(P2(a.need)):''}<span class="sub">${a.ok?'':a.why}</span></b></div>`;});
      if(me.bombs>0){const ba=atBombAtk(me,t);
        for(let b=1;b<=me.bombs;b++){const on=AT.ui.asg.has('b'+b),other=AT.decl.some(d=>d.a===me.id&&d.bomb===b&&d.t!==t.id);
          h+=`<div class="wr ${ba.ok?'':'dis'}"><input type="checkbox" data-act="attb" data-i="b${b}" data-chg="1" ${on?'checked':''} ${ba.ok?'':'disabled'}><div>Bomba ${b}<span class="sub"> · 10 de daño${other?'<span> · asignada a otro objetivo</span>':''}</span></div><b>${ba.ok?pct(P2(ba.need)):''}<span class="sub">${ba.ok?'':ba.why}</span></b></div>`;}}
      h+=`<div class="btns"><button class="btn pri" data-act="atdecl">Fijar fuego</button></div>`;
    }else h+='<div class="sub" style="margin-top:6px">Toca un objetivo enemigo o elígelo de la lista.</div>';
    const asg=AT.decl.filter(d=>d.a===me.id).length;
    h+=`<div class="sub">Disparos de este caza con objetivo: ${asg}/${me.wp.filter(w=>w.ok).length}${me.bombs?' + bombas':''}</div><div class="btns last"><button class="btn" data-act="atauto">Fuego automático (todos)</button><button class="btn pri" data-act="atfire">Resolver fuego ▶</button></div>`;
  }
  const s_=$('#asheet');if(s_)s_.innerHTML=h;
}
Object.assign(ACT,{
  aerv(){aeroJobsModal();},
  aerhg(){TAB='ma';closeModal();hubView();},
  aernew(){if(!S||!S.ajobs)return;addDays(1);aeroJobGen();save();topBar();aeroJobsModal();},
  aeracc(d){S.aero=S.aero||[];const j=(S.ajobs.list||[]).find(x=>x.id==d.id);if(!j)return;
    const ok=S.aero.filter(aeroFlyable).sort((a,b)=>aeroCond(b)-aeroCond(a));AQ={jid:j.id,ids:ok.slice(0,Math.min(4,ok.length)).map(a=>a.id)};aeroSquadModal();},
  aerq(d){const id=+d.id,i=AQ.ids.indexOf(id);if(i>=0)AQ.ids.splice(i,1);else if(AQ.ids.length<4)AQ.ids.push(id);aeroSquadModal();},
  aergo(){if(!AQ||!AQ.ids.length)return;const jid=AQ.jid,ids=AQ.ids.slice();closeModal();atStart(jid,ids);},
  aerb(d){const m=AFT[d.k];S.aero=S.aero||[];S.apool=S.apool||[];if(!m||S.cb<m.c||S.aero.length>=aeroCap()||m.y>aeroYear())return toast('No puedes comprarlo: fondos o bahías insuficientes.');
    S.cb-=m.c;const pil=S.apool.length?S.apool.shift():aeroPilotNew();S.aero.push({id:newId(),key:d.k,pil,st:null,m:0});jlog(`Compras un ${m.n} por ${fmt(m.c)} C.`);save();hubView();},
  aerr(d){const a=S.aero.find(x=>x.id==d.id);if(!a)return;const c=aeroRepairCost(a);if(!c||S.cb<c)return;S.cb-=c;a.st=null;jlog(`Reparas un ${AFT[a.key].n} (${fmt(c)} C).`);save();hubView();},
  aers(d){const a=S.aero.find(x=>x.id==d.id);if(!a)return;S.cb+=Math.round(AFT[a.key].c*.5*Math.max(.4,aeroCond(a)));if(a.pil){S.apool=S.apool||[];S.apool.push(a.pil);}S.aero=S.aero.filter(x=>x!==a);save();hubView();},
  aerpc(d){const a=S.aero.find(x=>x.id==d.id),pc=pcW();if(!a||!pc)return;S.apool=S.apool||[];
    S.aero.forEach(z=>{if(z.pil&&z.pil.pc)z.pil=null;});   // solo puedes pilotar un caza a la vez
    if(a.pil&&!a.pil.pc)S.apool.push(a.pil);
    a.pil={id:pc.id,name:pc.name,g:pc.g,p:pc.p,w:0,k:0,m:0,pc:1};jlog(`Te pones a los mandos del ${AFT[a.key].n}.`);save();hubView();},
  aerpcx(d){const a=S.aero.find(x=>x.id==d.id);if(!a||!a.pil||!a.pil.pc)return;a.pil=null;save();hubView();},
  aerh(d){const a=S.aero.find(x=>x.id==d.id);if(!a||a.pil)return;S.apool=S.apool||[];
    if(S.apool.length)a.pil=S.apool.shift();else{if(S.cb<30000)return;S.cb-=30000;a.pil=aeroPilotNew();}save();hubView();},
  atsel(d){AT.ui.sel=+d.id;AT.ui.tgt=null;AT.ui.asg=new Set();atUI();atDraw();},
  atturn(d){atTurn(+d.d);atUI();atDraw();},
  atacc(d){atAccel(+d.k);atUI();atDraw();},
  atroll(){atRoll();atUI();atDraw();},
  atreset(){atReset();atUI();atDraw();},
  atgo(){atApplyMove();atUI();atDraw();atReport();},
  atpick(d){AT.ui.tgt=+d.id;const me=atSel();AT.ui.asg=new Set(AT.decl.filter(x=>x.a===me.id&&x.t===+d.id).map(x=>x.bomb?'b'+x.bomb:x.w));atUI();atDraw();},
  attb(d,el){const k=d.i,key=String(k).startsWith('b')?k:+k;if(el.checked)AT.ui.asg.add(key);else AT.ui.asg.delete(key);atUI();},
  atdecl(){const me=atSel(),t=AT.ui.tgt&&atEnt(AT.ui.tgt);if(!me||!t)return;
    AT.decl=AT.decl.filter(d=>!(d.a===me.id&&d.t===t.id));
    for(const k of AT.ui.asg){if(typeof k==='string'){const b=+k.slice(1);AT.decl=AT.decl.filter(d=>!(d.a===me.id&&d.bomb===b));AT.decl.push({a:me.id,bomb:b,t:t.id});}else{AT.decl=AT.decl.filter(d=>!(d.a===me.id&&d.w===k&&!d.bomb));AT.decl.push({a:me.id,w:k,t:t.id});}}
    atUI();atDraw();},
  atauto(){for(const x of atOwn().filter(atAlive))atAuto(x);const me=atSel();AT.ui.asg=new Set(AT.decl.filter(d=>d.a===me.id&&d.t===AT.ui.tgt).map(d=>d.bomb?'b'+d.bomb:d.w));atUI();atDraw();},
  atfire(){atFire();if(!atReport()&&!AT.over){AT.fired=false;AT.ev=[];atNewTurn();}atUI();atDraw();},
  atcont(){closeModal();if(AT.over)return atEnd(AT.over);
    if(AT.fired){AT.fired=false;AT.ev=[];atNewTurn();}atUI();atDraw();},
  atzin(){atZoom(1.25);},atzout(){atZoom(.8);},atctr(){atFit();atDraw();},
  atmenu(){modal(`<h3>Menú de la misión</h3>${LANGH()}<div class="btns"><button class="btn dan" data-act="atabort">Abortar misión (retirada, sin pago)</button><button class="btn" data-act="close">Seguir</button></div>`);},
  atabort(){closeModal();atEnd('retreat');},
  atdone(){closeModal();AT=null;B=null;TAB='ct';show();}
});
(function(){
  HOOK.on('view:market',h=>h+aeroMarket());
  HOOK.on('view:contracts',h=>h.replace('<h2>Contratos</h2>','<h2>Contratos</h2>'+aeroCard()));
})();

/* el protagonista al mando de un caza usa siempre sus habilidades actuales de la ficha */
{const _as=atStart;atStart=function(){try{const pc=pcW();if(pc)(S.aero||[]).forEach(a=>{if(a.pil&&a.pil.pc){a.pil.g=pc.g;a.pil.p=pc.p;a.pil.name=pc.name;}});}catch(e){}return _as.apply(this,arguments);};}
