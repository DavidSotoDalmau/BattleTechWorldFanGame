/* ================= almacén de la nave: piezas y chasis recuperados ================= */
const CMPN={eng:'Motor',gyro:'Giroscopio',sens:'Sensores',cock:'Cabina',life:'Soporte vital'};
const mkWh=()=>({arm:0,isp:0,loc:0,ieq:0,wep:{},cmp:{},hulks:[]});
const wh=()=>{if(!S.wh)S.wh=mkWh();return S.wh;};
const whStock=()=>{const w=wh();return {arm:w.arm,isp:w.isp,loc:w.loc,ieq:w.ieq||0,wep:{...w.wep},cmp:{...w.cmp}};};
const stSum=o=>Object.values(o||{}).reduce((a,v)=>a+(+v||0),0);
const mechLabel=k=>MECHS[k].n+' '+MECHS[k].v;
function stCond(st,key){const f=freshState(key);let a=0,b=0;for(const l of LOCS){a+=Math.max(0,st.is[l]||0);b+=f.is[l];}return b?a/b:0;}
const whUsed=()=>{const w=wh();return Math.ceil((w.ieq||0)/20)+Math.ceil(w.arm/150)+Math.ceil(w.isp/80)+w.loc+stSum(w.wep)/2+Object.values(w.cmp).reduce((a,v)=>a+v,0)+w.hulks.reduce((a,h)=>a+Math.ceil(MECHS[h.key].t/25),0);};
const whCap=()=>10+3*fleetBays();
const whUsedN=()=>Math.ceil(whUsed());
function partVal(w){return (w.ieq||0)*3000+w.arm*120+w.isp*500+w.loc*50000+Object.entries(w.wep).reduce((a,[k,n])=>a+n*WPN[k].c/WPN[k].sl,0)+Object.entries(w.cmp).reduce((a,[k,n])=>a+n*(CRITC[k]||0),0);}
/* piezas aprovechables de un chasis dañado; pct = calidad de la recuperación (0-100) */
function salvageParts(st,key,pct){
  const f=clamp(pct/100,.2,1),d=MECHS[key],out={arm:0,isp:0,loc:0,ieq:0,wep:{},cmp:{}};
  out.arm=Math.floor(stSum(st.ar)*f*.7);out.isp=Math.floor(stSum(st.is)*f*.4);
  for(const l of LOCS){if(l==='CT'||l==='H'||st.gone[l]||(st.is[l]||0)<=0)continue;if(Math.random()<.3*f+.1)out.loc++;}
  const lay=layout(key),seen=new Set(),bad=new Set();
  for(const l of LOCS)(lay[l]||[]).forEach((it,sl)=>{if(it&&it.t==='w'){if(st.gone[l]||(st.crit[l]||[]).includes(sl))bad.add(it.i);else seen.add(it.i);}});
  seen.forEach(i=>{if(!bad.has(i)&&Math.random()<f*.8){const k=d.wp[i][0];out.wep[k]=(out.wep[k]||0)+1;}});
  if(!st.gone.CT)for(const [k,p] of [['eng',.35],['gyro',.3],['sens',.3],['cock',.25],['life',.25]])if(Math.random()<p*f)out.cmp[k]=(out.cmp[k]||0)+1;
  return out;
}
const partsText=p=>{const t=[];if(p.ieq)t.push(p.ieq+' juegos de equipo de infantería');if(p.arm)t.push(p.arm+' pts de blindaje');if(p.isp)t.push(p.isp+' de estructura');if(p.loc)t.push(p.loc+' sección(es) de chasis');
  for(const [k,n] of Object.entries(p.wep))t.push(n+' × '+WPN[k].n);for(const [k,n] of Object.entries(p.cmp))t.push(n+' × '+CMPN[k]);return t.join(', ');};
const partsHTML=p=>{const t=[];if(p.ieq)t.push(`<span>${p.ieq} juegos de equipo de infantería</span>`);if(p.arm)t.push(`<span>${p.arm} pts de blindaje</span>`);if(p.isp)t.push(`<span>${p.isp} de estructura</span>`);if(p.loc)t.push(`<span>${p.loc} sección(es) de chasis</span>`);
  for(const [k,n] of Object.entries(p.wep))t.push(`${n} × <span>${WPN[k].n}</span>`);for(const [k,n] of Object.entries(p.cmp))t.push(`${n} × <span>${CMPN[k]}</span>`);return t.join(', ');};
/* añade piezas al almacén; lo que no cabe se vende al 40 % */
function whAdd(p){
  const w=wh();w.arm+=p.arm;w.isp+=p.isp;w.loc+=p.loc;w.ieq=(w.ieq||0)+(p.ieq||0);for(const [k,n] of Object.entries(p.wep))w.wep[k]=(w.wep[k]||0)+n;for(const [k,n] of Object.entries(p.cmp))w.cmp[k]=(w.cmp[k]||0)+n;
  return whTrim();
}
function whTrim(){
  const w=wh();let sold=0,g=0;
  while(whUsed()>whCap()&&g++<400){
    if((w.ieq||0)>0){const q=Math.min(w.ieq,Math.max(10,Math.ceil(whUsed()-whCap())*20));w.ieq-=q;sold+=q*3000*.4;}
    else if(w.arm>0){const q=Math.min(w.arm,Math.max(60,Math.ceil(whUsed()-whCap())*150));w.arm-=q;sold+=q*120*.4;}
    else if(w.isp>0){const q=Math.min(w.isp,Math.max(30,Math.ceil(whUsed()-whCap())*80));w.isp-=q;sold+=q*500*.4;}
    else{const wk=Object.keys(w.wep).find(k=>w.wep[k]>0);if(wk){w.wep[wk]--;sold+=WPN[wk].c/WPN[wk].sl*.4;continue;}
      const ck=Object.keys(w.cmp).find(k=>w.cmp[k]>0);if(ck){w.cmp[ck]--;sold+=(CRITC[ck]||0)*.4;continue;}
      if(w.loc>0){w.loc--;sold+=50000*.4;continue;}break;}
  }
  sold=Math.round(sold);if(sold){S.cb+=sold;}return sold;
}
/* reparación: usa primero lo que haya en el almacén */
function repairPlan(m,stk){
  const d=MECHS[m.key],f=freshState(m.key),st=m.st,use={arm:0,isp:0,loc:0,wep:{},cmp:{}};let ar=0,is=0,crits=0,gone=0,cost=0,saved=0;
  for(const l of LOCS){ar+=f.ar[l]-st.ar[l]+((f.ar[l+'r']||0)-(st.ar[l+'r']||0));is+=f.is[l]-st.is[l];if(st.gone[l])gone++;
    const L=layout(m.key)[l];for(const s of st.crit[l]||[]){crits++;const it=L[s];
      if(it.t==='w'){const wk=d.wp[it.i][0],c=WPN[wk].c/WPN[wk].sl;if((stk.wep[wk]||0)>0){stk.wep[wk]--;use.wep[wk]=(use.wep[wk]||0)+1;saved+=c;}else cost+=c;}
      else if(it.t==='a'){}
      else{const c=CRITC[it.t]||0;if((stk.cmp[it.t]||0)>0){stk.cmp[it.t]--;use.cmp[it.t]=(use.cmp[it.t]||0)+1;saved+=c;}else cost+=c;}}}
  d.am.forEach(([k,,t],i)=>{const miss=t*WPN[k].am-st.ammo[i];cost+=Math.max(0,miss)*WPN[k].at/WPN[k].am;});
  const ua=Math.min(ar,stk.arm),ui=Math.min(is,stk.isp),ul=Math.min(gone,stk.loc);stk.arm-=ua;stk.isp-=ui;stk.loc-=ul;use.arm=ua;use.isp=ui;use.loc=ul;
  cost+=(ar-ua)*120+(is-ui)*500+(gone-ul)*50000;saved+=ua*120+ui*500+ul*50000;
  if(m.wreck){cost+=Math.round(d.c*.08);}
  const work=ar+3*is+15*crits+60*gone+(m.wreck?40:0),miss=d.am.some(([k,,t],i)=>st.ammo[i]<t*WPN[k].am),disc=techDisc();
  return {cost:Math.round(cost*disc),saved:Math.round(saved*disc),use,work:work+(miss?5:0),days:work||miss?Math.max(1,Math.ceil((work+5)/(Math.max(1,S.techs)*80))):0};
}
function repairQuote(m){return repairPlan(m,whStock());}
function doRepair(ids){
  const ms=S.mechs.filter(m=>ids.includes(m.id)),stk=whStock(),qs=ms.map(m=>repairPlan(m,stk)),cost=qs.reduce((a,q)=>a+q.cost,0),work=qs.reduce((a,q)=>a+q.work,0),saved=qs.reduce((a,q)=>a+q.saved,0);
  if(!S.techs){toast('Necesitas al menos un técnico.');return;}
  if(cost>S.cb){toast('Fondos insuficientes.');return;}
  if(!work)return;
  const w=wh();w.arm=stk.arm;w.isp=stk.isp;w.loc=stk.loc;w.wep=stk.wep;w.cmp=stk.cmp;
  S.cb-=cost;ms.forEach(m=>{m.st=freshState(m.key);m.wreck=false;});const days=Math.max(1,Math.ceil(work/(S.techs*80)));addDays(days);
  jlog(`Reparaciones: ${ms.length} mech(s), ${fmt(cost)} C y ${days} día(s)${saved?' (el almacén aporta '+fmt(saved)+' C en piezas)':''}.`);save();show();
}
/* chasis (hulks) */
const hulkQuote=h=>({cost:Math.round(MECHS[h.key].c*.05),days:Math.max(2,Math.ceil(MECHS[h.key].t/15))});
function hulkRestore(id){
  const w=wh(),h=w.hulks.find(x=>x.id==id);if(!h)return;const q=hulkQuote(h);
  if(!S.techs)return toast('Necesitas al menos un técnico.');if(q.cost>S.cb)return toast('Fondos insuficientes.');
  S.cb-=q.cost;w.hulks=w.hulks.filter(x=>x!==h);S.mechs.push({id:newId(),key:h.key,pilot:null,sys:S.loc,st:h.st});addDays(q.days);
  jlog(`Restauras el chasis de un ${mechLabel(h.key)} (${fmt(q.cost)} C, ${q.days} días).`);save();show();whModal();
}
function hulkScrap(id){
  const w=wh(),h=w.hulks.find(x=>x.id==id);if(!h)return;w.hulks=w.hulks.filter(x=>x!==h);
  const p=salvageParts(h.st,h.key,85),sold=whAdd(p);jlog(`Desguazas un ${mechLabel(h.key)}: ${partsText(p)||'sin piezas útiles'}.`);save();whModal();
}
function hulkMerge(a,b){
  const w=wh(),A=w.hulks.find(x=>x.id==a),B2=w.hulks.find(x=>x.id==b);if(!A||!B2||A===B2||A.key!==B2.key)return;
  const st={ar:{},is:{},gone:{},crit:{},ammo:A.st.ammo.map((v,i)=>Math.max(v,B2.st.ammo[i]||0))};
  for(const k of Object.keys(A.st.ar))st.ar[k]=Math.max(A.st.ar[k],B2.st.ar[k]||0);
  for(const l of LOCS){const sa=A.st,sb=B2.st;let src;
    if(!!sa.gone[l]!==!!sb.gone[l])src=sa.gone[l]?sb:sa;else src=((sa.is[l]||0)+(sa.ar[l]||0))>=((sb.is[l]||0)+(sb.ar[l]||0))?sa:sb;
    st.is[l]=src.is[l];if(src.gone[l])st.gone[l]=true;if(src.crit[l])st.crit[l]=[...src.crit[l]];}
  A.st=st;w.hulks=w.hulks.filter(x=>x!==B2);jlog(`Fusionas dos chasis de ${mechLabel(A.key)}: queda al ${Math.round(stCond(st,A.key)*100)} % de estructura.`);save();whModal();
}
function whSellParts(){
  const w=wh(),v=Math.round(partVal(w)*.4);if(!v)return;S.cb+=v;w.arm=0;w.isp=0;w.loc=0;w.ieq=0;w.wep={};w.cmp={};jlog(`Vendes las piezas del almacén por ${fmt(v)} C.`);save();topBar();whModal();
}
/* captura de un enemigo destruido: chasis entero, chasis en mal estado o solo piezas */
function salvageEnemy(u,pct,lines){
  const st={ar:u.ar,is:u.is,gone:u.gone,crit:u.crit,ammo:u.ammo},intact=!u.gone.CT&&!u.gone.H,cond=stCond(st,u.key),nm=esc(uname(u));
  if(intact&&Math.random()*100<pct+20){
    if(cond>=.6){S.mechs.push({id:newId(),key:u.key,pilot:null,sys:S.loc,st});lines.push(`Recuperado: ${nm} (dañado).`);return null;}
    wh().hulks.push({id:newId(),key:u.key,st});lines.push(`Chasis recuperado: ${nm} al ${Math.round(cond*100)} % de estructura. Va al almacén.`);return null;}
  return salvageParts(st,u.key,pct);
}

/* vehículos e infantería enemigos */
function vehCond(u){const d=u.d;let c=0,m=0;for(const k of Object.keys(d.ar)){c+=Math.max(0,u.ar[k]||0);m+=d.ar[k];}for(const k of Object.keys(d.is)){c+=Math.max(0,u.is[k]||0)*2;m+=d.is[k]*2;}return m?clamp(c/m,0,1):0;}
function salvageVeh(u,pct,lines){
  const d=u.d,f=clamp(pct/100,.2,1),cond=vehCond(u),nm=esc(uname(u));
  if(!d.fix&&cond>=.5&&S.sup.length<supCap()&&Math.random()*100<pct){S.sup.push({id:newId(),key:u.key,kind:'veh',sys:S.loc,st:{ar:u.ar,is:u.is,gone:u.gone,crit:u.crit,ammo:u.ammo},m:0});lines.push(`Vehículo capturado: ${nm}.`);return null;}
  const out={arm:Math.floor(stSum(u.ar)*f*.5),isp:Math.floor(stSum(u.is)*f*.3),loc:0,ieq:0,wep:{},cmp:{}};
  d.wp.forEach(([k],i)=>{if(!(u.wout||[]).includes(i)&&Math.random()<f*.5)out.wep[k]=(out.wep[k]||0)+1;});
  return out;
}
const salvageInf=(u,pct)=>({arm:0,isp:0,loc:0,ieq:Math.floor(u.d.n0*clamp(pct/100,.2,1)*.5),wep:{},cmp:{}});
/* taller: las piezas del almacén rebajan la fabricación de un diseño propio */
function buildPlan(key,stk){
  const m=MECHS[key],use={arm:0,isp:0,loc:0,wep:{},cmp:{}};let saved=0;const mul=1+m.t/100;
  for(const [k] of m.wp)if((stk.wep[k]||0)>0){stk.wep[k]--;use.wep[k]=(use.wep[k]||0)+1;saved+=WPN[k].c*mul;}
  const CV={eng:400000,gyro:100000,sens:30000,cock:100000,life:20000};
  for(const k of Object.keys(CV))if((stk.cmp[k]||0)>0){stk.cmp[k]--;use.cmp[k]=1;saved+=CV[k]*mul;}
  const f=freshState(key),ar=stSum(f.ar),is=stSum(f.is),ua=Math.min(ar,stk.arm),ui=Math.min(is,stk.isp);stk.arm-=ua;stk.isp-=ui;use.arm=ua;use.isp=ui;saved+=(ua*300+ui*1000)*mul;
  const ul=Math.min(2,stk.loc);stk.loc-=ul;use.loc=ul;saved+=ul*50000;
  saved=Math.round(saved);const cost=Math.max(Math.round(m.c*.35/1000)*1000,m.c-saved);
  return {cost,saved:m.c-cost,use};
}
const buildQuote=key=>buildPlan(key,whStock());
function supPlan(s,stk){
  const d=supDef(s);
  if(s.kind==='inf'){const miss=d.n0-(s.st&&s.st.n!=null?s.st.n:d.n0),per=d.c*.8/d.n0,u=Math.min(miss,stk.ieq||0);stk.ieq=(stk.ieq||0)-u;return {cost:Math.round(Math.max(0,miss*per-u*per)/1000)*1000,saved:Math.round(u*per)};}
  let ma=0,mi=0;if(s.st){for(const k of Object.keys(d.ar))ma+=Math.max(0,d.ar[k]-(s.st.ar[k]||0));for(const k of Object.keys(d.is))mi+=Math.max(0,d.is[k]-(s.st.is[k]||0));}
  const base=d.c*(1-supCond(s))*.4,tot=ma+2*mi||1,ua=Math.min(ma,stk.arm),ui=Math.min(mi,stk.isp);stk.arm-=ua;stk.isp-=ui;
  const frac=Math.min(1,(ua+2*ui)/tot);return {cost:Math.round(base*(1-frac)/1000)*1000,saved:Math.round(base*frac)};
}

/* piezas sueltas de un trato (p. ej. regatear repuestos) */
function lootParts(){
  const pool=['ML','SL','MG','AC5','LRM10','SRM4','SRM2','LRM5'].filter(k=>WPN[k]),out={arm:40+rnd(80),isp:Math.random()<.5?15+rnd(26):0,loc:Math.random()<.15?1:0,ieq:0,wep:{},cmp:{}};
  if(Math.random()<.4){const k=pick(pool);out.wep[k]=1;}
  if(Math.random()<.3){out.cmp[pick(Object.keys(CMPN))]=1;}
  return out;
}
const partsLines=p=>{const L=[];if(p.arm)L.push(`Además rescatas ${p.arm} pts de blindaje para el almacén.`);if(p.isp)L.push(`Además rescatas ${p.isp} de estructura para el almacén.`);if(p.loc)L.push(`Además rescatas ${p.loc} sección de chasis para el almacén.`);
  for(const k of Object.keys(p.wep))L.push(`Además rescatas ${WPN[k].n} para el almacén.`);for(const k of Object.keys(p.cmp))L.push(`Además rescatas ${CMPN[k]} para el almacén.`);return L;};
