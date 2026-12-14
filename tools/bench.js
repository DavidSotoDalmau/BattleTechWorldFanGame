/* Banco de pruebas de equilibrio (E1). Uso:
     node tools/bench.js [--n 60] [--seed 1] [--modo tierra|aire|todo] [--json]
   Cada partida se reinicia con semilla seed+i: los resultados son reproducibles.
   Tierra: combates AI-vs-AI por tipo de misión y dificultad (la IA juega por el jugador).
   Aire: misiones del minijuego de cazas con piloto automático. */
const boot=require('../tests/harness.js');
const A=process.argv.slice(2),arg=(k,d)=>{const i=A.indexOf('--'+k);return i<0?d:(A[i+1]&&!A[i+1].startsWith('--')?A[i+1]:true);};
const N=+arg('n',60),SEED=+arg('seed',1),MODO=arg('modo','todo'),JSON_=!!arg('json',false);
const FF=arg('f',null),FOE=arg('foe',null);   // --f 0.95 fuerza el factor de fuerza enemiga (DIFF[0].f) y df=0; --foe is|clan
const TP=arg('tipos',null)?String(arg('tipos')).split(','):null;
const rows=[];
async function ground(){
  const {E}=boot(null,SEED);await new Promise(r=>setTimeout(r,300));
  E("ACT.new({k:'bal'});ACT.ccgo();closeModal();");
  const types=['raid','amb','def','raid'];
  for(let i=0;i<N;i++){
    const tp=FF?(TP?TP[i%TP.length]:['raid','amb','def'][i%3]):types[i%4],df=FF?0:i%3,foe=FOE?FOE:(FF?'is':(i%5===4?'clan':'is'));
    try{
      const o=JSON.parse(E(`(()=>{__seed(${SEED+i});${FF?'DIFF[0].f='+FF+';':''}
        closeModal();B=null;ACT.new({k:'bal'});ACT.ccgo();closeModal();S.cb=1e7;if(!S.contracts.length)genContracts();const c=S.contracts[0];S.active=c.id;c.sys=S.loc;c.types=['${tp}'];c.done=0;c.foe='${foe}';if(c.foe==='clan'){c.cl='CJF';c.ef='CJF';}c.df=${df};
        const keys=Object.keys(MECHS);S.mechs.slice(0,2).forEach(m=>{m.key=keys[Math.floor(Math.random()*keys.length)];m.st=freshState(m.key);m.pilot=m.pilot||S.warriors[0].id;});
        window.ZELL=false;startBattle(S.mechs.slice(0,2).map(m=>m.id),false);closeModal();closeModal();
        B.units.filter(u=>u.side==='p').forEach(u=>u.ai=true);
        let g=0;while(B&&B.phase!=='over'&&g++<400){if(B.phase==='move')endMove();else if(B.phase==='fire'){resolveFire();afterFire();}else if(B.phase==='phys'){resolvePhys();afterPhys();}else break;}
        return JSON.stringify({o:B.over||'?',t:B.turn,pa:B.units.filter(u=>u.side==='p'&&isAlive(u)).length,pn:B.units.filter(u=>u.side==='p').length,ea:B.units.filter(u=>u.side==='e'&&isAlive(u)).length,en:B.units.filter(u=>u.side==='e').length});})()`));
      rows.push({modo:'tierra',tipo:tp+(foe==='clan'?'/clan':''),df,res:o.o,t:o.t,bajasP:o.pn-o.pa,bajasE:o.en-o.ea});
    }catch(e){rows.push({modo:'tierra',tipo:tp,df,res:'EXC',err:String(e.message).slice(0,80)});}
  }
}
async function air(){
  const {E}=boot(null,SEED);await new Promise(r=>setTimeout(r,300));
  for(let i=0;i<N;i++){
    const kinds=['cap','esc','int','gnd'],k=kinds[i%4],df=Math.floor(i/4)%4;
    try{
      const o=JSON.parse(E(`(()=>{__seed(${SEED+i});closeModal();ACT.new({k:'bal'});ACT.ccgo();closeModal();S.cb=1e8;S.year=3052;
        S.aero=[];const ks=['CSR','LTN','SL21','SL15','TRB','STU'];for(let k=0;k<3;k++)S.aero.push({id:newId(),key:ks[Math.floor(Math.random()*ks.length)],pil:aeroPilotNew(),st:null});
        S.ajobs={sys:S.loc,day:S.day,list:[]};const j={id:'j1',k:'${k}',df:${df},pay:1000,sys:S.loc};S.ajobs.list.push(j);
        atStart('j1',S.aero.map(a=>a.id));let g=0;
        while(AT&&!AT.over&&g++<60){atApplyMove();if(AT.over)break;for(const x of atOwn().filter(atAlive)){atAiMove(x);atAuto(x);}atFire();if(AT.over)break;AT.fired=false;AT.ev=[];atNewTurn();}
        return JSON.stringify({o:AT.over||'?',t:AT.turn});})()`));
      rows.push({modo:'aire',tipo:k,df,res:o.o,t:o.t});
    }catch(e){rows.push({modo:'aire',tipo:k,df,res:'EXC',err:String(e.message).slice(0,80)});}
  }
}
(async()=>{
  if(MODO==='tierra'||MODO==='todo')await ground();
  if(MODO==='aire'||MODO==='todo')await air();
  const agg={};
  for(const r of rows){const key=r.modo+' · '+r.tipo+' · df'+r.df;const a=agg[key]=agg[key]||{n:0,win:0,lose:0,otro:0,exc:0,t:0,bp:0,be:0};a.n++;if(r.res==='win')a.win++;else if(r.res==='lose')a.lose++;else if(r.res==='EXC')a.exc++;else a.otro++;a.t+=r.t||0;a.bp+=r.bajasP||0;a.be+=r.bajasE||0;}
  if(!JSON_&&(MODO==='aire'||MODO==='todo'))console.log('AVISO: el modo aire usa el piloto automático de la IA enemiga, que sale del mapa y no protege convoyes: sirve para detectar excepciones y regresiones, no como medida de dificultad real.');
  if(JSON_){console.log(JSON.stringify({seed:SEED,n:N,agg,rows},null,1));process.exit(0);}
  console.log(`seed ${SEED} · n ${N}`);console.log('grupo'.padEnd(28),'n  win lose otro exc  %win %decis turnos');
  const tot={n:0,win:0};
  for(const k of Object.keys(agg).sort()){const a=agg[k];tot.n+=a.n;tot.win+=a.win;console.log(k.padEnd(28),String(a.n).padStart(2),String(a.win).padStart(4),String(a.lose).padStart(4),String(a.otro).padStart(4),String(a.exc).padStart(3),(100*a.win/a.n).toFixed(0).padStart(5)+'%',(a.win+a.lose?(100*a.win/(a.win+a.lose)).toFixed(0):'-').padStart(5)+'%',(a.t/a.n).toFixed(1).padStart(6));}
  const bm={};for(const r of rows){const m=r.modo;bm[m]=bm[m]||{n:0,w:0};bm[m].n++;if(r.res==='win')bm[m].w++;}
  for(const m in bm)console.log('TOTAL',m,(100*bm[m].w/bm[m].n).toFixed(0)+'% victorias de',bm[m].n);
  process.exit(0);
})();
