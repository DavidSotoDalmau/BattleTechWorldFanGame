/* ================= resolución ================= */
function assignDuels(){
  const es=B.units.filter(u=>u.side==='e'&&isAlive(u)),ps=B.units.filter(u=>u.side==='p'&&isAlive(u)),claimed=new Set();
  es.slice().sort((a,b)=>a.id-b.id).forEach(e=>{
    const cur=e.duel&&U(e.duel);if(cur&&isAlive(cur)&&!claimed.has(e.duel)){claimed.add(e.duel);return;}
    let best=null;for(const p of ps){if(claimed.has(p.id))continue;const d=hdist(e,p);if(!best||d<best.d)best={p,d};}
    if(!best)for(const p of ps){const d=hdist(e,p);if(!best||d<best.d)best={p,d};}
    e.duel=best?best.p.id:null;if(best)claimed.add(best.p.id);});
}
function resolveFire(){
  bldSnap();
  if(B.zell&&!B.dezgra)assignDuels();
  aiFireSide('e');aiFireSide('p',u=>u.ai);aiFireSide('n',u=>!u.dormant);
  aiTag('e');aiTag('p');
  eartFire();
  if(B.zell&&!B.dezgra){const cnt={};B.decl.filter(d=>U(d.a).side==='p'&&!U(d.a).ai).forEach(d=>{cnt[d.t]=(cnt[d.t]||0)+1;});
    if(Object.values(cnt).some(n=>n>=2)){B.dezgra=true;blog('<b class="bad">¡Has roto el zellbrigen!</b> Concentraste el fuego sobre un mismo enemigo: los Clanes te declaran <i>dezgra</i> y atacarán sin restricciones.');}}
  B.ev=[{k:'sec',t:'Fase de fuego · turno '+B.turn}];
  tagResolve();
  swarmFire();
  const plan=B.decl.map(d=>{const a=U(d.a),t=U(d.t);const los=losInfo(a,t);
    return {a,t,side:sideOf(a,t),items:d.ws.map(i=>({i,th:toHitW(a,t,i,los)}))};});
  for(const p of plan)if(p.a.hid&&p.items.some(it=>it.th.ok))revealHid(p.a,'abre fuego');
  blogl(`<i>— Fuego, turno ${B.turn} —</i>`);
  for(const p of plan){
    for(const it of p.items){
      if(!it.th.ok)continue;
      const [k,wloc]=p.a.d.wp[it.i],w=wEff(k,hdistE(p.a,p.t));
      for(let sh=0;sh<(w.ultra?2:1);sh++){
        if(w.am){const ix=ammoIdx(p.a,k);if(ix<0)continue;p.a.ammo[ix]=Math.max(0,p.a.ammo[ix]-(w.sh||1));}
        p.a.turnHeat+=WPN[k].heat;
        const roll=r2(),dice=LD.slice(),hit=roll>=it.th.need;
        p.t.pcov=!!it.th.pcov;p.t.aimLoc=it.th.aim||null;
        if(w.rac&&roll===2){p.a.jam=p.a.jam||{};p.a.jam[it.i]=1;blog(`${ln(p.a)}: ¡${w.n} atascada!`);}
        if(w.ultra&&sh===1&&roll===2){p.a.jam=p.a.jam||{};p.a.jam[it.i]=1;blog(`${ln(p.a)}: ¡${w.n} atascada!`);}
        evt({k:'atk',a:p.a.d.n,as:p.a.side,t:p.t.d.n,ts:p.t.side,w:w.n+(w.ultra?' (disparo '+(sh+1)+')':''),wl:wloc,need:it.th.need,parts:it.th.parts,dice,roll,hit});
        if(w.art){artImpact(p.a,p.t,w,hit,it.th.hom);continue;}
        fireShot(p.t,w,hit);
        if(!hit){blogl(`${ln(p.a)} ${w.n} → ${ln(p.t)}: falla (${roll}/${it.th.need}).`);continue;}
        const out={};const add=(loc,d)=>{out[loc]=(out[loc]||0)+d;};
        if(w.narc){if(!p.t.kind&&!p.t.narc){p.t.narc=1;blog(`${ln(p.a)}: ¡baliza Narc adherida a ${ln(p.t)}!`);}else blogl(`${ln(p.a)} Narc → ${ln(p.t)}: sin efecto.`);continue;}
        if(w.cl){
          let n;
          if(w.st){n=w.cl;evt({k:'cl',w:w.n,size:w.cl,st:1,n});}
          else{
            let md=0;const nt=[];
            if(!ecmCuts(p.a,p.t)){
              if(artFor(p.a,it.i)){md+=2;nt.push('Artemis IV +2');}
              if(p.t.narc&&(w.fam==='lrm'||w.fam==='srm')){md+=2;nt.push('Narc +2');}
            }else if(artFor(p.a,it.i)||p.t.narc)nt.push('ECM: sin bonificación');
            if(amsDefend(p.t,w,true)){md-=2;nt.push('Antimisiles −2');}
            const rr=r2(),ix=clamp(rr+md,2,12);n=CL[w.cl][ix-2];evt({k:'cl',w:w.n,size:w.cl,dice:LD.slice(),roll:rr,n,mod:md,note:nt.join(', ')});}
          if(w.infern){const n_=Math.min(15,n*2);if(!p.t.kind){p.t.turnHeat+=n_;blogl(`${ln(p.a)} ${w.n} → ${ln(p.t)}: ${n} misiles Inferno, +${n_} de calor.`);}else blogl(`${ln(p.a)} ${w.n} → ${ln(p.t)}: ${n} misiles Inferno.`);continue;}
          if(w.grp||w.gpt){const pk=w.gpt||w.grp;let rem=n*w.dmg;while(rem>0){const g=Math.min(pk,rem);add(hitAt(p.t,p.side,g,false,w),g);rem-=g;}}
          else for(let m=0;m<n;m++)add(hitAt(p.t,p.side,w.dmg,false,w),w.dmg);
          blogl(`${ln(p.a)} ${w.n} → ${ln(p.t)}: ${n} misiles. ${Object.entries(out).map(([l,d])=>l+' '+d).join(', ')}.`);
        }else if(lbxCl(w,p.t)){const rr=r2(),n=CL[w.lbx][rr-2];evt({k:'cl',w:w.n,size:w.lbx,dice:LD.slice(),roll:rr,n});for(let m=0;m<n;m++)add(hitAt(p.t,p.side,1,false,w),1);blogl(`${ln(p.a)} ${w.n} (clúster) → ${ln(p.t)}: ${n} perdigones.`);
        }else if(w.fl&&!p.t.kind&&p.t.heat!=null){p.t.turnHeat+=2;blogl(`${ln(p.a)} ${w.n} → ${ln(p.t)}: +2 de calor.`);
        }else if(w.inf){const dm=Math.max(1,Math.ceil(p.a.n*p.a.d.pd)),gs=w.gs||5;let rem=dm;while(rem>0){const g=Math.min(gs,rem);add(hitAt(p.t,p.side,g,false,w),g);rem-=g;}blogl(`${ln(p.a)} ${w.n} → ${ln(p.t)}: ${dm} puntos de daño.`);
        }else{if(w.th6&&!p.t.kind){const hh=d6();p.t.turnHeat+=hh;blogl(`${ln(p.a)} ${w.n}: +${hh} de calor al blanco.`);}const dm=w.dv?w.dv[it.th.band||0]:w.dmg;add(hitAt(p.t,p.side,dm,false,w),dm);blogl(`${ln(p.a)} ${w.n} → ${ln(p.t)}: impacto en ${Object.keys(out)[0]} (${dm}).`);}
      }
    }
  }
  for(const u of B.units){u.pcov=false;u.aimLoc=null;if(isAlive(u)&&!u.kind&&u.dmgPhase>=20&&!u.prone){blog(`${ln(u)} recibió ${u.dmgPhase} de daño en la fase.`);psr(u,0,'daño 20+');}u.dmgPhase=0;}
  B.decl=[];
}
function resolvePhys(){
  aiPhysSide('e');aiPhysSide('p',u=>u.ai);aiPhysSide('n',u=>!u.dormant);
  B.ev=[{k:'sec',t:'Cuerpo a cuerpo · turno '+B.turn}];
  blogl(`<i>— Cuerpo a cuerpo —</i>`);
  const plan=B.pdecl.map(d=>({a:U(d.a),t:U(d.t),type:d.type}));
  plan.forEach(p=>p.th=toHitPhys(p.a,p.t,p.type));
  const atk=(p,label)=>{const roll=r2(),dice=LD.slice(),hit=roll>=p.th.need;
    evt({k:'atk',a:p.a.d.n,as:p.a.side,t:p.t.d.n,ts:p.t.side,w:label,wl:'',need:p.th.need,parts:p.th.parts,dice,roll,hit});return hit;};
  for(const p of plan){
    if(!p.th.ok)continue;
    if(p.type==='leg'||p.type==='swarm'){infAttack(p,atk);continue;}
    if(p.type==='charge'||p.type==='dfa'||p.type==='push'){physSpecial(p,atk);continue;}
    if(p.type==='kick'){
      if(!atk(p,'Patada')){blogl(`${ln(p.a)} patada → ${ln(p.t)}: falla.`);if(isAlive(p.a))psr(p.a,0,'patada fallida');continue;}
      const d=Math.ceil(p.a.d.t/5)*tsmX(p.a),die=d6(),loc=die<=3?'RL':'LL';
      evt({k:'loc1',table:'Patada',die,loc,dmg:d,u:p.t.d.n,us:p.t.side});
      if(p.t.kind==='veh'){hitAt(p.t,sideOf(p.a,p.t),d,true);blogl(`${ln(p.a)} patada → ${ln(p.t)}: impacto (${d}).`);}else{applyDmgTracked(p.t,loc,false,d);blogl(`${ln(p.a)} patada → ${ln(p.t)}: ${LOCN[loc]} (${d}).`);}
      if(isAlive(p.t)&&!p.t.prone&&!p.t.kind)psr(p.t,0,'patada');
    }else if(p.type==='hatchet'){
      const d=Math.ceil(p.a.d.t/5)*tsmX(p.a);
      if(!atk(p,'Hacha')){blogl(`${ln(p.a)} hacha → ${ln(p.t)}: falla.`);continue;}
      const die=d6(),loc=PUNCH[die];evt({k:'loc1',table:'Puñetazo',die,loc,dmg:d,u:p.t.d.n,us:p.t.side});
      if(p.t.kind==='veh'){hitAt(p.t,sideOf(p.a,p.t),d,true);blogl(`${ln(p.a)} hacha → ${ln(p.t)}: impacto (${d}).`);continue;}
      applyDmgTracked(p.t,loc,false,d);if(loc==='H'&&isAlive(p.t))pilotHit(p.t,1,'hachazo en la cabeza');
      blogl(`${ln(p.a)} hacha → ${ln(p.t)}: ${LOCN[loc]} (${d}).`);
    }else{
      const d=Math.ceil(p.a.d.t/10)*tsmX(p.a);
      for(const arm of ['LA','RA']){
        if(arm===hatchArm(p.a)||p.a.gone[arm]||critItems(p.a,arm,'act').some(x=>x.k==='shoulder'))continue;
        if(!atk(p,'Puñetazo '+(arm==='LA'?'izq.':'der.'))){blogl(`${ln(p.a)} puñetazo → ${ln(p.t)}: falla.`);continue;}
        const die=d6(),loc=PUNCH[die];
        evt({k:'loc1',table:'Puñetazo',die,loc,dmg:d,u:p.t.d.n,us:p.t.side});
        if(p.t.kind==='veh'){hitAt(p.t,sideOf(p.a,p.t),d,true);blogl(`${ln(p.a)} puñetazo → ${ln(p.t)}: impacto (${d}).`);continue;}
        applyDmgTracked(p.t,loc,false,d);if(loc==='H'&&isAlive(p.t))pilotHit(p.t,1,'puñetazo en la cabeza');
        blogl(`${ln(p.a)} puñetazo → ${ln(p.t)}: ${LOCN[loc]} (${d}).`);
      }
    }
  }
  shakeSwarmers();
  for(const u of B.units){if(isAlive(u)&&!u.kind&&u.dmgPhase>=20&&!u.prone)psr(u,0,'daño 20+');u.dmgPhase=0;}
  B.pdecl=[];
}
function clusters(t,sd,total){let rem=total;while(rem>0&&isAlive(t)){const c=Math.min(5,rem);hitAt(t,sd,c,true);rem-=c;}}
function physSpecial(p,atk){
  const a=p.a,t=p.t,sd=sideOf(a,t);
  if(p.type==='push'){
    if(!atk(p,'Empujón')){blogl(`${ln(a)} empujón → ${ln(t)}: falla.`);return;}
    const [x1,y1]=toPx(a.q,a.r),[x2,y2]=toPx(t.q,t.r),ang=Math.atan2(y2-y1,x2-x1);
    let best=null,bd=9;for(const [dq,dr] of DIRS){const [x,y]=toPx(t.q+dq,t.r+dr),da=Math.abs(Math.atan2(Math.sin(Math.atan2(y-y2,x-x2)-ang),Math.cos(Math.atan2(y-y2,x-x2)-ang)));if(da<bd){bd=da;best={q:t.q+dq,r:t.r+dr};}}
    const ok=best&&inMap(B.map,best.q,best.r)&&!unitAt(best.q,best.r)&&!BLD[B.map.t[hk(best.q,best.r)]]&&B.map.t[hk(best.q,best.r)]!=='mt';
    if(ok){t.q=best.q;t.r=best.r;blogl(`${ln(a)} empuja a ${ln(t)} un hexágono.`);if(isAlive(t)&&!t.prone)psr(t,0,'empujón');}
    else blogl(`${ln(a)} empuja a ${ln(t)}, pero no tiene hueco para caer hacia atrás.`);
    return;
  }
  if(p.type==='charge'){
    if(!atk(p,'Carga')){blogl(`${ln(a)} carga → ${ln(t)}: falla.`);return;}
    const d=Math.ceil(a.d.t/10)*Math.max(1,a.hexes||1),back=Math.ceil(t.d.t/10);
    clusters(t,sd,d);blogl(`${ln(a)} carga → ${ln(t)}: ${d} puntos de daño.`);
    if(isAlive(a)){clusters(a,'front',back);blogl(`${ln(a)} sufre ${back} puntos por el choque.`);}
    if(isAlive(a)&&!a.prone)psr(a,0,'carga');if(isAlive(t)&&!t.prone&&!t.kind)psr(t,0,'carga');
    return;
  }
  if(!atk(p,'Muerte desde el cielo')){blogl(`${ln(a)} salta sobre ${ln(t)} y falla.`);if(isAlive(a))fall(a,'ataque fallido desde el aire');return;}
  const d=Math.ceil(a.d.t/10)*3,back=Math.ceil(a.d.t/5);
  clusters(t,sd,d);blogl(`${ln(a)} cae sobre ${ln(t)}: ${d} puntos de daño.`);
  let rem=back;while(rem>0&&isAlive(a)){const c=Math.min(5,rem);applyDmgTracked(a,pick(['LL','RL']),false,c);rem-=c;}
  blogl(`${ln(a)} sufre ${back} puntos en las piernas.`);
  if(isAlive(a)&&!a.prone)psr(a,0,'ataque desde el aire');if(isAlive(t)&&!t.prone&&!t.kind)psr(t,0,'muerte desde el cielo');
}
const shutNeed=h=>h>=30?99:h>=26?10:h>=22?8:h>=18?6:4;
const ammoNeed=h=>h>=28?8:h>=23?6:4;
function heatPhase(){
  const n0=B.ev?B.ev.length:0;evt({k:'sec',t:'Fase de calor · turno '+B.turn});
  const hev={k:'heat',rows:[]};evt(hev);
  for(const u of B.units){
    if(!isAlive(u)||u.kind)continue;
    const inLava=B.map.t[hk(u.q,u.r)]==='la'&&u.moved!=='jump';if(inLava){u.turnHeat+=5;blog(`${ln(u)} está en la lava: +5 de calor.`);}
    u.turnHeat+=fireHeat(u);
    const h0=u.heat,gen=u.turnHeat+critAny(u,'eng')*5,dis=dissip(u)+waterCool(u);
    u.heat=clamp(h0+gen-dis,0,40);u.turnHeat=0;
    if(gen>0||h0>0)hev.rows.push({side:u.side,n:u.d.n,h0,gen,dis,h1:u.heat});
    if(u.unc){const need=[3,5,7,10,11][Math.max(0,u.pilot.w-1)],rr=r2();chk(u,'Recuperar la consciencia',need,LD.slice(),rr,'despierta','sigue inconsciente');if(rr>=need){u.unc=false;blogl(`${ln(u)}: el piloto despierta.`);}}
    if(u.shut){
      if(u.heat<14){u.shut=false;blog(`${ln(u)} se reinicia (calor bajo).`);}
      else{const need=shutNeed(u.heat),rr=r2();chk(u,'Reinicio tras el apagado (calor '+u.heat+')',need,LD.slice(),rr,'se reinicia','sigue apagado');if(rr>=need){u.shut=false;blogl(`${ln(u)} se reinicia.`);}}
    }else if(u.heat>=14){
      if(u.heat>=30){u.shut=true;blog(`${ln(u)} se apaga automáticamente (calor ${u.heat}).`);}
      else{const need=shutNeed(u.heat),rr=r2();chk(u,'Evitar el apagado (calor '+u.heat+')',need,LD.slice(),rr,'sigue operativo','se apaga');if(rr<need){u.shut=true;blogl(`${ln(u)} se apaga por sobrecalentamiento (calor ${u.heat}).`);}}
    }
    if(u.heat>=19){
      const need=ammoNeed(u.heat),rr=r2();chk(u,'Evitar explosión de munición (calor '+u.heat+')',need,LD.slice(),rr,'a salvo','¡explota!');
      if(rr<need){
        const bins=u.d.am.map((a,i)=>i).filter(i=>u.ammo[i]>0&&!u.gone[u.d.am[i][1]]);
        if(bins.length){const i=pick(bins),[k,loc]=u.d.am[i],sh=u.ammo[i];u.ammo[i]=0;blog(`${ln(u)}: ¡explosión de munición por calor!`);const cs=hasCase(u,loc);if(!cs)pilotHit(u,2,'explosión');applyDmg(u,loc,false,sh*ammoPer(k),{pierce:true,cs});}
      }
    }
  }
  if(B.ev){if(!hev.rows.length){const i=B.ev.indexOf(hev);if(i>=0)B.ev.splice(i,1);}
    if(B.ev.length===n0+1)B.ev.pop();}
}

