/* ================= Pilotos: agrupados por Artillería/Pilotaje y reclutamiento masivo =================
   Sustituye las listas «Personajes» y «Reclutas disponibles» de Personal por grupos plegables. */
const rqUI=()=>(S.rqUI=S.rqUI||{open:{},q:10,g:4,p:5,cover:1});
const rqKey=w=>w.g+'/'+w.p;
const rqGroups=L=>{const m={};L.forEach(w=>{(m[rqKey(w)]=m[rqKey(w)]||[]).push(w);});return Object.keys(m).sort((a,b)=>{const [ag,ap]=a.split('/').map(Number),[bg,bp]=b.split('/').map(Number);return ag+ap-bg-bp||ag-bg;}).map(k=>({k,L:m[k],g:+k.split('/')[0],p:+k.split('/')[1]}));};
const rqLabel=(g,p)=>`${TX('Artillería','Gunnery','Schießen')} ${g} · ${TX('Pilotaje','Piloting','Pilotieren')} ${p}`;
const rqTier=(g,p)=>{const s=g+p;return s<=5?TX('Élite','Elite','Elite'):s<=7?TX('Veterano','Veteran','Veteran'):s<=9?TX('Regular','Regular','Regulär'):TX('Novato','Green','Rekrut');};
const rqOpen=(id,n)=>{const o=rqUI().open;return o[id]!==undefined?o[id]:n<=3;};
function rqRow(w){const m=S.mechs.find(x=>x.pilot===w.id);
  return `<div class="rowh" style="padding:2px 0 2px 22px"><div>${w.pc?'★ ':''}<b>${esc(w.name)}</b>${m?' <span class="chip">'+esc(mechName(m))+'</span>':' <span class="sub">'+TX('sin mech','no mech','kein Mech')+'</span>'} <span class="sub">${w.w?w.w+' '+TX('herida(s)','wound(s)','Wunde(n)')+' · ':''}${w.xp||0} XP</span></div><button class="btn sm" data-act="sheet" data-id="${w.id}">${TX('Ficha','Sheet','Blatt')}</button></div>`;}
function rqPeople(){
  const u=rqUI(),G=rqGroups(S.warriors),inM=new Set(S.mechs.map(m=>m.pilot).filter(Boolean));
  const grp=(pfx,gs,extra)=>gs.map(x=>{const id=pfx+x.k,op=rqOpen(id,gs.length);
    return `<div style="border-top:1px solid rgba(128,128,128,.25);padding:3px 0"><div class="rowh"><div><button class="btn sm" data-act="rqfold" data-id="${id}" style="padding:0 6px">${op?'▾':'▸'}</button> <b>${rqLabel(x.g,x.p)}</b> <span class="sub">${rqTier(x.g,x.p)} · ${x.L.length} ${TX('piloto(s)','pilot(s)','Pilot(en)')}${pfx==='w'?' · '+x.L.filter(w=>inM.has(w.id)).length+' '+TX('con mech','with mech','mit Mech'):''}</span></div>${extra?extra(x):''}</div>${op?(pfx==='w'?x.L.map(rqRow).join(''):x.L.map(w=>`<div class="rowh" style="padding:2px 0 2px 22px"><div><b>${esc(w.name)}</b>${w.disc?' <span class="chip">'+TX('oferta','offer','Angebot')+'</span>':''} <span class="sub">${fmt(recruitCost(w))} C</span></div><div style="display:flex;gap:6px"><button class="btn sm" data-act="sheet" data-id="${w.id}" data-r="1">${TX('Ficha','Sheet','Blatt')}</button><button class="btn sm pri" data-act="hire" data-id="${w.id}">${TX('Contratar','Hire','Anheuern')}</button></div></div>`).join('')):''}</div>`;}).join('');
  const R=rqGroups(S.recruits||[]);
  const gs=[],ps=[];for(let g=2;g<=6;g++)gs.push(g);for(let p=3;p<=6;p++)ps.push(p);
  const tmp={g:u.g,p:u.p,sk:{},disc:0},cost=recruitCost(tmp),nomech=S.mechs.filter(m=>!m.pilot).length,free=S.warriors.filter(w=>!w.pc&&!inM.has(w.id)).length,need=Math.max(0,nomech-free);
  const sel=(k,arr,cur)=>`<select data-act="rqset" data-k="${k}" data-chg="1">${arr.map(v=>`<option value="${v}"${v===cur?' selected':''}>${v}</option>`).join('')}</select>`;
  return `<div class="card"><div class="rowh"><h3>${TX('Reclutamiento masivo','Mass recruitment','Massenrekrutierung')}</h3><span class="sub">${TX('Fondos','Funds','Mittel')}: ${fmt(S.cb)} C</span></div>
  <div class="sub">${TX('Contrata a la vez a todos los pilotos que quieras con el perfil elegido.','Hire as many pilots as you like at once with the chosen profile.','Heuere beliebig viele Piloten mit dem gewählten Profil an.')}</div>
  <div class="rowh" style="flex-wrap:wrap;gap:8px;padding:6px 0"><label class="l">${TX('Artillería','Gunnery','Schießen')} ${sel('g',gs,u.g)}</label><label class="l">${TX('Pilotaje','Piloting','Pilotieren')} ${sel('p',ps,u.p)}</label><label class="l">${TX('Cantidad','Amount','Anzahl')} <select data-act="rqset" data-k="q" data-chg="1">${[1,5,10,20,50,100].map(v=>`<option value="${v}"${v===u.q?' selected':''}>${v}</option>`).join('')}</select></label><span class="sub">${rqTier(u.g,u.p)} · ${fmt(cost)} C ${TX('cada uno','each','pro Kopf')} · <b>${fmt(cost*u.q)} C</b></span></div>
  <div class="btns" style="margin:0"><button class="btn pri" data-act="rqmass">${TX('Reclutar','Recruit','Anheuern')} ${u.q}</button><button class="btn" data-act="rqcover" ${need?'':'disabled'}>${TX('Cubrir los mechs sin piloto','Fill mechs without pilot','Mechs ohne Piloten besetzen')} (${need})</button></div></div>
  <div class="rowh"><h3>${TX('Pilotos','Pilots','Piloten')} <span class="sub">${S.warriors.length} · ${TX('por Artillería/Pilotaje','by Gunnery/Piloting','nach Schießen/Pilotieren')}</span></h3><div style="display:flex;gap:6px"><button class="btn sm" data-act="rqfoldall" data-v="0">${TX('Colapsar','Collapse','Einklappen')}</button><button class="btn sm" data-act="rqfoldall" data-v="1">${TX('Expandir','Expand','Ausklappen')}</button></div></div>${grp('w',G)}
  <div class="rowh" style="margin-top:8px"><h3>${TX('Reclutas disponibles','Available recruits','Verfügbare Rekruten')} <span class="sub">${(S.recruits||[]).length}</span></h3>${(S.recruits||[]).length?`<button class="btn sm pri" data-act="rqhireall">${TX('Contratar todos','Hire all','Alle anheuern')}</button>`:''}</div>${R.length?grp('r',R,x=>`<button class="btn sm" data-act="rqhire" data-k="${x.k}">${TX('Contratar grupo','Hire group','Gruppe anheuern')} (${fmt(x.L.reduce((a,w)=>a+recruitCost(w),0))} C)</button>`):`<div class="sub">${TX('Ninguno por ahora.','None for now.','Derzeit keine.')}</div>`}`;
}
{const _vp=viewPeople;viewPeople=function(){const h=_vp.apply(this,arguments),i=h.indexOf('<h3>Personajes</h3>');return i<0?h:h.slice(0,i)+rqPeople();};}
function rqHire(w){delete w.disc;S.warriors.push(w);S.recruits=(S.recruits||[]).filter(x=>x!==w);}
function rqMass(n,g,p){
  const c0=recruitCost({g,p,sk:{},disc:0});let k=0;
  while(k<n&&S.cb>=c0){const w=mkWarrior();w.g=g;w.p=p;w.sk={};S.cb-=c0;rqHire(w);k++;}
  if(k){try{autoRoles(false);}catch(e){}jlog(TX('Reclutas '+k+' piloto(s) ('+rqLabel(g,p)+').','You recruit '+k+' pilot(s) ('+rqLabel(g,p)+').','Du heuerst '+k+' Piloten an.'));}
  return k;
}
function rqDone(k,n){save();topBar();toast(k<n?TX('Fondos para '+k+' de '+n+' pilotos.','Funds for '+k+' of '+n+' pilots.','Mittel für '+k+' von '+n+' Piloten.'):TX('Reclutados: '+k+'.','Recruited: '+k+'.','Angeheuert: '+k+'.'));hubView();}
Object.assign(ACT,{
  rqfold(d){const o=rqUI().open;o[d.id]=!rqOpen(d.id,99);hubView();},
  rqfoldall(d){const o=rqUI().open={};rqGroups(S.warriors).forEach(x=>o['w'+x.k]=d.v==='1');rqGroups(S.recruits||[]).forEach(x=>o['r'+x.k]=d.v==='1');hubView();},
  rqset(d,el){rqUI()[d.k]=+el.value;hubView();},
  rqmass(){const u=rqUI();rqDone(rqMass(u.q,u.g,u.p),u.q);},
  rqcover(){const u=rqUI(),inM=new Set(S.mechs.map(m=>m.pilot).filter(Boolean)),free=S.warriors.filter(w=>!w.pc&&!inM.has(w.id)).length,need=Math.max(0,S.mechs.filter(m=>!m.pilot).length-free);if(!need)return;
    const k=rqMass(need,u.g,u.p);try{oSync();oAssign({id:0},false);}catch(e){}rqDone(k,need);},
  rqhire(d){const L=S.recruits.filter(w=>rqKey(w)===d.k);let k=0;for(const w of L){const c=recruitCost(w);if(c>S.cb)break;S.cb-=c;rqHire(w);k++;}if(k){try{autoRoles(false);}catch(e){}jlog(TX('Contratas a '+k+' recluta(s).','You hire '+k+' recruit(s).','Du heuerst '+k+' Rekruten an.'));}rqDone(k,L.length);},
  rqhireall(){const L=(S.recruits||[]).slice();let k=0;for(const w of L){const c=recruitCost(w);if(c>S.cb)break;S.cb-=c;rqHire(w);k++;}if(k){try{autoRoles(false);}catch(e){}jlog(TX('Contratas a '+k+' recluta(s).','You hire '+k+' recruit(s).','Du heuerst '+k+' Rekruten an.'));}rqDone(k,L.length);}
});
