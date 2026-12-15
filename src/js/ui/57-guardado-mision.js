/* ================= guardado en misión: el combate en curso se guarda con la partida y se puede reanudar ================= */
const BDROP=['ui','v','cv','cw','ch','dpr','lastEv','units','air'];
function bSnap(){
  if(!B||!S||B.quick||B.phase==='over'||B.reported)return null;
  try{
    const o={};for(const k of Object.keys(B))if(!BDROP.includes(k))o[k]=B[k];
    o.units=B.units.map(u=>{const c={...u};c.mech=u.mech?u.mech.id:null;c.pilot=S.warriors.includes(u.pilot)?{__w:u.pilot.id}:u.pilot;delete c.d;return c;});
    o.air=(B.air||[]).map(f=>({...f,a:f.a?f.a.id:null,d:undefined,pil:undefined}));
    return JSON.stringify(o,(k,v)=>v instanceof Set?{__set:[...v]}:v);   // los Set (huella de la nave, humo) no sobreviven a JSON: se guardan como lista
  }catch(e){return null;}
}
function bRestore(){
  const raw=S&&S.bsave;if(!raw)return false;
  try{
    const o=JSON.parse(raw,(k,v)=>v&&typeof v==='object'&&Array.isArray(v.__set)?new Set(v.__set):v);
    o.smoke=null;if(o.dsf&&!(o.dsf instanceof Set))o.dsf=new Set();   // guardados antiguos: el humo se recalcula; sin huella de nave
    if(!S.contracts.some(c=>c.id===o.mission.contract)||S.active!==o.mission.contract)throw new Error('contrato');
    for(const u of o.units){
      if(u.mech!=null){u.mech=S.mechs.find(m=>m.id===u.mech)||null;if(!u.mech)throw new Error('mech');}else u.mech=null;
      if(u.pilot&&u.pilot.__w!=null){u.pilot=S.warriors.find(w=>w.id===u.pilot.__w);if(!u.pilot)throw new Error('piloto');}
      if(!u.pilot){if(u.side==='p'&&u.mech)throw new Error('piloto');u.pilot={name:'Piloto',g:4,p:5,w:0,m:0,xp:0,sk:{}};}   // guardado de una versión anterior con unidades sin piloto
      u.d=u.kind==='veh'?VEHS[u.key]:u.kind==='inf'?INFS[u.key]:MECHS[u.key];if(!u.d)throw new Error('datos');
    }
    for(const f of o.air){f.a=(S.aero||[]).find(a=>a.id===f.a);if(!f.a)throw new Error('caza');f.d=AFT[f.a.key];f.pil=f.a.pil;}
    o.ui={sel:null,reach:null,mode:null,tgt:null,ws:new Set(),info:null,pt:'kick'};o.v={x:0,y:0,s:1};
    B=o;buildBattle();updUI();draw();
    return true;
  }catch(e){B=null;if(S)S.bsave=null;return false;}
}
function bSnapSave(){if(B&&S&&!B.quick&&B.phase!=='over'&&!B.reported){const s=bSnap();if(s)S.bsave=s;}}
/* cada guardado durante la misión refresca la instantánea; al acabar la misión se borra */
{const _sv=save;save=function(){if(B)bSnapSave();_sv();};}
{const _nt=newTurn;newTurn=function(){_nt();bSnapSave();save();};}
{const _em=endMove;endMove=function(){_em();bSnapSave();save();};}
{const _af=afterFire;afterFire=function(){_af();if(B&&B.phase==='phys'){bSnapSave();save();}};}
{const _eb=endBattle;endBattle=function(res){_eb(res);if(S&&S.bsave){delete S.bsave;try{save();}catch(e){}}};}
Object.assign(ACT,{
  bsave(){save();closeModal();toast('Misión guardada.');},
  bsaveexit(){save();closeModal();B=null;window.onresize=null;show();},
  bresume(){closeModal();if(!bRestore()){delete S.bsave;save();toast('No se pudo reanudar la misión guardada.');show();}},
  bdrop(){delete S.bsave;save();closeModal();show();}
});
{const _bm=ACT.bmenu;ACT.bmenu=function(){modal(`<h3>${TX('Menú de batalla','Battle menu','Gefechtsmenü')}</h3>${LANGH()}<div class="btns"><button class="btn pri" data-act="bsave">${TX('Guardar misión','Save mission','Mission speichern')}</button><button class="btn" data-act="bsaveexit">${TX('Guardar y salir','Save and exit','Speichern und beenden')}</button></div>${typeof mdBtn==='function'?mdBtn():''}<div class="btns"><button class="btn dan" data-act="abandon">${TX('Retirar a todos','Withdraw everyone','Alle zurückziehen')}</button><button class="btn" data-act="close">${TX('Seguir','Continue','Weiter')}</button></div>`);};}
function bSaveCard(){
  if(!S||!S.bsave||B)return '';
  let m='',t=0;try{const o=JSON.parse(S.bsave);m=(o.mission&&o.mission.n)||'';t=o.turn;}catch(e){}
  return `<div class="card rowh" style="border-color:var(--warn)"><div><b>${TX('Misión en curso guardada','Mission in progress saved','Laufende Mission gespeichert')}</b><div class="sub">${esc(m)} · ${TX('turno','turn','Runde')} ${t}</div></div><div><button class="btn sm pri" data-act="bresume">${TX('Reanudar','Resume','Fortsetzen')}</button> <button class="btn sm dan" data-act="bdrop">${TX('Descartar','Discard','Verwerfen')}</button></div></div>`;
}
HOOK.on('view:company',h=>bSaveCard()+h);
HOOK.on('view:contracts',h=>bSaveCard()+h);
