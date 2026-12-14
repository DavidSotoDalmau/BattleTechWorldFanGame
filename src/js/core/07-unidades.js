/* ================= unidades de batalla ================= */
const isAlive=u=>!u.dead&&(!u.pilot||u.pilot.w<6)&&!u.retired;
const canAct=u=>isAlive(u)&&!u.unc&&!u.shut&&!u.off&&!(u.stun>0);
const legsGone=u=>(u.gone.LL?1:0)+(u.gone.RL?1:0);
function critItems(u,loc,type){const L=layout(u.key)[loc];return (u.crit[loc]||[]).map(i=>L[i]).filter(x=>x.t===type);}
const critAny=(u,type)=>u.kind?0:LOCS.reduce((a,l)=>a+critItems(u,l,type).length,0)+(type==='eng'?(u.engX||0):0);
function weaponOK(u,i){if(u.kind)return !(u.wout&&u.wout.includes(i))&&(u.kind!=='inf'||u.n>0);const [k,loc]=u.d.wp[i];if(u.gone[loc]||(u.jam&&u.jam[i]))return false;return !critItems(u,loc,'w').some(x=>x.i===i);}
function ammoIdx(u,k){const d=u.d;for(let i=0;i<d.am.length;i++)if(d.am[i][0]===k&&u.ammo[i]>0&&!u.gone[d.am[i][1]])return i;return -1;}
const gyroDead=u=>critAny(u,'gyro')>=2;
function walkMP(u){
  if(u.kind){if(!canAct(u))return 0;let w=u.d.w;if(u.kind==='veh')w=u.mot>=3?0:u.mot===2?Math.ceil(w/2):u.mot===1?w-1:w;return Math.max(0,w);}
  if(!canAct(u)||gyroDead(u))return 0;const lg=legsGone(u);if(lg===2)return 0;
  let w=u.d.w;if(lg===1)w=1;else w=Math.max(1,w-critItems(u,'LL','act').length-critItems(u,'RL','act').length);
  if(typeof tsmOn==='function'&&tsmOn(u))return Math.max(0,w+1-Math.max(0,Math.floor(u.heat/5)-1));
  return Math.max(0,w-Math.floor(u.heat/5));
}
const runMP=u=>u.kind==='inf'?walkMP(u):Math.ceil(walkMP(u)*(u.mascOn?2:1.5));
const jbMP=u=>(!u.kind&&u.d.eq&&u.d.eq.some(([k,l],j)=>k==='JB'&&!u.gone[l]&&(typeof eqOK!=='function'||eqOK(u,'JB',j))))?2:0;
const jumpMP=u=>(!canAct(u)||legsGone(u)||u.prone)?0:(u.d.j||0)+jbMP(u);
const psrMod=u=>critAny(u,'gyro')*3+legsGone(u)*5+critItems(u,'LL','act').length+critItems(u,'RL','act').length;
const heatMod=h=>h>=24?4:h>=17?3:h>=13?2:h>=8?1:0;
const tmm=h=>h<=2?0:h<=4?1:h<=6?2:h<=9?3:h<=17?4:h<=24?5:6;
const uname=u=>u.d.n+' '+u.d.v;
const dissip=u=>Math.max(0,u.d.hs*(u.d.dh?2:1)+bioHeat());
const ln=u=>`<b class="${u.side}">${esc(u.d.n)}</b>`;
function unitAt(q,r){return B.units.find(u=>isAlive(u)&&!u.on&&u.q===q&&u.r===r);}
const U=id=>typeof id==='string'?bproxy(id):B.units.find(u=>u.id===id);
function blogl(m){B.log.unshift(m);if(B.log.length>80)B.log.pop();}
function blog(m){blogl(m);if(B.ev)B.ev.push({k:'txt',t:m});}
function evt(o){if(B&&B.ev)B.ev.push(o);}
function chk(u,title,need,dice,roll,okT,failT){evt({k:'chk',side:u.side,n:u.d.n,title,need,dice,roll,ok:roll>=need,okT,failT});}

function hpOf(u){if(u.kind)return hpK(u);let c=0,m=0;const f=u.fresh;for(const l of LOCS){c+=u.ar[l]+(u.ar[l+'r']||0)+u.is[l];m+=f.ar[l]+(f.ar[l+'r']||0)+f.is[l];}return c/m;}
function stHp(st,key){let c=0,m=0;const f=freshState(key);for(const l of LOCS){c+=st.ar[l]+(st.ar[l+'r']||0)+st.is[l];m+=f.ar[l]+(f.ar[l+'r']||0)+f.is[l];}return c/m;}

function pilotHit(u,n,why){
  u.pilot.w+=n;blog(`${ln(u)}: el piloto sufre ${n} herida(s) (${why}).`);
  if(u.pilot.w>=6){blog(`<b class="${u.side}">${esc(u.d.n)}</b>: el piloto ha muerto.`);return;}
  const need=[3,5,7,10,11][u.pilot.w-1];
  const rr=r2(),dd=LD.slice();chk(u,'Tirada de consciencia',need,dd,rr,'conserva el conocimiento','pierde el conocimiento');
  if(rr<need&&!u.unc){u.unc=true;blogl(`${ln(u)}: el piloto pierde el conocimiento.`);}
}
function fall(u,why){
  if(u.prone||u.dead)return;u.prone=true;u.hd=false;blog(`${ln(u)} cae (${why}).`);
  if(u.swarm&&u.swarm.length)dropSwarm(u,'el mech cae');
  let dmg=Math.ceil(Math.ceil(u.d.t/10)*(u.fm||1))+(typeof arFallX==='function'?arFallX(u):0);u.fm=1;const side=pick(['front','left','right','rear']);
  while(dmg>0){const g=Math.min(5,dmg);hitAt(u,side,g,true);dmg-=g;}
  if(isAlive(u))pilotHit(u,1,'caída');
}
function psr(u,extra,why){
  const need=u.pilot.p+psrMod(u)+extra+(typeof arPsr==='function'?arPsr(u):0),roll=r2();
  chk(u,'Tirada de pilotaje ('+why+')',need,LD.slice(),roll,'mantiene el equilibrio','cae');
  blogl(`${ln(u)}: tirada de pilotaje ${roll} (necesita ${need}).`);
  if(roll>=need)return true;fall(u,why);return false;
}
function destroyLoc(u,loc){
  if(u.gone[loc])return;u.gone[loc]=true;u.is[loc]=0;blog(`<b class="${u.side}">${esc(u.d.n)}</b>: ¡${LOCN[loc]} destruido!`);
  if((loc==='LT'||loc==='RT')&&!u.kind){const e=engOf(u.d);   // perder un torso lateral con motor XL/XXL: el motor se destruye; Clan XL/ligero: un impacto de motor
    if(e==='XL'||e==='XX'){u.dead=true;blog(`${ln(u)}: el motor ${e==='XX'?'XXL':'XL'} se destruye con el torso.`);}
    else if(e==='CX'||e==='LT'){u.engX=(u.engX||0)+1;blog(`${ln(u)}: impacto en el motor por perder el torso (${critAny(u,'eng')}/3).`);if(critAny(u,'eng')>=3)u.dead=true;}}
  if(loc==='LT'&&!u.gone.LA){u.gone.LA=true;u.is.LA=0;}
  if(loc==='RT'&&!u.gone.RA){u.gone.RA=true;u.is.RA=0;}
  if(loc==='CT'){u.dead=true;blog(`${ln(u)} queda destruido.`);}
  if(loc==='H'){u.pilot.w=6;u.dead=true;blog(`${ln(u)}: piloto muerto, mech destruido.`);}
  if(loc==='LL'||loc==='RL'){if(isAlive(u)&&!u.prone)fall(u,'pierna destruida');}
}
function applyDmg(u,loc,rear,dmg,opt={}){
  while(dmg>0&&!u.dead){
    if(u.gone[loc]){const t=XFER[loc];if(!t||opt.cs)break;loc=t;continue;}
    const rr=rear&&(loc==='CT'||loc==='LT'||loc==='RT'),ak=rr?loc+'r':loc;
    if(!opt.pierce){const a=Math.min(u.ar[ak],dmg);u.ar[ak]-=a;dmg-=a;}
    if(dmg>0){
      const s=Math.min(u.is[loc],dmg);u.is[loc]-=s;dmg-=s;
      if(s>0&&u.is[loc]>0)critRoll(u,loc);
      if(u.is[loc]<=0){destroyLoc(u,loc);
        if(opt.cs&&hasCase(u,loc)){   // CASE: el exceso se descarga por el blindaje trasero de la ubicación y el resto se disipa
          const rk=(loc==='CT'||loc==='LT'||loc==='RT')?loc+'r':loc;if(u.ar[rk]!=null)u.ar[rk]=Math.max(0,u.ar[rk]-dmg);blog(`${ln(u)}: el CASE de ${LOCN[loc]} contiene la explosión.`);break;}
        const t=XFER[loc];if(!t)break;loc=t;}
    }
  }
}
function critRoll(u,loc){
  const roll=r2(),cd=LD.slice();let n=0;evt({k:'crit',side:u.side,n:u.d.n,loc,dice:cd,roll});
  if(roll===12){if(loc==='H'||loc==='LA'||loc==='RA'||loc==='LL'||loc==='RL'){blog(`${ln(u)}: ¡${LOCN[loc]} arrancado!`);destroyLoc(u,loc);return;}n=3;}
  else if(roll>=10)n=2;else if(roll>=8)n=1;
  for(let i=0;i<n&&!u.dead;i++)applyCrit(u,loc);
}
function ammoPer(k){const w=WPN[k];return w.ad;}
function applyCrit(u,loc){
  const L=layout(u.key)[loc],done=u.crit[loc]||(u.crit[loc]=[]);
  const cand=L.map((x,i)=>i).filter(i=>L[i].t!=='e'&&!done.includes(i)&&!(L[i].t==='q'&&EQ[L[i].k]&&EQ[L[i].k].nocrit));if(!cand.length)return;
  const s=pick(cand),it=L[s];done.push(s);
  if(it.t==='w')blog(`${ln(u)}: crítico, ${WPN[u.d.wp[it.i][0]].n} destruida.`);
  else if(it.t==='a'){const [k,l2]=u.d.am[it.i],sh=u.ammo[it.i];blog(`${ln(u)}: ¡crítico en munición de ${WPN[k].n}!`);
    if(sh>0){u.ammo[it.i]=0;const cs=hasCase(u,l2);if(!cs)pilotHit(u,2,'explosión de munición');applyDmg(u,l2,false,sh*ammoPer(k),{pierce:true,cs});}}
  else if(it.t==='eng'){const n=critAny(u,'eng');blog(`${ln(u)}: impacto en el motor (${n}/3).`);if(n>=3){u.dead=true;blog(`${ln(u)}: motor destruido.`);}}
  else if(it.t==='gyro'){const n=critAny(u,'gyro');blog(`${ln(u)}: impacto en el giroscopio.`);if(n>=2)fall(u,'giroscopio destruido');else psr(u,0,'giroscopio');}
  else if(it.t==='q')blog(`${ln(u)}: crítico, ${EQ[it.k].n} destruido.`);
  else if(it.t==='cock'){u.pilot.w=6;blog(`${ln(u)}: cabina destruida, piloto muerto.`);}
  else if(it.t==='sens')blog(`${ln(u)}: sensores dañados.`);
  else if(it.t==='act')blog(`${ln(u)}: actuador dañado (${LOCN[loc]}).`);
  else blog(`${ln(u)}: sistema de soporte vital dañado.`);
}
function rollLoc(side){const t=side==='left'?LT_L:side==='right'?LT_R:LT_F,roll=r2();return {loc:t[roll],rear:side==='rear',roll,dice:LD.slice(),side};}
function hitAt(t,side,dmg,quiet,w){
  if(t.kind==='bld')return bldHit(t,dmg);
  dmg=bldAbsorb(t,dmg);if(dmg<=0)return 'Edificio';
  const r=t.kind==='veh'?vehHit(t,side,dmg):t.kind==='inf'?infHit(t,dmg,w):hitMech(t,side,dmg,quiet);
  return r;
}
function hitMech(t,side,dmg,quiet){
  const R=rollLoc(side);let aimed='';
  if(t.aimLoc){const rr=r2();if(rr>=6&&rr<=8){R.loc=t.aimLoc;aimed=' (apuntado)';}}
  const {loc,rear}=R;
  if(t.pcov&&(loc==='LL'||loc==='RL')){evt({k:'loc',side:R.side,dice:R.dice,roll:R.roll,loc,rear:false,dmg,u:t.d.n,us:t.side,note:'cobertura parcial: el terreno absorbe el impacto'});return LOCN[loc]+' (cobertura)';}
  const tors=(loc==='CT'||loc==='LT'||loc==='RT'),ak=rear&&tors?loc+'r':loc;
  if(loc==='H')t.hdT=B.turn;
  const was=!!t.gone[loc],a0=t.ar[ak],i0=t.is[loc];
  const ev={k:'loc',side:R.side,dice:R.dice,roll:R.roll,loc,rear:rear&&tors,dmg,u:t.d.n,us:t.side,note:''};evt(ev);
  applyDmgTracked(t,loc,rear,dmg);
  ev.note=aimed+(was?' ya destruido: el daño pasa al siguiente':`blindaje ${a0}→${t.ar[ak]} · estructura ${i0}→${t.is[loc]}`);
  if(loc==='H'&&isAlive(t))pilotHit(t,1,'impacto en la cabeza');
  return LOCN[loc]+(rear&&tors?' (atrás)':'');
}
function applyDmgTracked(t,loc,rear,dmg){t.dmgPhase+=dmg;applyDmg(t,loc,rear,dmg);}

