/* ====== SERVICIO DE GUARNICIÓN: varias semanas día a día por el mapa de la ciudad ======
   Cada día tiene 3 franjas. Al empezar una franja hay una probabilidad de alarma (combate); si no, haces lo que quieras en la ciudad.
   S.gdu={cid,N,d,sys,fights,quiet} */
const GDU_ALARM=[L3('Suena la sirena del perímetro: fuerzas enemigas se acercan a la zona que guarnicionas.','The perimeter siren sounds: enemy forces are closing on the zone you garrison.','Die Perimetersirene heult: Feindliche Kräfte nähern sich der Zone, die du bewachst.'),
 L3('Un enlace llega corriendo desde el puesto avanzado: «¡Contacto! Vienen por el camino norte».','A runner arrives from the outpost: “Contact! They are coming along the north road.”','Ein Melder kommt vom Vorposten gerannt: „Kontakt! Sie kommen auf der Nordstraße.“'),
 L3('El radar parpadea en rojo. Alguien ha cruzado el cordón sin avisar.','The radar blinks red. Someone crossed the cordon without warning.','Das Radar blinkt rot. Jemand hat den Kordon ohne Vorwarnung überquert.')];
const gduOn=()=>!!(S&&S.gdu);
/* textos de una sola franja del día (el paso de los días lo marca el contador, no la narración) */
const GQS=[
 [L3('Turno de guardia de mañana: café frío y revisión de sistemas. El radar no detecta nada más grande que una bandada de aves.','Morning guard shift: cold coffee and systems checks. The radar picks up nothing bigger than a flock of birds.','Wachschicht am Morgen: kalter Kaffee und Systemchecks. Das Radar erfasst nichts Größeres als einen Vogelschwarm.'),
  L3('Una mañana tranquila. Los técnicos aprovechan para engrasar articulaciones a la sombra de los mechs.','A quiet morning. Techs grease joints in the shadow of the mechs.','Ein ruhiger Morgen. Die Techniker fetten Gelenke im Schatten der Mechs.')],
 [L3('La tarde pasa en calma. Un par de falsas alarmas y un tendero que quiere venderte pasteles.','The afternoon passes calmly. A couple of false alarms and a shopkeeper trying to sell you pastries.','Der Nachmittag verläuft ruhig. Ein paar Fehlalarme und ein Händler, der dir Gebäck verkaufen will.'),
  L3('Los pilotos juegan a las cartas mientras el sol cae. Ningún enemigo asoma la nariz.','Pilots play cards while the sun sets. No enemy shows his face.','Die Piloten spielen Karten, während die Sonne sinkt. Kein Feind lässt sich blicken.')],
 [L3('Guardia de noche: frío y silencio. Los rumores hablan de incursiones en otro sector, pero aquí no se mueve nadie.','Night guard: cold and silence. Rumours speak of raids in another sector, but nobody moves here.','Nachtwache: Kälte und Stille. Gerüchte sprechen von Überfällen in einem anderen Sektor, aber hier rührt sich niemand.'),
  L3('Una noche larga bajo las estrellas. El perímetro permanece en calma hasta el amanecer.','A long night under the stars. The perimeter stays calm until dawn.','Eine lange Nacht unter den Sternen. Der Perimeter bleibt bis zum Morgengrauen ruhig.')]];
function gduPChance(slot){
  const c=S.contracts.find(x=>x.id===S.gdu.cid),df=c?c.df:1;let p=.09+.035*df;if(slot===2)p*=1.4;if(S.nem&&S.nem.length)p+=.03;return Math.min(.5,p);
}
function gduStart(c,mt){
  if(S.gdu&&S.gdu.cid===c.id){gduMap();return;}
  const df=c.df,N=14+7*Math.min(2,rnd(2)+(df>=2?1:0));
  S.gdu={cid:c.id,N,d:0,sys:S.loc,fights:0,quiet:0};c.due=Math.max(c.due||0,S.day+N+1);/* el plazo es la propia guarnición: no puede vencer mientras dura */S.out={day:S.day,slot:0,live:true,vis:[],rolled:-1};S.cityDay=S.day;save();
  modal(`<h2>${LT(L3('Servicio de guarnición','Garrison duty','Garnisonsdienst'))}</h2><p>${esc(LT(L3(`Te toca mantener la posición ${N/7} semanas (${N} días). Cada día recorres la ciudad: mañana, tarde y noche. En cada franja puede sonar la alarma; si no, aprovecha para hacer cosas.`,`You must hold the position for ${N/7} weeks (${N} days). Each day you move through the city: morning, afternoon, night. The alarm may sound in any slot; if it does not, use the time.`,`Du musst die Stellung ${N/7} Wochen (${N} Tage) halten. Jeden Tag bewegst du dich durch die Stadt: Morgen, Nachmittag, Nacht. In jeder Phase kann der Alarm losgehen; wenn nicht, nutze die Zeit.`)))}</p><div class="btns last"><button class="btn pri" data-act="gdumap">${LT(L3('Empezar el servicio','Start duty','Dienst antreten'))}</button></div>`,true);
}
function gduCtr(){return S.contracts.find(x=>x.id===S.gdu.cid);}
function gduMap(){
  if(!gduOn())return;
  const c=gduCtr();if(!c){S.gdu=null;S.out&&(S.out.live=false);closeModal();hubView();return;}
  const g=S.gdu;
  if(!S.out||S.out.day!==S.day||!S.out.live)S.out={day:S.day,slot:0,live:true,vis:[],rolled:-1};
  const o=S.out;
  if(o.slot>=3){gduDay();return;}
  if(o.rolled!==o.slot){o.rolled=o.slot;
    if(Math.random()<gduPChance(o.slot)){o.slot++;g.fights++;save();
      modal(`<h3>${LT(L3('Alarma','Alarm','Alarm'))} · ${LT(L3('día','day','Tag'))} ${g.d+1}/${g.N}</h3><p>${esc(LT(pick(GDU_ALARM)))}</p><div class="btns last"><button class="btn pri" data-act="garfight">${LT(L3('A sus puestos','To your posts','Auf eure Posten'))}</button></div>`,true);return;}}
  window.__cm();
  const root=$('#mroot'),h=root.querySelector('h2'),b=root.querySelector('.btns.last');
  if(h)h.textContent=`${LT(L3('Guarnición','Garrison','Garnison'))} · ${LT(L3('día','day','Tag'))} ${g.d+1}/${g.N} · ${SYS[S.loc].n}`;
  if(b)b.innerHTML=`<button class="btn" data-act="gduguard">${LT(L3('Hacer guardia esta franja','Stand guard this slot','Diese Phase Wache halten'))}</button><button class="btn" data-act="gduday">${LT(L3('Terminar el día','End the day','Tag beenden'))}</button><button class="btn pri" data-act="cityx">${LT(L3('Volver a la nave','Back to the ship','Zurück zum Schiff'))}</button>`;
}
function gduDay(){
  const g=S.gdu;if(!g)return;
  while(S.out&&S.out.slot<3){S.out.slot++;}
  addDays(1);g.d++;
  if(g.d>=g.N){gduFinish();return;}
  S.out={day:S.day,slot:0,live:true,vis:[],rolled:-1};S.cityDay=S.day;save();topBar();
  if(!$('#mroot').firstChild||true)gduMap();
}
function gduFinish(){
  const g=S.gdu,c=gduCtr();S.gdu=null;if(S.out)S.out.live=false;if(!c){closeModal();hubView();return;}
  const mt=MTYPES.find(t=>t.id===c.types[c.done]);
  S.warriors.forEach(w=>{w.xp=(w.xp||0)+2+g.fights;});
  closeModal();
  B={units:[],map:{W:1,H:1,t:{}},mission:{...mt,contract:c.id,minPay:Math.round(rtBase(c)*g.N/7*.9/1000)*1000,note:LT(L3(`Servicio de guarnición completado: ${g.N} días, ${g.fights} alarma(s).`,`Garrison duty completed: ${g.N} days, ${g.fights} alarm(s).`,`Garnisonsdienst beendet: ${g.N} Tage, ${g.fights} Alarm(e).`))},clanFoe:false,zell:false,dezgra:false,over:'win',phase:'over',turn:0,log:[],ev:[],uid:0};
  showResult('win');
}
(function(){
  window.__cm=cityMap;const _cm=cityMap;
  cityMap=function(){if(gduOn()){return gduMap();}return _cm();};
  const _cb=cityBack;cityBack=function(){if(gduOn()){gduMap();return;}return _cb();};
  const _outLive=outLive;
  const blockTravel=()=>{if(gduOn()){toast(LT(L3('Estás de servicio de guarnición. Termina el servicio (o usa el mapa de la ciudad).','You are on garrison duty. Finish it (or use the city map).','Du bist im Garnisonsdienst. Beende ihn (oder nutze die Stadtkarte).')));return true;}return false;};
  ['tgo','wait'].forEach(k=>{const f=ACT[k];if(f)ACT[k]=function(...a){if(blockTravel())return;return f.apply(this,a);};});
  const _city=ACT.city;ACT.city=function(...a){if(gduOn()){gduMap();return;}return _city.apply(this,a);};
  const _h=ACT.home;ACT.home=function(d,el){_h(d,el);if(gduOn()&&!B)setTimeout(()=>{if(gduOn()&&!B&&!$('#mroot').firstChild)gduMap();},200);};
})();
Object.assign(ACT,{
  gdumap(){gduMap();},
  gduday(){if(S.out)S.out.slot=3;gduDay();},
  gduguard(){const o=S.out,g=S.gdu;if(!o||!g||o.slot>=3)return;const sl=o.slot;o.slot++;g.quiet++;S.warriors.forEach(w=>{w.xp=(w.xp||0)+1;});save();
    modal(`<h3>${LT(L3('Guardia','Guard duty','Wachdienst'))}</h3><p>${esc(LT(pick(GQS[sl])))}</p><div class="sub">${LT(L3('Franja','Slot','Phase'))} ${sl+1}/3 · ${LT(L3('día','day','Tag'))} ${g.d+1}/${g.N}. ${LT(L3('Sin novedad. Los pilotos ganan algo de experiencia.','All quiet. Pilots gain a little experience.','Ohne besondere Vorkommnisse. Die Piloten gewinnen etwas Erfahrung.'))}</div><div class="btns last"><button class="btn pri" data-act="gdumap">${LT(L3('Continuar','Continue','Weiter'))}</button></div>`,true);}
});
function gduCard(){
  if(!gduOn()||B)return '';const g=S.gdu;
  return `<div class="card" style="border-color:#2f6f8f"><h3>🛡️ ${LT(L3('Servicio de guarnición en curso','Garrison duty in progress','Garnisonsdienst läuft'))}</h3><div class="sub">${LT(L3('Día','Day','Tag'))} ${g.d+1}/${g.N} · ${g.fights} ${LT(L3('alarma(s)','alarm(s)','Alarm(e)'))}</div><div class="btns"><button class="btn pri" data-act="gdumap">${LT(L3('Ir a la ciudad','Go to the city','In die Stadt'))}</button></div></div>`;
}
HOOK.on('view:company',h=>gduCard()+h);
HOOK.on('view:contracts',h=>h.replace('<h2>Contratos</h2>','<h2>Contratos</h2>'+gduCard()));
