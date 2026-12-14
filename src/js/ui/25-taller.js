/* ================= taller de diseño de mechs ================= */
let DV='list',DES=null;
const FREE={H:1,CT:2,LT:12,RT:12,LA:8,RA:8,LL:2,RL:2};
const ARK=[['H','Cabeza'],['CT','Torso central'],['CTr','TC atrás'],['LT','Torso izq.'],['LTr','TI atrás'],['RT','Torso der.'],['RTr','TD atrás'],['LA','Brazo izq.'],['RA','Brazo der.'],['LL','Pierna izq.'],['RL','Pierna der.']];
const CLANW=['CERSL','CERML','CERLL','CERPPC','CMPL','CLRM10','CLRM15','CLRM20','CSSRM2','CSSRM4','CSSRM6','CUAC10','CGAUSS','CLB10X'];
const ft=t=>(Math.round(t*10)/10).toString().replace('.',',');
const weaponList=clan=>Object.keys(WPN).filter(k=>!WPN[k].inf&&!WPN[k].ns&&(WPN[k].tech==='both'||(clan?WPN[k].tech==='clan':WPN[k].tech==='is')));
const eqList=clan=>Object.keys(EQ).filter(k=>eqOn(k)&&eqAvail(k,clan));
const maxWalk=t=>Math.min(12,Math.floor(400/t));
const ENG=[[10,.5],[60,2],[100,3],[150,5.5],[200,8.5],[250,12.5],[300,19],[350,32.5],[400,52.5]];
function engineTons(r){for(let i=1;i<ENG.length;i++){const a=ENG[i-1],b=ENG[i];if(r<=b[0])return Math.round((a[1]+(b[1]-a[1])*(r-a[0])/(b[0]-a[0]))*2)/2;}return 52.5;}
const armorSum=ar=>Object.values(ar).reduce((a,b)=>a+(+b||0),0);
function maxAr(D,k){const is=isOf(D.t),A=D.ar;if(k==='H')return 9;
  if(k==='CT')return 2*is.CT-(A.CTr||0);if(k==='CTr')return 2*is.CT-(A.CT||0);
  if(k==='LT')return 2*is.LT-(A.LTr||0);if(k==='LTr')return 2*is.LT-(A.LT||0);
  if(k==='RT')return 2*is.RT-(A.RTr||0);if(k==='RTr')return 2*is.RT-(A.RT||0);
  return 2*is[k];}
function fillArmor(D,p){const is=isOf(D.t);D.ar={H:Math.round(9*p)};
  for(const l of ['CT','LT','RT']){const m=2*is[l],r=Math.round(m*.25*p);D.ar[l+'r']=r;D.ar[l]=Math.max(0,Math.round(m*p)-r);}
  for(const l of ['LA','RA','LL','RL'])D.ar[l]=Math.round(2*is[l]*p);}
function clampArmor(D){for(let i=0;i<2;i++)for(const [k] of ARK)D.ar[k]=Math.min(D.ar[k]||0,maxAr(D,k));}
function dstats(D){
  const rat=D.t*D.w,eng0=engineTons(rat),eng=D.xl?Math.ceil(eng0)/2:eng0,gyro=Math.ceil(rat/100),cock=3,struct=D.es?Math.ceil(D.t/10)/2:Math.ceil(D.t/10*2)/2;
  const hsx=Math.max(0,D.hs-10),jj=D.j*(D.t<=55?.5:D.t<=85?1:2);
  const apt=D.ff?(D.clan?19.2:17.92):16,arP=armorSum(D.ar),arT=Math.ceil(arP/apt*2)/2;
  let wep=0,heat=0,wc=0;D.wp.forEach(([k])=>{wep+=WPN[k].tn;heat+=WPN[k].heat*(WPN[k].ultra?2:1);wc+=WPN[k].c;});
  let amm=0;D.am.forEach(([k,l,t])=>{amm+=t;wc+=t*WPN[k].at;});
  let eqT=0;(D.eq||[]).forEach(([k])=>{eqT+=eqVal(k,'t',D.clan,D.t,rat,dfTons(D));wc+=eqVal(k,'c',D.clan,D.t,rat,dfTons(D));});
  const tot=eng+gyro+cock+struct+hsx+jj+arT+wep+amm+eqT;
  const used={};LOCS.forEach(l=>used[l]=0);D.wp.forEach(([k,l])=>used[l]+=WPN[k].sl);D.am.forEach(([k,l,t])=>used[l]+=t);(D.eq||[]).forEach(([k,l])=>used[l]+=eqVal(k,'sl',D.clan,D.t,rat,dfTons(D)));
  if(D.xl){const es=D.clan?2:3;used.LT+=es;used.RT+=es;}
  const hsSl=Math.max(0,D.hs-Math.floor(rat/25))*(D.dh||D.clan?slDHS(D.clan):1),fl=(D.es?slEndo(D.clan):0)+(D.ff?slFerro(D.clan):0)+hsSl+D.j,slfree=LOCS.reduce((a,l)=>a+FREE[l]-used[l],0);
  const base=D.t*400+200000+gyro*300000+(D.xl?2:1)*5000*rat*D.t/75+D.hs*(D.dh?6000:2000)+arT*(D.ff?20000:10000)+D.j*D.j*D.t*200+(D.es?D.t*1500:0);
  const cost=Math.round((base+wc)*(1+D.t/100)/1000)*1000;
  const errs=[];
  if(tot>D.t+1e-9)errs.push('Sobrepeso de '+ft(tot-D.t)+' t');
  if(D.w>maxWalk(D.t))errs.push('Motor demasiado grande');
  if(D.hs<10)errs.push('Mínimo 10 disipadores');
  LOCS.forEach(l=>{if(used[l]>FREE[l])errs.push('Sin ranuras en '+LS[l]);});
  if(slfree<fl)errs.push('Faltan '+(fl-slfree)+' ranuras para estructura, blindaje, disipadores y propulsores');
  (D.eq||[]).forEach(([k,l])=>{if(!D.clan&&EQ[k].loc&&EQ[k].loc.is==='torso'&&!['CT','LT','RT'].includes(l))errs.push(EQ[k].n+': solo en torsos');});
  for(const [k] of ARK)if((D.ar[k]||0)>maxAr(D,k))errs.push('Blindaje excesivo en '+k);
  if(!String(D.n).trim())errs.push('Falta el nombre');
  return {rat,eng,gyro,cock,struct,hsx,jj,arT,arP,wep,amm,eqT,fl,slfree,tot,used,heat,cost,errs,diss:D.hs*(D.dh||D.clan?2:1)};
}
function emptyDesign(){const D={skin:'',id:null,n:'Mi mech',v:'CUS-1',clan:false,t:50,w:4,j:0,hs:10,dh:false,ff:false,xl:false,es:false,ar:{},wp:[],am:[],eq:[]};fillArmor(D,.7);return D;}
function designFrom(key){const d=MECHS[key];return {skin:(typeof MODEL_MAP==='object'&&(MODEL_MAP.mechs||{})[key])||'',id:null,n:d.n+' mod.',v:'CUS-1',clan:!!d.clan,t:d.t,w:d.w,j:d.j,hs:d.hs,dh:!!d.dh||!!d.clan,ff:false,xl:['XL','CX'].includes(engOf(d)),es:false,ar:{...freshState(key).ar},wp:d.wp.map(x=>[...x]),am:d.am.map(x=>[...x]),eq:(d.eq||[]).map(x=>[...x])};}
function regCustoms(){if(!S)return;(S.customs||[]).forEach(c=>{MECHS['C'+c.id]={...c,custom:true};});}
function dRender(){const v=$('#view'),st=v.scrollTop;TAB='ta';hubView();v.scrollTop=st;}
function viewWorkshop(){
  if(DV==='edit'&&DES)return designEditor();
  const cats=Object.keys(MECHS).filter(k=>!MECHS[k].custom&&mechAvail(k)&&(dkey()>=305101||!MECHS[k].clan)).sort((a,b)=>MECHS[a].n.localeCompare(MECHS[b].n)||MECHS[a].v.localeCompare(MECHS[b].v));
  const list=(S.customs||[]).map(c=>{const key='C'+c.id,used=S.mechs.filter(m=>m.key===key).length;
    const wsm={};c.wp.forEach(([w])=>wsm[w]=(wsm[w]||0)+1);const ws=Object.entries(wsm).map(([w,n])=>(n>1?n+'× ':'')+WPN[w].n).join(', ')||'sin armas';
    return `<div class="card"><div class="rowh"><div><h3>${esc(c.n)} <small>${esc(c.v)}</small></h3><div class="sub">${c.t} t · mov ${c.w}/${Math.ceil(c.w*1.5)}${c.j?'/'+c.j:''} · ${c.clan?'Clan':'Esfera Interior'} · ${used} fabricado(s)</div></div><b>${fmt(c.c)} C</b></div>${(()=>{const q=buildQuote('C'+c.id);return q.saved>0?`<div class="sub ok"><span>Con piezas del almacén:</span> <b>${fmt(q.cost)} C</b> (−${fmt(q.saved)} C)</div>`:'';})()}
    <div class="sub">${ws}</div>${typeof MODEL_MAP==='object'&&MODEL_MAP.skins?`<label class="sub">Aspecto 3D <select data-act="dskin" data-id="${c.id}" data-chg="1"><option value="">Sin modelo (cajas)</option>${MODEL_MAP.skins.map(k=>`<option value="${esc(k.f)}" ${c.skin===k.f?'selected':''}>${esc(k.n)}</option>`).join('')}</select></label>`:''}<div class="btns"><button class="btn pri sm" data-act="dbuild" data-id="${c.id}">Fabricar (${Math.max(3,Math.ceil(c.t/10))} d)</button><button class="btn sm" data-act="dedit" data-id="${c.id}">Editar</button><button class="btn sm dan" data-act="ddel" data-id="${c.id}">Eliminar</button></div></div>`;}).join('');
  return `<h2>Taller</h2><p class="sub">Diseña tus propios mechs: chasis, motor, blindaje, disipadores y armas, con las reglas de peso y de ranuras. Fabricarlos cuesta C-bills y unos días.</p>
  ${typeof liveryCard==='function'?liveryCard():''}
  <div class="card"><h3>Nuevo diseño</h3><label class="l">Partir de <select id="dbase"><option value="">Chasis vacío</option>${cats.map(k=>`<option value="${k}">${esc(MECHS[k].n)} ${esc(MECHS[k].v)} (${MECHS[k].t} t)${MECHS[k].clan?' · Clan':''}</option>`).join('')}</select></label>
  <div class="btns"><button class="btn pri" data-act="dnew">Crear diseño</button></div></div>${list||'<div class="card sub">Aún no has guardado ningún diseño.</div>'}`;
}
function designEditor(){
  const D=DES,st=dstats(D),is=isOf(D.t),mw=maxWalk(D.t),wl=weaponList(D.clan);
  const opts=(arr,cur,f)=>arr.map(v=>`<option value="${v}" ${v==cur?'selected':''}>${f?f(v):v}</option>`).join('');
  const tons=Object.keys(IS_TAB).map(Number).filter(x=>x<=100),ws=Array.from({length:mw},(_,i)=>i+1),js=Array.from({length:D.w+1},(_,i)=>i),hss=Array.from({length:31},(_,i)=>i+10);
  const left=l=>FREE[l]-st.used[l];
  const ammoKeys=[...new Set([...D.wp.map(x=>x[0]).filter(k=>WPN[k].am),...((D.eq||[]).some(x=>x[0]==='AMS')?[D.clan?'CAMS':'AMS']:[])])];
  const ch=(f,v)=>`data-act="dset" data-f="${f}" data-chg="1"`;
  const W=(lbl,v)=>`<tr><td>${lbl}</td><td style="text-align:right">${ft(v)} t</td></tr>`;
  return `<h2>${D.id?'Editar diseño':'Nuevo diseño'}</h2>
  <div class="stickyt"><div class="rowh"><div><b class="${st.tot>D.t?'bad':'ok'}">${ft(st.tot)} / ${D.t} t</b> <span class="sub">(${ft(D.t-st.tot)} libres)</span><div class="sub">Coste ${fmt(st.cost)} C · mov ${D.w}/${Math.ceil(D.w*1.5)}${D.j?'/'+D.j:''} · calor ${st.heat} / disipa ${st.diss}</div></div><button class="btn pri" data-act="dsave" ${st.errs.length?'disabled':''}>Guardar</button></div>${st.errs.length?`<div class="sub bad">${st.errs.join(' · ')}</div>`:''}</div>
  <div class="card"><h3>Chasis</h3><div class="dgrid">
   <label>Nombre<input type="text" maxlength="20" value="${esc(D.n)}" ${ch('n')}></label>
   <label>Variante<input type="text" maxlength="10" value="${esc(D.v)}" ${ch('v')}></label>
   <label>Tecnología<select ${ch('clan')}><option value="0">Esfera Interior</option>${dkey()>=305101?`<option value="1" ${D.clan?'selected':''}>Clan</option>`:''}</select></label>
   <label>Tonelaje<select ${ch('t')}>${opts(tons,D.t,v=>v+' t')}</select></label>
   <label>Movimiento (andar)<select ${ch('w')}>${opts(ws,D.w)}</select></label>
   <label>Salto<select ${ch('j')}>${opts(js,D.j)}</select></label>
   <label>Disipadores<select ${ch('hs')}>${opts(hss,D.hs)}</select></label>
   ${typeof MODEL_MAP==='object'&&MODEL_MAP.skins?`<label>Aspecto 3D<select ${ch('skin')}><option value="">Sin modelo (cajas)</option>${MODEL_MAP.skins.map(k=>`<option value="${esc(k.f)}" ${D.skin===k.f?'selected':''}>${esc(k.n)}</option>`).join('')}</select></label>`:''}
   <label class="ck"><input type="checkbox" ${ch('dh')} ${D.dh||D.clan?'checked':''} ${D.clan?'disabled':''}>Disipadores dobles</label>
   <label class="ck"><input type="checkbox" ${ch('ff')} ${D.ff?'checked':''}>Blindaje ferro-fibroso (${slFerro(D.clan)} ranuras)</label>
   <label class="ck"><input type="checkbox" ${ch('xl')} ${D.xl?'checked':''}>Motor XL (${D.clan?'2':'3'}+${D.clan?'2':'3'} ranuras en los torsos)</label>
   <label class="ck"><input type="checkbox" ${ch('es')} ${D.es?'checked':''}>Estructura de endo-acero (${slEndo(D.clan)} ranuras)</label></div></div>
  <div class="card"><h3>Peso</h3><table>${W('Estructura interna',st.struct)}${W('Motor (rating '+st.rat+')',st.eng)}${W('Giroscopio',st.gyro)}${W('Cabina',st.cock)}${W('Disipadores extra ('+st.hsx+')',st.hsx)}${W('Propulsores de salto',st.jj)}${W('Blindaje ('+st.arP+' pts)',st.arT)}${W('Armas',st.wep)}${W('Munición',st.amm)}${st.eqT?W('Equipo',st.eqT):''}<tr><th>Total</th><th style="text-align:right">${ft(st.tot)} t</th></tr></table></div>
  <div class="card"><h3>Blindaje</h3><div class="btns" style="margin:0 0 8px"><button class="btn sm" data-act="afill" data-p="1">Máximo</button><button class="btn sm" data-act="afill" data-p=".75">75 %</button><button class="btn sm" data-act="afill" data-p=".5">50 %</button><button class="btn sm" data-act="afill" data-p="0">Vaciar</button></div>
   <div class="agrid">${ARK.map(([k,lab])=>`<label>${lab}${k.length<3&&k!=='H'?` <span class="sub">(E ${is[k]})</span>`:''}<input type="number" inputmode="numeric" min="0" max="${maxAr(D,k)}" value="${D.ar[k]||0}" data-act="aset" data-k="${k}" data-chg="1"></label>`).join('')}</div></div>
  <div class="card"><h3>Armas</h3><div class="rowc" style="margin-bottom:8px">${LOCS.map(l=>`<span class="chip ${left(l)<0?'bad':''}">${LS[l]} ${st.used[l]}/${FREE[l]}</span>`).join('')}</div>
   ${D.wp.map(([k,l],i)=>`<div class="wr"><span></span><div>${WPN[k].n} <span class="sub">· ${LOCN[l]} · ${WPN[k].tn} t · ${WPN[k].sl} ranuras · calor ${WPN[k].heat*(WPN[k].ultra?2:1)}</span></div><button class="btn sm dan" data-act="dwdel" data-i="${i}">✕</button></div>`).join('')||'<div class="sub">Sin armas.</div>'}
   <div class="rowc" style="margin-top:10px"><select id="dw">${wl.map(k=>`<option value="${k}">${WPN[k].n} · ${WPN[k].tn} t · ${WPN[k].sl} r.</option>`).join('')}</select><select id="dl">${LOCS.map(l=>`<option value="${l}">${LOCN[l]} (${left(l)} libres)</option>`).join('')}</select><button class="btn sm pri" data-act="dwadd">Añadir</button></div></div>
  ${eqList(D.clan).length?`<div class="card"><h3>Equipo</h3>${(D.eq||[]).map(([k,l],i)=>`<div class="wr"><span></span><div>${EQ[k].n} <span class="sub">· ${LOCN[l]} · ${ft(eqVal(k,'t',D.clan,D.t,st.rat,dfTons(D)))} t · ${eqVal(k,'sl',D.clan,D.t,st.rat,dfTons(D))} ranuras</span></div><button class="btn sm dan" data-act="deldel" data-i="${i}">✕</button></div>`).join('')||'<div class="sub">Sin equipo.</div>'}
   <div class="rowc" style="margin-top:10px"><select id="de">${eqList(D.clan).map(k=>`<option value="${k}">${EQ[k].n} · ${ft(eqVal(k,'t',D.clan,D.t,st.rat,dfTons(D)))} t · ${eqVal(k,'sl',D.clan,D.t,st.rat,dfTons(D))} r.</option>`).join('')}</select><select id="del">${LOCS.map(l=>`<option value="${l}">${LOCN[l]} (${left(l)} libres)</option>`).join('')}</select><button class="btn sm pri" data-act="deadd">Añadir</button></div></div>`:''}
  <div class="card"><h3>Munición</h3>${D.am.map(([k,l,t],i)=>`<div class="wr"><span></span><div>${WPN[k].n} <span class="sub">· ${LOCN[l]} · ${t} t (${t*WPN[k].am} disparos)</span></div><button class="btn sm dan" data-act="dadel" data-i="${i}">−1 t</button></div>`).join('')||'<div class="sub">Sin munición.</div>'}
   ${ammoKeys.length?`<div class="rowc" style="margin-top:10px"><select id="da">${ammoKeys.map(k=>`<option value="${k}">${WPN[k].n}</option>`).join('')}</select><select id="dal">${LOCS.map(l=>`<option value="${l}">${LOCN[l]} (${left(l)} libres)</option>`).join('')}</select><button class="btn sm pri" data-act="daadd">+1 t</button></div>`:'<div class="sub" style="margin-top:6px">Añade un arma con munición para poder cargarla.</div>'}</div>
  <div class="btns"><button class="btn" data-act="dcancel">Volver al taller</button></div>`;
}
Object.assign(ACT,{
  dnew(){const b=($('#dbase')||{}).value;DES=b?designFrom(b):emptyDesign();DV='edit';dRender();},
  dedit(d){const c=S.customs.find(x=>x.id==d.id);DES={skin:c.skin||'',id:c.id,n:c.n,v:c.v,clan:c.clan,t:c.t,w:c.w,j:c.j,hs:c.hs,dh:!!c.dh,ff:!!c.ff,xl:!!c.xl,es:!!c.es,ar:{...c.ar},wp:c.wp.map(x=>[...x]),am:c.am.map(x=>[...x]),eq:(c.eq||[]).map(x=>[...x])};DV='edit';dRender();},
  dskin(d,el){const c=S.customs.find(x=>x.id==d.id);if(!c)return;c.skin=el.value;const m=MECHS['C'+c.id];if(m)m.skin=c.skin;save();if(typeof MD3==='object')MD3.redraw();toast('Aspecto 3D actualizado: '+c.n+' (también en los mechs ya fabricados).');},
  dcancel(){DV='list';DES=null;dRender();},
  dset(d,el){const f=d.f,D=DES;let v=el.type==='checkbox'?el.checked:el.value;
    if(f==='clan'){D.clan=v==='1';if(D.clan)D.dh=true;const ok=weaponList(D.clan);D.wp=D.wp.filter(([k])=>ok.includes(k));D.am=D.am.filter(([k])=>ok.includes(k));D.eq=(D.eq||[]).filter(([k])=>eqAvail(k,D.clan));}
    else if(f==='t'){D.t=+v;D.w=Math.min(D.w,maxWalk(D.t));D.j=Math.min(D.j,D.w);clampArmor(D);}
    else if(f==='w'){D.w=+v;D.j=Math.min(D.j,D.w);}
    else if(f==='j'||f==='hs')D[f]=+v;
    else D[f]=v;
    dRender();},
  aset(d,el){const D=DES;D.ar[d.k]=clamp(parseInt(el.value)||0,0,maxAr(D,d.k));dRender();},
  afill(d){fillArmor(DES,+d.p);dRender();},
  dwadd(){const D=DES,k=$('#dw').value,l=$('#dl').value,st=dstats(D);if(st.used[l]+WPN[k].sl>FREE[l])return toast('No caben '+WPN[k].sl+' ranuras en '+LOCN[l]+'.');D.wp.push([k,l]);dRender();},
  dwdel(d){DES.wp.splice(+d.i,1);dRender();},
  daadd(){const D=DES,k=$('#da').value,l=$('#dal').value,st=dstats(D);if(st.used[l]+1>FREE[l])return toast('No quedan ranuras libres en '+LOCN[l]+'.');
    const b=D.am.find(x=>x[0]===k&&x[1]===l);if(b)b[2]++;else D.am.push([k,l,1]);dRender();},
  deadd(){const D=DES,k=$('#de').value,l=$('#del').value,st=dstats(D),n=eqVal(k,'sl',D.clan,D.t,st.rat,dfTons(D));if(st.used[l]+n>FREE[l])return toast('No caben '+n+' ranuras en '+LOCN[l]+'.');
    if(EQ[k].loc==='legs'&&!['LL','RL'].includes(l))return toast(EQ[k].n+': solo en las piernas.');
    if(!D.clan&&EQ[k].loc&&EQ[k].loc.is==='torso'&&!['CT','LT','RT'].includes(l))return toast(EQ[k].n+': la Esfera Interior solo puede montarlo en los torsos.');
    D.eq=D.eq||[];if(EQ[k].nocrit&&D.eq.some(x=>x[0]===k&&x[1]===l))return toast('Ya hay uno en esa ubicación.');D.eq.push([k,l]);dRender();},
  deldel(d){DES.eq.splice(+d.i,1);dRender();},
  dadel(d){const b=DES.am[+d.i];b[2]--;if(b[2]<=0)DES.am.splice(+d.i,1);dRender();},
  dsave(){const D=DES,st=dstats(D);if(st.errs.length)return;
    S.customs=S.customs||[];let rec;const used=D.id&&S.mechs.some(m=>m.key==='C'+D.id);
    const old=D.id&&S.customs.find(c=>c.id===D.id);
    if(used&&old&&old.skin!==(D.skin||'')){const sig=o=>JSON.stringify([o.n,o.v,o.clan,o.t,o.w,o.j,o.hs,!!o.dh,!!o.ff,!!o.xl,!!o.es,o.ar,o.wp,o.am,o.eq||[]]);
      if(sig(old)===sig({...D,dh:D.dh||D.clan})){old.skin=D.skin||'';regCustoms();DV='list';DES=null;save();dRender();return toast('Aspecto 3D actualizado en el diseño y en los mechs ya fabricados.');}}
    if(D.id&&!used){rec=S.customs.find(c=>c.id===D.id);delete LC['C'+D.id];}else{rec={id:newId()};S.customs.push(rec);}
    Object.assign(rec,{skin:D.skin||'',n:String(D.n).trim(),v:String(D.v).trim()||'CUS',clan:D.clan,t:D.t,w:D.w,j:D.j,hs:D.hs,dh:D.dh||D.clan,ff:D.ff,xl:!!D.xl,es:!!D.es,en:D.xl?(D.clan?'CX':'XL'):(D.clan?'ST':''),ar:{...D.ar},wp:D.wp.map(x=>[...x]),am:D.am.map(x=>[...x]),eq:(D.eq||[]).map(x=>[...x]),c:st.cost,af:st.arP});
    regCustoms();DV='list';DES=null;save();dRender();
    if(used)toast('Ya hay mechs fabricados con la versión anterior; se ha guardado como un diseño nuevo.');},
  dbuild(d){const c=S.customs.find(x=>x.id==d.id),key='C'+c.id,stk=whStock(),q=buildPlan(key,stk);if(q.cost>S.cb)return toast('Fondos insuficientes.');
    const w=wh();w.arm=stk.arm;w.isp=stk.isp;w.loc=stk.loc;w.wep=stk.wep;w.cmp=stk.cmp;S.cb-=q.cost;S.mechs.push(mkMech(key));const days=Math.max(3,Math.ceil(c.t/10));addDays(days);jlog(`Fabricas un ${c.n} ${c.v} (${days} días).`);save();dRender();},
  ddel(d){const key='C'+d.id;if(S.mechs.some(m=>m.key===key))return toast('Hay mechs fabricados con este diseño.');
    S.customs=S.customs.filter(c=>c.id!=d.id);delete MECHS[key];delete LC[key];save();dRender();}
});

