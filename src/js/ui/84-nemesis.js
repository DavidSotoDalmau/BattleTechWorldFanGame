/* ====== ARCHIENEMIGOS: rivales que nacen de tus decisiones, te retan y te fastidian durante toda la campaña ======
   S.nem=[{id,name,call,org,lvl 1..5,mech,born,next,last}] · S.nemQ=[{id,nid,type,day,exp}] · S.nemDone=[nombres] */
const NEM_CALLS=['Víbora','Cuervo','Hielo','Sombra','Sable','Marea','Zarpa','Fénix','Roca','Halcón','Cenizas','Garra'];
const NEM_ORG={
 piloto:L3('Pilotó contra ti, sobrevivió a tu victoria y desde entonces te busca para saldar cuentas.','He fought you, survived your victory and has been looking to settle the score ever since.','Er hat gegen dich gekämpft, deinen Sieg überlebt und will seitdem abrechnen.'),
 rival:L3('Capitán de una unidad rival que te culpa de su ruina y de su mala fama.','Captain of a rival unit who blames you for his ruin and his bad name.','Hauptmann einer rivalisierenden Einheit, der dich für seinen Ruin und seinen schlechten Ruf verantwortlich macht.'),
 cliente:L3('Un cliente al que dejaste mal y que ahora paga a otros para fastidiarte.','A client you let down, now paying others to make your life difficult.','Ein Kunde, den du enttäuscht hast und der jetzt andere bezahlt, dir das Leben schwer zu machen.'),
 vance:L3('El promotor corrupto de Solaris. No olvida que le plantaste cara.','The corrupt Solaris promoter. He does not forget you stood up to him.','Der korrupte Promoter von Solaris. Er vergisst nicht, dass du dich ihm entgegengestellt hast.'),
 dorsen:L3('El mayor Dorsen y los suyos. Lo que hiciste en la unidad no se perdona.','Major Dorsen and his people. What you did in the unit is not forgiven.','Major Dorsen und seine Leute. Was du in der Einheit getan hast, wird nicht verziehen.')
};
const NEM_PRE={vance:{name:'Vance Corbin',call:'El Promotor'},dorsen:{name:'Rurik Dorsen',call:'Mayor'}};
const nemG=()=>{S.nem=S.nem||[];S.nemQ=S.nemQ||[];S.nemDone=S.nemDone||[];return S.nem;};
const nemById=id=>nemG().find(n=>n.id===id);
const nemSub=(t,n)=>String(t).replace(/\{n\}/g,n.name).replace(/\{c\}/g,n.call);
function nemCreate(org){
  nemG();if(S.nem.length>=3)return null;
  const pre=NEM_PRE[org],name=pre?pre.name:uniqueName();if(S.nem.some(x=>x.name===name))return null;
  const ks=Object.keys(MECHS).filter(k=>!MECHS[k].custom&&MECHS[k].t>=40&&MECHS[k].t<=75),n={id:newId(),name,call:pre?pre.call:pick(NEM_CALLS),org,lvl:1,mech:ks.length?pick(ks):null,born:S.day,next:S.day+10+rnd(15),last:null};
  S.nem.push(n);S.nemNew=n.id;jlog(`Nuevo archienemigo: ${n.name} «${n.call}».`);return n;
}
function nemEnd(n,how){
  S.nem=S.nem.filter(x=>x!==n);S.nemQ=S.nemQ.filter(q=>q.nid!==n.id);S.nemDone.push(n.name);jlog(`${n.name} «${n.call}» deja de ser un problema (${how}).`);
}
/* --- plantillas de escena: cada una recibe el némesis y devuelve una escena con el formato de SCENES --- */
const NEM_T={
 reto:n=>{const L=n.lvl;return {w:3,min:1,t:L3('Un reto','A challenge','Eine Herausforderung'),tx:L3('{n} «{c}» te envía un mensaje: te reta a un duelo en el simulador, delante de testigos. Quien pierda, paga.','{n} “{c}” sends you a message: a duel in the simulator, in front of witnesses. The loser pays.','{n} „{c}“ schickt dir eine Nachricht: ein Duell im Simulator vor Zeugen. Wer verliert, zahlt.'),
  o:[{t:L3('Aceptar con tu mejor piloto','Accept with your best pilot','Mit deinem besten Piloten annehmen'),sk:'pil',d:L-1,ok:{cb:30000*L,rep:1,nem:-1,tx:L3('Le ganas limpiamente y se va con el rabo entre las piernas.','You beat him cleanly and he leaves with his tail between his legs.','Du schlägst ihn sauber und er zieht mit eingekniffenem Schwanz ab.')},ko:{cb:-20000*L,rep:-1,tx:L3('Te supera y se lo cuenta a todo el puerto.','He outdoes you and tells the whole port.','Er übertrifft dich und erzählt es dem ganzen Hafen.')}},
     {t:L3('Aceptar con un duelo de precisión','Accept with a marksmanship duel','Mit einem Präzisionsduell annehmen'),sk:'gun',d:L-1,ok:{cb:30000*L,rep:1,nem:-1,tx:L3('Tu puntería decide el duelo.','Your aim decides the duel.','Dein Zielvermögen entscheidet das Duell.')},ko:{cb:-20000*L,rep:-1,tx:L3('Falla tu mejor tiro y pierdes el duelo.','Your best shot misses and you lose the duel.','Dein bester Schuss geht daneben und du verlierst das Duell.')}},
     {t:L3('Rechazar el reto','Decline the challenge','Die Herausforderung ablehnen'),none:1}],ig:{rep:-1,nem:1}};},
 difamar:n=>({w:2,min:1,t:L3('Rumores','Rumours','Gerüchte'),tx:L3('Corre por el puerto que {n} «{c}» cuenta cosas feas de ti: que no pagas, que abandonas a los tuyos.','Word in the port is that {n} “{c}” is telling ugly stories about you: that you do not pay, that you abandon your own.','Im Hafen heißt es, {n} „{c}“ erzähle hässliche Dinge über dich: dass du nicht zahlst, dass du die Deinen im Stich lässt.'),
  o:[{t:L3('Desmentirlo con elegancia','Refute it gracefully','Es elegant widerlegen'),sk:'pro',d:0,ok:{rep:1,tx:L3('Quedas mejor que antes y él, peor.','You come out better than before and he worse.','Du stehst besser da als zuvor und er schlechter.')},ko:{rep:-2,tx:L3('Tu desmentido suena a excusa.','Your denial sounds like an excuse.','Dein Dementi klingt nach Ausrede.')}},
     {t:L3('Contraatacar con lo que sabes de él','Hit back with what you know about him','Mit dem zurückschlagen, was du über ihn weißt'),sk:'inv',d:1,ok:{rep:1,nem:-1,tx:L3('Sacas a la luz un par de trapos sucios suyos y le cortas las alas.','You air a couple of his dirty secrets and clip his wings.','Du bringst ein paar schmutzige Geheimnisse ans Licht und stutzt ihm die Flügel.')},ko:{rep:-3,tx:L3('Se te ve en la cara que improvisas.','It shows that you are improvising.','Man sieht dir an, dass du improvisierst.')}},
     {t:L3('Ignorarlo','Ignore it','Es ignorieren'),none:1}],ig:{rep:-2,nem:1}}),
 sabotaje:n=>({w:2,min:1,t:L3('Alguien ronda el hangar','Someone is prowling the hangar','Jemand schleicht um den Hangar'),tx:L3('Un técnico te avisa de que alguien con el emblema de {n} «{c}» ha estado rondando tus mechs de noche.','A tech tells you someone wearing {n} “{c}”’s badge has been prowling around your mechs at night.','Ein Techniker meldet, jemand mit dem Abzeichen von {n} „{c}“ habe nachts um deine Mechs geschlichen.'),
  o:[{t:L3('Montar guardia y atraparle','Stand guard and catch him','Wache halten und ihn schnappen'),sk:'prc',d:1,ok:{nem:-1,xp:6,tx:L3('Pillas al saboteador con las manos en la masa.','You catch the saboteur red-handed.','Du erwischst den Saboteur auf frischer Tat.')},ko:{dmg:1,tx:L3('Te quedas dormido y por la mañana hay daños en un mech.','You doze off and by morning a mech is damaged.','Du schläfst ein und am Morgen ist ein Mech beschädigt.')}},
     {t:L3('Revisar los mechs a fondo','Inspect the mechs thoroughly','Die Mechs gründlich prüfen'),sk:'tec',d:0,ok:{xp:4,tx:L3('Encuentras y desmontas una carga a tiempo.','You find and disarm a charge in time.','Du findest und entschärfst rechtzeitig eine Ladung.')},ko:{dmg:1,tx:L3('Se te escapa algo: un mech sufre daños.','You miss something: a mech takes damage.','Dir entgeht etwas: Ein Mech wird beschädigt.')}},
     {t:L3('Dejarlo estar','Let it be','Es gut sein lassen'),none:1}],ig:{dmg:1,nem:1}}),
 embargo:n=>({w:2,min:2,need:()=>!S.hold&&inhab(S.loc),t:L3('Un aviso del puerto','A tip from the port','Ein Hinweis aus dem Hafen'),tx:L3('Un contacto del puerto te avisa: {n} «{c}» ha movido hilos para que la aduana te retenga las naves.','A port contact warns you: {n} “{c}” has pulled strings so customs will hold your ships.','Ein Hafenkontakt warnt dich: {n} „{c}“ hat Fäden gezogen, damit der Zoll deine Schiffe festhält.'),
  o:[{t:L3('Adelantarte con los papeles en regla','Get ahead with your papers in order','Mit ordentlichen Papieren zuvorkommen'),sk:'adm',d:1,ok:{nem:-1,tx:L3('Tus papeles son impecables y la jugada le sale mal.','Your papers are flawless and his play backfires.','Deine Papiere sind makellos und sein Zug geht nach hinten los.')},ko:{embargo:1,tx:L3('Te falta un sello y la aduana aprovecha.','A stamp is missing and customs takes advantage.','Ein Stempel fehlt und der Zoll nutzt es aus.')}},
     {t:L3('Sobornar de antemano','Bribe ahead of time','Vorab bestechen'),sk:'cal',d:0,ok:{cb:-10000,tx:L3('Un sobre a tiempo cambia de bando a un funcionario.','A timely envelope turns an official.','Ein rechtzeitiger Umschlag lässt einen Beamten die Seiten wechseln.')},ko:{embargo:1,cb:-10000,tx:L3('Cogen el sobre y te retienen igualmente.','They take the envelope and hold you anyway.','Sie nehmen den Umschlag und halten dich trotzdem fest.')}},
     {t:L3('No hacer nada','Do nothing','Nichts tun'),none:1}],ig:{embargo:1,nem:1}}),
 extorsion:n=>({w:2,min:2,t:L3('Una oferta que no puedes rechazar','An offer you cannot refuse','Ein Angebot, das du nicht ablehnen kannst'),tx:L3('Un intermediario de {n} «{c}» exige 60.000 C «por tu seguridad». Si no, tu nombre dejará de ser limpio.','An intermediary for {n} “{c}” demands 60,000 C “for your security”. Otherwise your name will stop being clean.','Ein Mittelsmann von {n} „{c}“ verlangt 60.000 C „für deine Sicherheit“. Sonst ist dein Name bald nicht mehr sauber.'),
  o:[{t:L3('Regatear la cantidad','Haggle over the amount','Um den Betrag feilschen'),sk:'neg',d:1,ok:{cb:-20000,tx:L3('Pagas una parte y el intermediario se da por satisfecho.','You pay a part and the middleman is satisfied.','Du zahlst einen Teil und der Mittelsmann gibt sich zufrieden.')},ko:{cb:-60000,tx:L3('Pagas la cantidad completa.','You pay the full amount.','Du zahlst den vollen Betrag.')}},
     {t:L3('Buscar con qué presionarle a él','Find something to press him with','Etwas finden, womit du ihn unter Druck setzt'),sk:'inv',d:2,ok:{nem:-1,rep:1,tx:L3('Sacas pruebas de la extorsión y las haces llegar al lugar adecuado.','You gather proof of the extortion and send it to the right place.','Du sammelst Beweise der Erpressung und leitest sie an die richtige Stelle weiter.')},ko:{cb:-60000,rep:-1,tx:L3('No encuentras nada y pagas con recargo.','You find nothing and pay with interest.','Du findest nichts und zahlst mit Aufschlag.')}},
     {t:L3('Negarte a pagar','Refuse to pay','Die Zahlung verweigern'),none:1}],ig:{rep:-2,nem:1}}),
 trampa:n=>({w:2,min:2,t:L3('Un trabajo demasiado bueno','A job too good to be true','Ein zu gutes Angebot'),tx:L3('Alguien te ofrece un trabajo muy bien pagado, sin preguntas. Huele a {n} «{c}».','Someone offers you a very well-paid job, no questions asked. It smells like {n} “{c}”.','Jemand bietet dir einen sehr gut bezahlten Job ohne Fragen an. Es riecht nach {n} „{c}“.'),
  o:[{t:L3('Sospechar y observar','Stay suspicious and watch','Misstrauisch bleiben und beobachten'),sk:'prc',d:1,ok:{nem:-1,xp:6,tx:L3('Ves la trampa y la usas en su contra.','You see the trap and turn it on him.','Du erkennst die Falle und wendest sie gegen ihn.')},ko:{w:1,cb:-30000,tx:L3('Caes en la emboscada: sales herido y más pobre.','You walk into the ambush: hurt and poorer.','Du läufst in den Hinterhalt: verletzt und ärmer.')}},
     {t:L3('Pedir referencias y comprobarlas','Ask for references and check them','Referenzen verlangen und prüfen'),sk:'inv',d:0,ok:{xp:4,tx:L3('Las referencias no cuadran y te marchas a tiempo.','The references do not add up and you leave in time.','Die Referenzen passen nicht und du gehst rechtzeitig.')},ko:{cb:-15000,tx:L3('Pierdes tiempo y dinero tirando del hilo.','You lose time and money pulling the thread.','Du verlierst Zeit und Geld beim Nachforschen.')}},
     {t:L3('Rechazar sin más','Just refuse','Einfach ablehnen'),none:1}],ig:{}}),
 robo:n=>({w:2,min:3,need:()=>S.contracts.some(c=>!c.special&&c.id!==S.active),t:L3('Un contrato menos','One contract fewer','Ein Vertrag weniger'),tx:L3('Una oferta que tenías vista ha desaparecido: alguien de {n} «{c}» se la ha llevado por debajo de la mesa.','An offer you had your eye on has vanished: someone from {n} “{c}” took it under the table.','Ein Angebot, auf das du ein Auge geworfen hattest, ist verschwunden: Jemand von {n} „{c}“ hat es unter der Hand weggeschnappt.'),
  o:[{t:L3('Seguir el rastro','Follow the trail','Der Spur folgen'),sk:'tkr',d:1,ok:{nem:-1,tx:L3('Das con el intermediario y le haces devolver el favor.','You find the middleman and make him return the favour.','Du findest den Mittelsmann und lässt ihn die Gefälligkeit zurückgeben.')},ko:{steal:1,tx:L3('Pierdes el rastro y el contrato.','You lose the trail and the contract.','Du verlierst die Spur und den Vertrag.')}},
     {t:L3('Presionar al intermediario','Lean on the middleman','Den Mittelsmann unter Druck setzen'),sk:'itg',d:1,ok:{nem:-1,rep:1,tx:L3('Canta y te devuelve la oferta.','He talks and hands the offer back.','Er packt aus und gibt dir das Angebot zurück.')},ko:{steal:1,rep:-1,tx:L3('Se asusta, cierra la boca y el contrato se pierde.','He gets scared, clams up and the contract is lost.','Er bekommt Angst, schweigt und der Vertrag ist verloren.')}},
     {t:L3('Dejarlo pasar','Let it go','Es auf sich beruhen lassen'),none:1}],ig:{steal:1,nem:1}}),
 duelo:n=>({w:3,min:3,t:L3('Cara a cara','Face to face','Von Angesicht zu Angesicht'),tx:L3('{n} «{c}» te cita en campo abierto con sus mechs. «Se acabaron los recados: arreglemos esto como es debido.»','{n} “{c}” calls you out into open ground with his mechs. “No more errands: let us settle this properly.”','{n} „{c}“ fordert dich mit seinen Mechs auf offenem Gelände heraus. „Schluss mit den Botengängen: Klären wir das ordentlich.“'),
  o:[{t:L3('Aceptar el combate y estudiar el terreno','Accept and study the terrain','Annehmen und das Gelände studieren'),sk:'tac',d:0,ok:{nemfight:1,tx:L3('Llegas con ventaja de posición.','You arrive with the positional advantage.','Du kommst mit Stellungsvorteil an.')},ko:{nemfight:2,tx:L3('Te tiende una emboscada y llegas en desventaja.','He ambushes you and you arrive at a disadvantage.','Er legt dir einen Hinterhalt und du kommst im Nachteil an.')}},
     {t:L3('Rehusar el desafío','Decline the call-out','Die Herausforderung ablehnen'),none:1}],ig:{rep:-2,nem:1}}),
 final:n=>({w:0,min:5,t:L3('Ajuste de cuentas','Settling the score','Abrechnung'),tx:L3('{n} «{c}» lo ha apostado todo. Ha reunido a los suyos y te espera en el lugar de siempre. Esta vez no hay vuelta atrás.','{n} “{c}” has bet everything. He has gathered his people and waits at the usual place. This time there is no going back.','{n} „{c}“ hat alles auf eine Karte gesetzt. Er hat die Seinen versammelt und wartet am üblichen Ort. Diesmal gibt es kein Zurück.'),
  o:[{t:L3('Plantarle cara','Face him','Ihm entgegentreten'),sk:'tac',d:0,ok:{nemfight:1,tx:L3('Llegas preparado.','You arrive prepared.','Du kommst vorbereitet an.')},ko:{nemfight:2,tx:L3('Te sorprende en mal momento.','He catches you at a bad moment.','Er erwischt dich zu einem schlechten Zeitpunkt.')}}],ig:{nemfight:2,rep:-1}})
};
function nemPick(n){
  const opts=Object.keys(NEM_T).map(k=>({k,t:NEM_T[k](n)})).filter(x=>n.lvl>=5?x.k==='final':(x.k!=='final'&&n.lvl>=x.t.min&&(!x.t.need||x.t.need())&&x.k!==n.last));
  const tot=opts.reduce((a,x)=>a+x.t.w,0);let r=Math.random()*tot;for(const x of opts){r-=x.t.w;if(r<=0)return x.k;}return opts.length?opts[0].k:'reto';
}
function nemTick(){
  if(!S||!S.nem||!S.nem.length)return;nemG();
  for(const n of S.nem){if(S.day>=n.next&&!S.nemQ.some(q=>q.nid===n.id)&&S.nemQ.length<2){
    const type=nemPick(n);S.nemQ.push({id:newId(),nid:n.id,type,day:S.day,exp:S.day+10});n.last=type;n.next=S.day+Math.max(10,32-5*n.lvl)+rnd(10);}}
  for(const q of S.nemQ.slice()){if(S.day>q.exp){const n=nemById(q.nid);S.nemQ=S.nemQ.filter(x=>x!==q);if(n)nemIgnore(n,q);}}
}
function nemIgnore(n,q){
  const t=NEM_T[q.type]?NEM_T[q.type](n):null,fx=t&&t.ig||{},a=S.warriors.find(w=>w.pc)||S.warriors[0];window.__nemCur=n.id;
  const L=Object.keys(fx).length?applyFx(fx,a):[];window.__nemCur=null;
  if(!fx.nem&&!fx.nemfight){}
  jlog(`${n.name} «${n.call}»: el asunto se queda sin respuesta. ${L.join(' ')}`);
}
function nemScene(q){
  const n=nemById(q.nid);if(!n)return null;const t=NEM_T[q.type](n),sub=x=>nemSub(LT(x),n),conv=fx=>{const r={};for(const k in fx)r[k]=k==='tx'?sub(fx[k]):fx[k];r.nemr=1;return r;};
  return {id:'nem_'+q.type,nem:q.id,t:sub(t.t),tx:sub(t.tx),ok:()=>true,o:t.o.map(o=>o.none?{t:sub(o.t),none:1}:{t:sub(o.t),sk:o.sk,d:o.d,ok:conv(o.ok),ko:conv(o.ko)})};
}
function nemFight(n,hard){
  const df=Math.min(3,[0,0,1,1,2,3][n.lvl]+(hard?1:0)),mt=pick(['raid','amb']),k=cr();
  let est=Math.round(compRating()*DIFF[df].f*1200*DIFF[df].p/1000)*1000;if(k)est=Math.round(est*k.share/1000)*1000;
  const c={id:newId(),sys:S.loc,emp:LT(L3('Venganza de ','Revenge of ','Rache von '))+n.name,df,types:[mt],done:0,salv:40,foe:'is',cl:null,ef:'PIR',ctx:n.name+' «'+n.call+'»',trans:100,tv2:1,est,special:1,nem:n.id,noreq:1,exp:monthIdx(dkey())+24,due:S.day+40};
  S.specials=S.specials||[];S.specials.push(c);S.contracts.unshift(c);S.active=c.id;
  return `Tienes un combate pendiente con ${n.name} en Contratos (${MTYPES.find(t=>t.id===mt).n}, ${DIFF[df].n}).`;
}
function nemDmg(){
  const ms=S.mechs.filter(m=>m.sys===S.loc&&m.st&&m.st.ar);if(!ms.length)return 'El daño apenas se nota.';
  const m=pick(ms),ls=Object.keys(m.st.ar).filter(l=>m.st.ar[l]>0&&!(m.st.gone&&m.st.gone[l]));if(!ls.length)return 'El daño apenas se nota.';
  const l=pick(ls),d=Math.min(m.st.ar[l],6+rnd(6));m.st.ar[l]-=d;return `${mechName(m)} pierde ${d} puntos de blindaje.`;
}
{const _afx=applyFx;applyFx=function(fx,a){
  const L=_afx(fx,a);if(!fx)return L;nemG();
  const n=nemById(window.__nemCur);
  if(fx.nemnew){const x=nemCreate(fx.nemnew);if(x)L.push(`Has ganado un enemigo: ${x.name} «${x.call}».`);}
  if(fx.dmg)L.push(nemDmg());
  if(fx.nemhint&&S.nem.length){const x=pick(S.nem);window.__nemCur=x.id;L.push(...applyFx({nem:-1},a));window.__nemCur=null;}
  if(fx.nemspot&&S.nem.length){const x=pick(S.nem);window.__nemCur=x.id;L.push(...applyFx({nem:1},a));window.__nemCur=null;}
  if(fx.steal){const c=pick(S.contracts.filter(x=>!x.special&&x.id!==S.active));if(c){S.contracts=S.contracts.filter(x=>x!==c);L.push(`Pierdes la oferta de ${c.emp}.`);}}
  if(fx.embargo&&!S.hold&&typeof inhab==='function'&&inhab(S.loc)){holdStart(S.loc);L.push(`La aduana retiene tus naves. Tasas: ${fmt(S.hold.fee)} C.`);}
  if(n&&fx.nem){const o=n.lvl;n.lvl=Math.min(5,n.lvl+fx.nem);
    if(n.lvl<=0){const r=30000*o;S.cb+=r;S.rep=clamp(S.rep+2,0,100);S.warriors.forEach(w=>{w.xp+=8;});L.push(`${n.name} «${n.call}» queda neutralizado. Ganas ${fmt(r)} C, reputación y experiencia.`);nemEnd(n,'neutralizado');}
    else if(fx.nem>0&&n.lvl>o)L.push(`${n.name} se crece: su amenaza sube a ${n.lvl}.`);else if(fx.nem<0)L.push(`${n.name} pierde fuerza: amenaza ${n.lvl}.`);}
  if(n&&fx.nemfight){L.push(nemFight(n,fx.nemfight>1));}
  if(fx.nemr){const q=S.nemQ.find(x=>x.id===(window.__nemQ||0));if(q)S.nemQ=S.nemQ.filter(x=>x!==q);window.__nemCur=null;window.__nemQ=0;}
  return L;};}
HOOK.on('battle:result',res=>{try{const c=S.contracts.find(x=>x.id===B.mission.contract);if(c&&c.nem)S.nemLast={id:c.nem,res,cid:c.id};
  else if(c&&!c.arena&&!c.story&&S.day>30&&Math.random()<(res==='win'?.10:.16)&&nemG().length<3&&!S.nemNew)nemCreate(res==='win'?'piloto':'rival');}catch(e){}return false;});
function nemAfter(){
  if(!S||B)return;nemG();
  if(S.nemLast){const l=S.nemLast,won=l.res==='win',n=nemById(l.id);S.nemLast=null;S.contracts=S.contracts.filter(x=>x.id!==l.cid||(won&&x.paid===false));S.specials=(S.specials||[]).filter(x=>x.id!==l.cid);
    if(n){let tx;
      if(won){n.lvl-=2;if(n.lvl<=0){S.cb+=50000*Math.max(1,n.lvl+2);S.rep=clamp(S.rep+3,0,100);S.warriors.forEach(w=>{w.xp+=12;});tx=`Derrotas a ${n.name} «${n.call}» y su amenaza desaparece. Reputación +3 y una recompensa por el golpe.`;nemEnd(n,'derrotado');}
        else tx=`Ganas el combate. ${n.name} huye con el orgullo herido: amenaza ${n.lvl}.`;}
      else{n.lvl=Math.min(5,n.lvl+1);S.rep=clamp(S.rep-2,0,100);tx=`Pierdes el combate y ${n.name} lo celebra: amenaza ${n.lvl}. Reputación −2.`;}
      const SS2=S;save();topBar();setTimeout(()=>{if(S===SS2&&!B&&!$('#mroot').firstChild)modal(`<h2>${won?'Un asunto menos':'Un asunto pendiente'}</h2><p>${esc(tx)}</p><div class="btns last"><button class="btn pri" data-act="close">Aceptar</button></div>`);},120);return;}}
  if(S.nemNew){const n=nemById(S.nemNew);S.nemNew=null;if(n){const SS=S;setTimeout(()=>{if(S===SS&&!B&&!$('#mroot').firstChild)modal(`<h2>Un nombre que recordarás</h2><p><b>${esc(n.name)} «${esc(n.call)}»</b></p><p>${esc(LT(NEM_ORG[n.org]))}</p><div class="sub">Volverá con retos y malas jugadas. Lo verás en la ficha de Compañía.</div><div class="btns last"><button class="btn pri" data-act="close">Entendido</button></div>`);},150);}}
}
function nemCard(){
  if(!S||B)return '';nemG();if(!S.nem.length&&!S.nemDone.length)return '';
  const q=S.nemQ.map(it=>{const n=nemById(it.nid);return n?`<div class="card" style="border-color:#a1262a"><b>📨 Mensaje de ${esc(n.name)} «${esc(n.call)}»</b><div class="sub">Caduca en ${Math.max(0,it.exp-S.day)} día(s). Si no respondes, se enfada.</div><div class="btns"><button class="btn pri" data-act="nemopen" data-id="${it.id}">Abrir</button></div></div>`:'';}).join('');
  const ls=S.nem.map(n=>`<div class="card" style="margin:6px 0"><div class="rowh"><div><b>${esc(n.name)} «${esc(n.call)}»</b><div class="sub">${esc(LT(NEM_ORG[n.org]))}</div></div><div style="text-align:right"><span class="chip">Amenaza ${n.lvl}/5</span>${n.mech?`<div class="sub">${esc(MECHS[n.mech].n)} ${esc(MECHS[n.mech].v)}</div>`:''}</div></div></div>`).join('');
  return `<div class="card"><h3>Archienemigos</h3>${q}${ls||'<div class="sub">Ninguno por ahora.</div>'}${S.nemDone.length?`<div class="sub" style="margin-top:6px">Neutralizados: ${S.nemDone.map(esc).join(', ')}</div>`:''}</div>`;
}
HOOK.on('view:company',h=>{const c=nemCard();return c?(h.includes('<h3 class="bayh">')?h.replace('<h3 class="bayh">',c+'<h3 class="bayh">'):h+c):h;});
{const _ad=addDays;addDays=function(n){_ad(n);try{nemTick();}catch(e){console.error(e);}};}
{const _h=ACT.home;ACT.home=function(d,el){_h(d,el);nemAfter();};}
{const _hv=hubView;hubView=function(...a){const r=_hv(...a);nemAfter();return r;};}
{const _so=ACT.scopt;ACT.scopt=function(d){const o=SC&&SC.sc.o[+d.i];if(o&&o.none&&SC.sc.nem){const q=S.nemQ.find(x=>x.id===SC.sc.nem),n=q&&nemById(q.nid);if(q){S.nemQ=S.nemQ.filter(x=>x!==q);if(n)nemIgnore(n,q);}window.__nemCur=null;}_so(d);};}
Object.assign(ACT,{nemopen(d){const q=S.nemQ.find(x=>x.id==d.id);if(!q||B||SB||FC)return;const sc=nemScene(q);if(!sc){S.nemQ=S.nemQ.filter(x=>x!==q);return;}window.__nemCur=q.nid;window.__nemQ=q.id;startScene(sc);}});
