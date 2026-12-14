/* ================= batalla: resultado ================= */
function showResult(res){
  if(HOOK.first('battle:result',res))return;
  const c=S.contracts.find(x=>x.id===B.mission.contract),lines=[];
  const ps=B.units.filter(u=>u.side==='p'),es=B.units.filter(u=>u.side==='e');
  const eRating=es.reduce((a,u)=>a+uRating(u),0),xp0=new Map(S.warriors.map(w=>[w.id,w.xp||0])),mt=MTYPES.find(t=>t.id===B.mission.id)||{};
  let pay=0;
  if(typeof airAfter==='function')airAfter(lines);
  for(const u of ps){
    if(u.tmp)continue;
    if(u.kind){supAfter(u,lines);continue;}
    const w=u.pilot||(u.pilot={name:'Piloto',g:4,p:5,w:0,m:0,xp:0,sk:{}});const mech=u.mech;
    if(u.dead&&!u.gone.CT&&mech&&!u.tmp){mech.st={ar:u.ar,is:u.is,gone:u.gone,crit:u.crit,ammo:u.ammo};mech.wreck=true;u.wreckKept=true;lines.push(`<span class="bad">Inutilizado:</span> ${esc(uname(u))}. El torso central sigue entero: los técnicos pueden repararlo en el hangar (más caro que un daño normal).`);
      if(w.pc){w.w=5;lines.push(`${esc(w.name)} sobrevive al derribo, gravemente herido${w.call?' («'+esc(w.call)+'»)':''}.`);}else if(w.w<6){if(r2()>=7){w.w=Math.min(5,w.w+1);lines.push(`${esc(w.name)} logró eyectarse.`);}else{w.w=6;lines.push(`${esc(w.name)} murió con su mech.`);}}}
    else if(u.dead){S.mechs=S.mechs.filter(m=>m!==mech);lines.push(`<span class="bad">Perdido:</span> ${esc(uname(u))}.`);
      if(w.pc){w.w=5;lines.push(`${esc(w.name)} sobrevive al derribo, gravemente herido${w.call?' («'+esc(w.call)+'»)':''}.`);}else if(w.w<6){if(r2()>=7){w.w=Math.min(5,w.w+1);lines.push(`${esc(w.name)} logró eyectarse.`);}else{w.w=6;lines.push(`${esc(w.name)} murió con su mech.`);}}}
    else{mech.st={ar:u.ar,is:u.is,gone:u.gone,crit:u.crit,ammo:u.ammo};}
    w.m++;if(res==='win')w.xp+=10;else w.xp+=3;
  }
  for(const u of es){if(u.dead){const killer=null;}}
  const pcw=S.warriors.find(w=>w.pc);if(pcw&&pcw.w>=6){pcw.w=5;lines.push(`${esc(pcw.name)} es evacuado con vida in extremis.`);}
  const dead=S.warriors.filter(w=>w.w>=6);dead.forEach(w=>{jlog(`${w.name} ha muerto en combate.`);const mm=S.mechs.find(m=>m.pilot===w.id);if(mm)mm.pilot=null;});
  S.warriors=S.warriors.filter(w=>w.w<6);
  if(res==='win'){
    const df=DIFF[c.df];pay=c.cm?Math.max(B.mission.minPay||0,missionPay(c,mt.id,c.df)):Math.max(B.mission.minPay||0,Math.round(eRating*1200*df.p*repMul()*(c.foe==='clan'?1.25:1)/1000)*1000);if(S.career&&!S.career.indep)pay=Math.round(pay*S.career.share/1000)*1000;if(B.mission.gdu)pay=Math.round(pay*.5);{const rt=retention(c,pay);if(rt>0){pay-=rt;lines.push(`Retenciones (${c.rem?'5':'10'} % por comisión de la Junta${c.rem?'':' y gastos generales'}): ${fmt(rt)} C.`);}}S.cb+=pay;
    lines.unshift(`<span class="ok">Victoria.</span> Cobras ${fmt(pay)} C.`);
    if(c.cm){const sp=missionSupport(c,mt.id),bl=battleLoss(c,ps);if(sp>0){S.cb+=sp;lines.splice(1,0,`Apoyo del contratante (${c.sup} % del mantenimiento): ${fmt(sp)} C.`);}if(bl>0){S.cb+=bl;lines.splice(1,0,`Compensación por pérdidas (${c.bl} %): ${fmt(bl)} C.`);}}if(B.mission.note)lines.splice(1,0,B.mission.note);
    if(B.clanFoe&&B.zell){if(!B.dezgra){const hb=Math.round(pay*.1);S.cb+=hb;S.rep=Math.min(100,S.rep+2);lines.push(`<span class="ok">Honor:</span> el Clan reconoce que venciste según el zellbrigen. Premio de honor: ${fmt(hb)} C.`);}else lines.push('<span class="bad">Rompiste el zellbrigen:</span> los Clanes te declararon <i>dezgra</i> y no hay premio de honor.');}
    const tk=skillTest('tec',mt.id==='rec'?0:1);
    if(tk){lines.push(testLine(tk));if(tk.ok){const dm=ps.filter(u=>!u.kind&&!u.dead&&u.mech).sort((a,b)=>Object.keys(b.fresh.ar).reduce((x,l)=>x+b.fresh.ar[l]-b.ar[l],0)-Object.keys(a.fresh.ar).reduce((x,l)=>x+a.fresh.ar[l]-a.ar[l],0))[0];
      if(dm&&Object.keys(dm.fresh.ar).some(l=>dm.ar[l]<dm.fresh.ar[l])){dm.mech.st.ar={...dm.fresh.ar};lines.push(`Reparación de campaña: ${esc(uname(dm))} recupera todo el blindaje.`);}}}
    const salvB=tk&&tk.ok?25:0;
    if(mt.id==='rec'){const rb=Math.round(pay*(tk&&tk.ok?.35:.1));S.cb+=rb;lines.push(tk&&tk.ok?`Tecnología recuperada intacta: ${fmt(rb)} C extra.`:`Solo rescatas chatarra tecnológica: ${fmt(rb)} C extra.`);}
    const scrap=es.filter(u=>u.dead&&!(u.d&&u.d.fix)).length,sp=c.salv+salvB,tot={arm:0,isp:0,loc:0,wep:{},cmp:{}};
    tot.ieq=0;const addP=pr=>{if(!pr)return;tot.arm+=pr.arm;tot.isp+=pr.isp;tot.loc+=pr.loc;tot.ieq+=pr.ieq||0;for(const k in pr.wep)tot.wep[k]=(tot.wep[k]||0)+pr.wep[k];for(const k in pr.cmp)tot.cmp[k]=(tot.cmp[k]||0)+pr.cmp[k];};
    es.filter(u=>u.dead&&!u.kind).forEach(u=>addP(salvageEnemy(u,sp,lines)));
    es.filter(u=>u.dead&&u.kind==='veh').forEach(u=>addP(salvageVeh(u,sp,lines)));
    es.filter(u=>u.kind==='inf'&&(u.dead||u.n<=0)).forEach(u=>addP(salvageInf(u,sp)));
    ps.filter(u=>u.dead&&!u.kind&&!u.wreckKept).forEach(u=>{const k0=lines.length;addP(salvageEnemy(u,sp+10,lines));if(lines.length>k0)lines[lines.length-1]=lines[lines.length-1].replace(/^Recuperado:/,'Recuperas el pecio de tu').replace(/^Chasis recuperado:/,'Chasis propio recuperado:');});
    {const txt=partsText(tot);if(txt){const sold=whAdd(tot);lines.push(`<span>Piezas recuperadas al almacén:</span> ${partsHTML(tot)}.`);if(sold)lines.push(`El almacén está lleno: vendes el excedente por ${fmt(sold)} C.`);}else whTrim();}
    const sc=es.filter(u=>u.dead).reduce((a,u)=>a+(u.kind?(u.d.c||0):MECHS[u.key].c)*.05,0)*(c.salv/100+.3);S.cb+=Math.round(sc);if(scrap)lines.push(`Chatarra vendida: ${fmt(sc)} C.`);
    if(!B.mission.gdu)c.done++;S.rep=Math.min(100,S.rep+3);
    ps.forEach(u=>{if(!u.kind)u.pilot.xp+=3*(u.k||0);});
    if(B.mission.gdu)lines.push('Escaramuza durante el servicio de guarnición superada.');
    else if(c.done>=c.types.length){const bonus=Math.round(pay*.25);S.cb+=bonus;S.rep=Math.min(100,S.rep+5);S.active=null;S.contracts=S.contracts.filter(x=>x!==c);lines.push(`<span class="ok">Contrato completado.</span> Bonificación: ${fmt(bonus)} C.`);{const rt=Math.round((c.tcost||0)*(c.trans||0)/100);if(rt>0){S.cb+=rt;lines.push(`Gastos de transporte de regreso abonados: ${fmt(rt)} C.`);}}if(c.bond){S.cb+=c.bond;lines.push(`Fianza devuelta por la Junta: ${fmt(c.bond)} C.`);}S.mrb.ok++;jlog(`Contrato con ${c.emp} completado.`);}
    else lines.push(`Misión ${c.done}/${c.types.length} completada.`);
  }else{
    S.rep=Math.max(0,S.rep-(res==='lose'?8:5));S.active=null;S.contracts=S.contracts.filter(x=>x!==c);S.mrb.bad++;
    lines.unshift(`<span class="bad">${res==='lose'?'Derrota.':res==='retreat'?'Retirada.':'Tiempo agotado.'}</span> El contrato con ${esc(c.emp)} queda anulado${c.bond?', la Junta retiene tu fianza de '+fmt(c.bond)+' C':''} y pierdes reputación.`);
  }
  if(c&&c.special&&!S.contracts.includes(c))c.gone=true;
  {const g=S.warriors.map(w=>[w,(w.xp||0)-(xp0.get(w.id)||0)]).filter(a=>a[1]>0);if(g.length)lines.push(`Experiencia: ${g.map(([w,x])=>esc(w.name)+' +'+x).join(', ')}.`);}
  if(typeof careerAfter==='function')careerAfter(res,c,lines,ps);
  mrbSync();addDays(B.mission.gdu?0:5);jlog(`Misión ${res==='win'?'ganada':'fallida'} para ${c.emp}.`);save();
  modal(`<h2>Informe de misión</h2><div class="lg">${lines.map(l=>`<div>${l}</div>`).join('')}</div><div class="btns"><button class="btn pri" data-act="home">Volver a la base</button></div>`,true);
}
