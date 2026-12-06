/* ====== EQUILIBRIO DE FUERZAS: LO QUE HACE EL JUGADOR PREVALECE SOBRE LA HISTORIA ======
   Los dueños de cada sistema siguen la historia oficial mes a mes, salvo en los mundos donde tus contratos inclinan la balanza:
   - Victoria de la Casa que te contrata en un mundo que no es suyo: gana influencia. Al llegar al umbral (según la población)
     el mundo pasa a su bando para siempre y la historia deja de moverlo.
   - Victoria de la Casa que ya lo posee (defensa): el mundo queda protegido de cambios históricos durante 24 meses.
   - Derrota: la influencia va al enemigo (si es una Casa o un Clan).
   S.bal={inf:{sistema:{casa:puntos}},ovr:{sistema:{o,at,until,why,from}}}. Sin acciones tuyas en un mundo, todo sigue como la historia. */
const BALLOCK=24;
const balS=()=>{S.bal=S.bal||{inf:{},ovr:{}};return S.bal;};
const balThr=id=>{const p=POP(id);return p<2e5?4:p<1e6?6:p<4e6?9:13;};
function balActive(id,K){const o=S&&S.bal&&S.bal.ovr[id];if(!o||K<o.at)return null;if(o.until!=null&&monthIdx(K)>o.until)return null;return o;}
{const _oa=ownerAt;ownerAt=function(id,key){
  if(typeof S!=='undefined'&&S&&S.bal&&S.bal.ovr[id]&&!(S.conq&&S.conq[id])){const o=balActive(id,key);if(o)return o.o;}
  return _oa(id,key);};}
{const _wo=warOf;warOf=function(id,K){
  if(typeof S!=='undefined'&&S&&S.bal&&S.bal.ovr[id]&&balActive(id,K))return null;
  return _wo(id,K);};}
const balYm=i=>{const m=(i-1)%12+1,y=Math.floor((i-1)/12);return String(m).padStart(2,'0')+'/'+y;};
const balName=c=>(typeof polName==='function'?polName(c):(EMPN[c]||(FAC[c]&&FAC[c].n)||c));
const balHolds=c=>!!c&&c!=='PIR'&&c!=='IND'&&(!!EMPN[c]||isClan(c))&&!!FAC[c];
function balInfo(c){return {sys:c.sys,E:polCodeOf(c),ef:c.ef,df:c.df||0,n:c.types?c.types.length:1,pl:c.pl?1:0};}
function balApply(i,win){
  const id=i.sys;if(!SYS[id]||!inhab(id))return [];
  const O=OWN(id);if(!O||O==='REALM')return [];
  const gain=win?i.E:i.ef;if(!balHolds(gain))return [];
  const B0=balS(),w=1+i.df+(i.n>1?1:0)+(i.pl?5:0),sn=SYS[id].n,K=dkey(),out=[];
  if(gain===O){
    const ex=B0.ovr[id];
    if(!(ex&&ex.until==null&&ex.o===O)){B0.ovr[id]={o:O,at:K,until:monthIdx(K)+BALLOCK,why:'def'};
      out.push(TX(`Tu victoria afianza ${balName(O)} en ${sn}: el mundo queda protegido de cambios históricos durante ${BALLOCK} meses.`,`Your victory secures ${balName(O)} on ${sn}: the world is protected from historical changes for ${BALLOCK} months.`,`Dein Sieg sichert ${balName(O)} auf ${sn}: die Welt ist ${BALLOCK} Monate vor historischen Änderungen geschützt.`));}
    B0.inf[id]={};
  }else{
    const t=B0.inf[id]=B0.inf[id]||{};t[gain]=(t[gain]||0)+w;const th=balThr(id);
    if(t[gain]>=th){B0.ovr[id]={o:gain,at:K,until:null,why:'flip',from:O};B0.inf[id]={};
      out.push(TX(`<b>${balName(gain)} toma ${sn}</b> gracias a tu intervención. A partir de ahora la historia no cambiará su dueño.`,`<b>${balName(gain)} takes ${sn}</b> thanks to your intervention. From now on history will not change its owner.`,`<b>${balName(gain)} übernimmt ${sn}</b> dank deines Eingreifens. Die Geschichte ändert den Besitzer nicht mehr.`));
      jlog(`${balName(gain)} toma ${sn} gracias a tu intervención.`);}
    else out.push(TX(`Influencia de ${balName(gain)} en ${sn}: ${t[gain]}/${th}.`,`Influence of ${balName(gain)} on ${sn}: ${t[gain]}/${th}.`,`Einfluss von ${balName(gain)} auf ${sn}: ${t[gain]}/${th}.`));
  }
  if(typeof _frK!=='undefined')_frK=null;
  return out;
}
{const _sr=showResult;showResult=function(res){
  const c0=B&&B.mission?S.contracts.find(x=>x.id===B.mission.contract):null;
  const info=c0&&!c0.plc&&!c0.pl&&!c0.conq&&!c0.order&&!c0.story?balInfo(c0):null;
  _sr.apply(this,arguments);
  if(info&&!S.contracts.includes(c0)&&c0.sys===info.sys)polAppend(balApply(info,res==='win'));};}
{const _pw=plWin;plWin=function(){
  const P=S.plan,c=P&&S.contracts.find(x=>x.id===P.cid),info=c&&!c.conq?balInfo(c):null;
  _pw.apply(this,arguments);if(info)polAppend(balApply(info,true));};}
{const _pf=plFail;plFail=function(why){
  const P=S.plan,c=P&&S.contracts.find(x=>x.id===P.cid),info=c&&!c.conq?balInfo(c):null;
  _pf.apply(this,arguments);if(info)polAppend(balApply(info,false));};}
function balLine(id){
  const b=S.bal;if(!b)return '';const o=balActive(id,dkey()),t=b.inf[id]||{},top=Object.keys(t).sort((x,y)=>t[y]-t[x])[0];let h='';
  if(o)h+=`<div class="sub ok">${o.why==='flip'?TX('Tu intervención fijó el dueño del mundo.','Your intervention fixed the owner of this world.','Dein Eingreifen hat den Besitzer festgelegt.'):TX('Mundo protegido por tu defensa hasta ','World protected by your defence until ','Welt durch deine Verteidigung geschützt bis ')+balYm(o.until)}</div>`;
  if(top)h+=`<div class="sub">${TX('Influencia','Influence','Einfluss')}: ${esc(balName(top))} ${t[top]}/${balThr(id)}</div>`;
  return h;
}
{const _mi=mapInfo;mapInfo=function(){
  const h=_mi.apply(this,arguments);if(typeof h!=='string')return h;
  try{const ln=balLine(S.sel||S.loc);if(ln&&h.endsWith('</div>'))return h.slice(0,-6)+ln+'</div>';}catch(e){}
  return h;};}
/* contraofensivas: un mundo que cambió de manos por tu intervención puede reconquistarse, pero solo con una nueva conquista (nunca de forma automática).
   Cada generación de contratos puede ofrecer una contraofensiva de su antiguo dueño o de un rival del nuevo; si la ganas, suma influencia como cualquier otra. */
function balCounter(){
  const b=S.bal;if(!b||!S.contracts.length)return;const K=dkey();let n=0;
  const tpl=S.contracts.find(x=>!x.special&&!x.story&&!x.order&&!x.pl&&!x.conq);if(!tpl)return;
  for(const id of Object.keys(b.ovr)){
    const o=b.ovr[id];if(o.why!=='flip'||!balActive(id,K)||n>=2||S.contracts.some(c=>c.sys===id)||Math.random()>.5)continue;
    const cur=o.o,cand=[o.from].concat(POLRIV[cur]||[]).filter((f,i,a)=>f&&f!==cur&&EMPN[f]&&FAC[f]&&a.indexOf(f)===i&&(typeof polVal!=='function'||polVal(f)>-30));
    if(!cand.length)continue;
    const F=cand[0]===o.from&&Math.random()<.6?cand[0]:pick(cand),urb=Math.random()<urbP(id),
      types=Array.from({length:1+rnd(3)},()=>pick(MTYPES.filter(t=>!!t.urban===urb&&(!t.req||t.req()))).id);
    S.contracts.push(Object.assign({},tpl,{id:newId(),sys:id,emp:EMPN[F],fc:F,fx:1,bal:1,ef:cur,foe:'is',cl:null,done:0,types,
      ctx:TX(`Contraofensiva: ${balName(F)} quiere recuperar ${SYS[id].n} de manos de ${balName(cur)}`,`Counter-offensive: ${balName(F)} wants to retake ${SYS[id].n} from ${balName(cur)}`,`Gegenoffensive: ${balName(F)} will ${SYS[id].n} von ${balName(cur)} zurückerobern`)}));
    n++;
  }
}
{const _gc=genContracts;genContracts=function(){_gc.apply(this,arguments);try{balCounter();}catch(e){}};}
