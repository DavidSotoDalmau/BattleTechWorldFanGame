/* Simulador de economía de campaña (E3). Uso: node tools/econ.js [--camp 10] [--contratos 30] [--seed 1] [--json]
   Juega contratos seguidos con la IA al mando de tu lanza, repara tras cada contrato y avanza el calendario; registra ingresos, reparaciones y fondos. */
const boot=require('../tests/harness.js');
const A=process.argv.slice(2),arg=(k,d)=>{const i=A.indexOf('--'+k);return i<0?d:(A[i+1]&&!A[i+1].startsWith('--')?A[i+1]:true);};
const CAMP=+arg('camp',10),NC=+arg('contratos',30),SEED=+arg('seed',1),JS=!!arg('json',false);
(async()=>{
  const {E}=boot(null,SEED);await new Promise(r=>setTimeout(r,300));
  const camps=[];
  for(let c=0;c<CAMP;c++){
    const hist=[];let stop='';
    E(`window.NOBK=${process.env.NOBK?'true':'false'};__seed(${SEED*1000+c});closeModal();ACT.new({k:'bal'});ACT.ccgo();closeModal();`);
    const start=JSON.parse(E("JSON.stringify({cb:S.cb,mechs:S.mechs.length,war:S.warriors.length,techs:S.techs,day:S.day})"));
    for(let n=0;n<NC&&!stop;n++){
      let o;
      try{o=JSON.parse(E(`(()=>{
        closeModal();B=null;
        if(!S.mechs.length)return JSON.stringify({stop:'sin mechs'});
        if(!S.warriors.length)return JSON.stringify({stop:'sin pilotos'});
        if(!S.contracts.length)genContracts();
        const cb0=S.cb,day0=S.day;
        const c=S.contracts.find(x=>!x.special)||S.contracts[0];if(!c)return JSON.stringify({stop:'sin contratos'});
        c.types=c.types.map(t=>['raid','amb','def'].includes(t)?t:'raid');S.active=c.id;c.sys=S.loc;c.due=S.day+30;c.done=0;if(c.foe==='clan'){c.cl=c.cl||'CJF';c.ef=c.ef||'CJF';}
        const nm=c.types.length;let res='?',pays=0,missions=0,repMid=0;
        const alive=()=>S.mechs.filter(m=>S.warriors.some(w=>w.id===m.pilot)||true);
        while(S.active===c.id&&missions<nm+1){
          missions++;
          const ready=S.mechs.filter(m=>m.pilot&&!m.wreck&&S.warriors.some(w=>w.id===m.pilot&&w.w<5));
          S.warriors.forEach(w=>{if(!S.mechs.some(m=>m.pilot===w.id)){const m=S.mechs.find(x=>!x.pilot);if(m)m.pilot=w.id;}});
          const lance=S.mechs.filter(m=>m.pilot&&!m.wreck&&S.warriors.some(w=>w.id===m.pilot&&w.w<5)).slice(0,4);
          if(!lance.length){res='sin lanza';S.active=null;break;}
          window.ZELL=false;startBattle(lance.map(m=>m.id),false);closeModal();closeModal();
          B.units.filter(u=>u.side==='p').forEach(u=>u.ai=true);
          let g=0;while(B&&B.phase!=='over'&&g++<400){if(B.phase==='move')endMove();else if(B.phase==='fire'){resolveFire();afterFire();}else if(B.phase==='phys'){resolvePhys();afterPhys();}else break;}
          res=B.over||'timeout';B.reported=true;showResult(res);closeModal();
          if(res!=='win')break;
          if(S.active===c.id){try{const qs=S.mechs.map(m=>({m,q:repairQuote(m)})).filter(x=>x.q.cost>0).sort((a,b)=>a.q.cost-b.q.cost);for(const x of qs){if(x.q.cost<=S.cb){const c0=S.cb;doRepair([x.m.id]);repMid+=c0-S.cb;closeModal();}}}catch(e){}}
        }
        const cb1=S.cb;
        // reparación completa si hay fondos (prioriza lo más barato)
        let rep=repMid;const ids=S.mechs.map(m=>m.id);
        try{const qs=S.mechs.map(m=>({m,q:repairQuote(m)})).filter(x=>x.q.cost>0).sort((a,b)=>a.q.cost-b.q.cost);
          for(const x of qs){if(x.q.cost<=S.cb){const c0=S.cb;doRepair([x.m.id]);rep+=c0-S.cb;closeModal();}}}catch(e){}
        // política de reposición: mantener al menos 3 mechs con piloto si hay fondos (compra el más barato del mercado; contrata reclutas)
        let buy=0;
        try{let guard=0;while(S.mechs.length<3&&guard++<4){if(!S.market||!S.market.length)genMarket();const L=S.market.map((e,i)=>({e,i})).filter(x=>x.e.price<=S.cb-150000).sort((a,b)=>a.e.price-b.e.price);if(!L.length)break;const c0=S.cb;ACT.buy({i:L[0].i});buy+=c0-S.cb;closeModal();}
          let g2=0;while(S.warriors.filter(w=>w.w<5).length<S.mechs.length&&g2++<4){const R=(S.recruits||[]).filter(w=>8000*(12-w.g-w.p)+10000<=S.cb);if(!R.length)break;const c0=S.cb;ACT.hire({id:R[0].id});buy+=c0-S.cb;closeModal();}}catch(e){}
        const cb2=S.cb;
        addDays(10);
        return JSON.stringify({res,nm,missions,pay:cb1-cb0,rep,buy,cb:S.cb,days:S.day-day0,mechs:S.mechs.length,war:S.warriors.length,rep_:S.rep});
      })()`));}catch(e){stop='EXC '+String(e.message).slice(0,70);break;}
      if(o.stop){stop=o.stop;break;}
      hist.push(o);
      if(o.cb<0)stop='deuda';
    }
    camps.push({start,hist,stop,final:hist.length?hist[hist.length-1]:null});
  }
  if(JS){console.log(JSON.stringify(camps));process.exit(0);}
  const f=x=>Math.round(x/1000)+'k';
  console.log(`seed ${SEED} · ${CAMP} campañas · hasta ${NC} contratos`);
  console.log('camp  contr  fondos0  fondos_fin  mechs  pilotos  días  motivo');
  camps.forEach((c,i)=>console.log(String(i).padStart(3),String(c.hist.length).padStart(6),f(c.start.cb).padStart(8),(c.final?f(c.final.cb):'-').padStart(10),String(c.final?c.final.mechs:'-').padStart(6),String(c.final?c.final.war:'-').padStart(8),String(c.final?c.final.days:'-').padStart(5),c.stop||'completa'));
  const all=camps.flatMap(c=>c.hist),w=all.filter(h=>h.res==='win');
  const avg=a=>a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):0;
  console.log('compras/contrataciones medias por contrato',f(avg(all.map(h=>h.buy||0))),'C');
  console.log('contratos jugados',all.length,'· victorias',w.length,'('+Math.round(100*w.length/Math.max(1,all.length))+'%)');
  console.log('ingreso medio por contrato ganado',f(avg(w.map(h=>h.pay))),'C · reparación media',f(avg(all.map(h=>h.rep))),'C · ratio reparación/ingreso',(avg(all.map(h=>h.rep))/Math.max(1,avg(w.map(h=>h.pay)))).toFixed(2));
  process.exit(0);
})();
