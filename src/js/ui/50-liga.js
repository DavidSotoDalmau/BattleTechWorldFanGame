/* ====== LIGA ESTELAR: diplomacia y Consejo para ser Primer Señor y reunificar la Esfera Interior ======
   Con suficiente reputación con las cinco grandes Casas puedes convocar el Consejo de la Liga Estelar. Cada Casa vota según
   tu relación con ella; con mayoría (3 de 5) eres elegido Primer Señor y la Esfera Interior queda reunificada bajo tu mando. */
const SLH=['LA','FS','DC','CC','FWL'],SLMIN=75,SLCOST=300000,SLTRIB=50000;
const slP=(c)=>{const v=polVal(c),b=Math.min(3,(S.pol&&S.pol.realm?S.pol.realm.planets.length:0))*.05;return clamp((v-55)/35+b,.05,.97);};
const slReady=()=>SLH.every(c=>polVal(c)>=SLMIN)&&S.rep>=70;
const slCool=()=>Math.max(0,((pol().cd||0)-S.day));
/* diplomacia: donaciones para mejorar la relación (hasta Respetado) */
const donCost=c=>50000*(1+Math.floor(Math.max(0,polVal(c))/20));
function slDonate(c){
  const P=pol(),v=polVal(c);P.don=P.don||{};
  if(v>=60)return toast(TX('Una donación ya no basta: con '+polName(c)+' la reputación se gana con hechos.','A donation is no longer enough: with '+polName(c)+' reputation is earned by deeds.','Eine Spende genügt nicht mehr: bei '+polName(c)+' verdient man Ansehen durch Taten.'));
  if((P.don[c]||-99)+30>S.day)return toast(TX('Ya donaste a '+polName(c)+' hace poco. Espera unos días.','You donated to '+polName(c)+' recently. Wait a few days.','Du hast '+polName(c)+' kürzlich gespendet. Warte ein paar Tage.'));
  const cost=donCost(c);if(S.cb<cost)return toast(TX('Fondos insuficientes ('+fmt(cost)+' C).','Not enough funds ('+fmt(cost)+' C).','Nicht genug Geld ('+fmt(cost)+' C).'));
  S.cb-=cost;P.don[c]=S.day;polSet(c,3);polLog('Donación a '+polName(c)+' ('+fmt(cost)+' C).');save();polModal();
}
function slCouncil(){
  const P=pol();
  if(!slReady())return toast(TX('Necesitas reputación '+SLMIN+' con las cinco grandes Casas y reputación general 70.','You need reputation '+SLMIN+' with all five great Houses and general reputation 70.','Du brauchst Ansehen '+SLMIN+' bei allen fünf Großen Häusern und allgemeines Ansehen 70.'));
  if(slCool()>0)return toast(TX('El Consejo no volverá a reunirse hasta dentro de '+slCool()+' días.','The Council will not meet again for '+slCool()+' days.','Der Rat tritt erst in '+slCool()+' Tagen wieder zusammen.'));
  if(S.cb<SLCOST)return toast(TX('La convocatoria cuesta '+fmt(SLCOST)+' C.','Convening the Council costs '+fmt(SLCOST)+' C.','Die Einberufung kostet '+fmt(SLCOST)+' C.'));
  S.cb-=SLCOST;
  const votes=SLH.map(c=>({c,yes:Math.random()<slP(c)})),yes=votes.filter(v=>v.yes).length;
  const list=votes.map(v=>`<div class="rowh"><span>${esc(polName(v.c))}</span><b class="${v.yes?'ok':'bad'}">${v.yes?TX('A favor','In favour','Dafür'):TX('En contra','Against','Dagegen')}</b></div>`).join('');
  if(yes>=3){slElect(list,yes);return;}
  votes.filter(v=>!v.yes).forEach(v=>polSet(v.c,-2));P.cd=S.day+60;polLog('El Consejo rechaza tu candidatura ('+yes+'/5).');save();
  modal(`<h2>${TX('El Consejo te rechaza','The Council rejects you','Der Rat lehnt dich ab')}</h2><div class="lg">${list}</div><p>${TX('Solo '+yes+' de 5 Casas te apoyan. Puedes volver a intentarlo dentro de 60 días.','Only '+yes+' of 5 Houses back you. You can try again in 60 days.','Nur '+yes+' von 5 Häusern unterstützen dich. Du kannst es in 60 Tagen erneut versuchen.')}</p><div class="btns"><button class="btn pri" data-act="pol">${TX('Volver','Back','Zurück')}</button></div>`,true);
}
function slElect(list,yes){
  const P=pol();P.sl={day:S.day,yes};P.cd=0;SLH.forEach(c=>polSet(c,10));S.rep=Math.min(100,S.rep+10);
  S.warriors.forEach(w=>{w.xp=(w.xp||0)+25;});polLog('Eres elegido Primer Señor de la Liga Estelar.');save();
  const planets=P.realm?P.realm.planets.length:0,days=S.day;
  modal(`<h2>${TX('Primer Señor de la Liga Estelar','First Lord of the Star League','Erster Lord der Sternenliga')}</h2><div class="lg">${list}</div>
  <p>${TX('Con '+yes+' votos de 5, el Consejo te proclama Primer Señor. Las Casas Sucesoras juran lealtad y la Esfera Interior queda reunificada bajo la Liga Estelar.','With '+yes+' votes of 5, the Council proclaims you First Lord. The Successor Houses swear fealty and the Inner Sphere is reunited under the Star League.','Mit '+yes+' von 5 Stimmen ruft dich der Rat zum Ersten Lord aus. Die Nachfolgehäuser schwören Treue und die Innere Sphäre ist unter der Sternenliga wiedervereint.')}</p>
  <div class="sub">${TX('Epílogo: '+esc(S.name)+' llegó a lo más alto en '+days+' días, con '+P.medals.length+' condecoraciones'+(planets?' y '+planets+' mundo(s) propio(s)':'')+'. Puedes seguir jugando: la Liga te paga un tributo mensual y te encarga misiones, pero si las Casas te dan la espalda perderás el cargo.','Epilogue: '+esc(S.name)+' reached the top in '+days+' days, with '+P.medals.length+' decorations'+(planets?' and '+planets+' world(s) of its own':'')+'. You can keep playing: the League pays a monthly tribute and gives you missions, but if the Houses turn on you, you will lose the office.','Epilog: '+esc(S.name)+' erreichte die Spitze in '+days+' Tagen, mit '+P.medals.length+' Auszeichnungen'+(planets?' und '+planets+' eigener Welt(en)':'')+'. Du kannst weiterspielen: die Liga zahlt einen monatlichen Tribut und erteilt Aufträge, aber wenden sich die Häuser ab, verlierst du das Amt.')}</div>
  <div class="btns"><button class="btn pri" data-act="home">${TX('Seguir adelante','Carry on','Weiter')}</button></div>`,true);
}
/* tributo y crisis de secesión */
HOOK.on('days',()=>{
  if(!S||!S.pol||!S.pol.sl)return;const P=S.pol,m=Math.floor(S.day/30);P.slm=P.slm===undefined?Math.floor(P.sl.day/30):P.slm;
  while(P.slm<m){P.slm++;
    const low=SLH.filter(c=>polVal(c)<20);
    if(low.length){const n=low.map(polName).join(', ');polLog('La Liga se rompe: '+n+' rechaza tu autoridad.');P.sl=null;P.cd=S.day+90;continue;}
    S.cb+=SLTRIB*SLH.length;polLog('Tributo de la Liga Estelar: '+fmt(SLTRIB*SLH.length)+' C.');
    const wk=SLH.filter(c=>polVal(c)<40);if(wk.length)polLog('Crisis: '+wk.map(polName).join(', ')+' amenaza con la secesión.');
  }
});
/* misiones de mandato de la Liga */
{const _gc=genContracts;genContracts=function(){
  _gc.apply(this,arguments);
  if(!S||!S.pol||!S.pol.sl)return;
  for(const c of S.contracts){if(c.slx||c.special||c.story||c.order||c.pl||c.conq)continue;c.slx=1;c.est=Math.round(c.est*1.25/1000)*1000;c.ctx=(c.ctx?c.ctx+' · ':'')+TX('Mandato de la Liga Estelar','Star League mandate','Mandat der Sternenliga');}
};}
/* interfaz: sección en la ventana de política */
{const _pm=polModal;polModal=function(){
  _pm();const anchor=document.querySelector('#mroot .btns.last');if(!anchor)return;const P=pol();
  const prog=SLH.map(c=>{const v=polVal(c);return `<div class="rowh" style="padding:2px 0"><span class="sl-n">${facEmblem(c,26)}${esc(polName(c))}</span><span class="${v>=SLMIN?'ok':'sub'}">${v}/${SLMIN}${P.sl?'':' · '+Math.round(slP(c)*100)+' %'}</span><button class="btn sm" data-act="pdon" data-id="${c}">${TX('Donar','Donate','Spenden')} (${fmt(donCost(c))})</button></div>`;}).join('');
  const st=P.sl?`<div class="sub ok">👑 ${TX('Eres el Primer Señor de la Liga Estelar. Tributo: '+fmt(SLTRIB*SLH.length)+' C al mes.','You are First Lord of the Star League. Tribute: '+fmt(SLTRIB*SLH.length)+' C a month.','Du bist Erster Lord der Sternenliga. Tribut: '+fmt(SLTRIB*SLH.length)+' C im Monat.')}</div>`:
    `<div class="sub">${TX('Para convocar el Consejo necesitas reputación '+SLMIN+' con las cinco Casas (el voto depende de ella) y 70 de reputación general. Cuesta '+fmt(SLCOST)+' C y exige mayoría de 3 votos.','To convene the Council you need reputation '+SLMIN+' with all five Houses (their vote depends on it) and 70 general reputation. It costs '+fmt(SLCOST)+' C and needs a majority of 3 votes.','Um den Rat einzuberufen, brauchst du Ansehen '+SLMIN+' bei allen fünf Häusern (ihre Stimme hängt davon ab) und 70 allgemeines Ansehen. Kostet '+fmt(SLCOST)+' C und braucht 3 Stimmen.')}</div>${slCool()>0?`<div class="sub warn">${TX('Próximo Consejo en '+slCool()+' días.','Next Council in '+slCool()+' days.','Nächster Rat in '+slCool()+' Tagen.')}</div>`:''}<div class="btns"><button class="btn pri" data-act="council"${slReady()&&!slCool()?'':' disabled'}>${TX('Convocar el Consejo de la Liga Estelar','Convene the Star League Council','Rat der Sternenliga einberufen')}</button></div>`;
  anchor.insertAdjacentHTML('beforebegin',`<h3>${TX('Diplomacia y Liga Estelar','Diplomacy and Star League','Diplomatie und Sternenliga')}</h3>${prog}${st}`);};}
Object.assign(ACT,{pdon(d){slDonate(d.id);},council(){slCouncil();}});
HOOK.on('view:company',h=>S&&S.pol&&S.pol.sl?`<div class="card" style="border-color:var(--brass)"><b>👑 ${TX('Primer Señor de la Liga Estelar','First Lord of the Star League','Erster Lord der Sternenliga')}</b></div>`+h:h);
