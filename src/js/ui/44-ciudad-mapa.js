/* ====== CIUDAD CAMINABLE: mapa de calles por el que mueves a tu personaje ====== */
/* lugares singulares de las capitales. rep = reputación (o prestigio) exigida; tier decide las opciones de la escena */
const CAPS={
 newavalon:{th:'FS',lm:[
  {id:'grifos',rep:0,ic:'🦅',col:'#2f5fae',bp:[1,1],n:L3('Paseo de los Grifos','Griffin Promenade','Allee der Greifen'),tx:L3('La avenida está flanqueada por grifos de bronce, emblema de la Casa Davion. Oficiales, nobles y paseantes cruzan bajo los plátanos.','The avenue is lined with bronze griffins, the emblem of House Davion. Officers, nobles and strollers pass beneath the plane trees.','Die Allee wird von Bronzegreifen gesäumt, dem Wappentier des Hauses Davion. Offiziere, Adlige und Spaziergänger gehen unter den Platanen entlang.')},
  {id:'nama',rep:30,ic:'🎖️',col:'#35507d',bp:[4,2],n:L3('Academia Militar de Nueva Avalon','New Avalon Military Academy','Militärakademie von Neu-Avalon'),tx:L3('La academia bulle de cadetes en formación. Un instructor veterano te mira de arriba abajo.','The academy buzzes with cadets in formation. A veteran instructor sizes you up.','Die Akademie wimmelt von Kadetten in Formation. Ein Veteranen-Ausbilder mustert dich.')},
  {id:'palav',rep:65,ic:'🏰',col:'#c9a227',bp:[2,0],n:L3('Palacio Real de Avalon','Royal Palace of Avalon','Königspalast von Avalon'),tx:L3('El Palacio Real recibe a los mercenarios de prestigio. Un chambelán te guía por salones de mármol bajo los retratos de los Davion.','The Royal Palace receives mercenaries of standing. A chamberlain leads you through marble halls beneath portraits of the Davions.','Der Königspalast empfängt Söldner von Rang. Ein Kämmerer führt dich durch Marmorsäle unter den Porträts der Davions.')}]},
 sian:{th:'CC',lm:[
  {id:'jade',rep:0,ic:'🎋',col:'#2f8a5a',bp:[1,1],n:L3('Jardín del Jade','Jade Garden','Jadegarten'),tx:L3('Estanques de lotos y puentes de piedra. Funcionarios del Condominio pasean discutiendo en voz baja.','Lotus ponds and stone bridges. Officials of the Confederation stroll, arguing in low voices.','Lotosteiche und Steinbrücken. Beamte der Konföderation schlendern und streiten mit gedämpften Stimmen.')},
  {id:'consejo',rep:30,ic:'📜',col:'#8a2f2f',bp:[4,2],n:L3('Casa del Consejo Mercantil','Merchant Council House','Haus des Handelsrats'),tx:L3('Los grandes comerciantes de Sian cierran tratos entre biombos de laca.','Sian’s great merchants close deals behind lacquered screens.','Sians große Händler schließen Geschäfte hinter Lackparavents ab.')},
  {id:'liao',rep:65,ic:'🏯',col:'#b3282d',bp:[2,0],n:L3('Palacio de Liao','Liao Palace','Palast von Liao'),tx:L3('Tejados rojos y guardias inmóviles. El palacio de la Casa Liao solo se abre a quien tiene nombre.','Red roofs and motionless guards. House Liao’s palace only opens to those with a name.','Rote Dächer und reglose Wachen. Der Palast des Hauses Liao öffnet sich nur Leuten mit Namen.')}]},
 luthien:{th:'DC',lm:[
  {id:'cerezos',rep:0,ic:'🌸',col:'#c06a8a',bp:[1,1],n:L3('Santuario de los Cerezos','Cherry Blossom Shrine','Kirschblütenschrein'),tx:L3('Los pétalos caen sobre un santuario discreto. Samuráis retirados rezan en silencio.','Petals fall over a quiet shrine. Retired samurai pray in silence.','Blütenblätter fallen auf einen stillen Schrein. Pensionierte Samurai beten schweigend.')},
  {id:'dojo',rep:30,ic:'🥋',col:'#7a2a2a',bp:[4,2],n:L3('Dojo del Dragón','Dragon Dojo','Drachen-Dojo'),tx:L3('El dojo huele a madera y sudor. Los maestros observan a cada recién llegado.','The dojo smells of wood and sweat. The masters watch every newcomer.','Das Dojo riecht nach Holz und Schweiß. Die Meister beobachten jeden Neuankömmling.')},
  {id:'jardkur',rep:50,ic:'⛩️',col:'#3f7a4f',bp:[0,2],n:L3('Jardines Kurita','Kurita Gardens','Kurita-Gärten'),tx:L3('Arena rastrillada, arces y estanques. Los Jardines Kurita solo se abren a quien ha demostrado honor.','Raked sand, maples and ponds. The Kurita Gardens only open to those who have shown honour.','Geharkter Sand, Ahorn und Teiche. Die Kurita-Gärten öffnen sich nur denen, die Ehre bewiesen haben.')},
  {id:'kpal',rep:70,ic:'🏯',col:'#a1262a',bp:[2,0],n:L3('Palacio Imperial de Luthien','Imperial Palace of Luthien','Kaiserpalast von Luthien'),tx:L3('Un palacio de laca negra y oro custodiado por guardias de ojos fríos. El Coordinador rara vez recibe.','A palace of black lacquer and gold, guarded by cold-eyed sentries. The Coordinator rarely receives visitors.','Ein Palast aus schwarzem Lack und Gold, bewacht von Wachen mit kalten Augen. Der Koordinator empfängt selten.')}]},
 tharkad:{th:'LA',lm:[
  {id:'lobo',rep:0,ic:'🐺',col:'#3a6fae',bp:[1,1],n:L3('Plaza del Lobo','Wolf Square','Wolfsplatz'),tx:L3('Una estatua de lobo domina la plaza helada. Los lirios de la Mancomunidad venden castañas asadas.','A wolf statue dominates the frosty square. Vendors sell roasted chestnuts.','Eine Wolfsstatue beherrscht den frostigen Platz. Händler verkaufen geröstete Maronen.')},
  {id:'archones',rep:30,ic:'🛡️',col:'#2c4f80',bp:[4,2],n:L3('Salón de los Archones','Hall of the Archons','Halle der Archonten'),tx:L3('Retratos de archones y cascos de gloria. Oficiales de la Guardia Lyrana discuten estrategia.','Portraits of archons and helmets of glory. Lyran Guard officers argue strategy.','Porträts der Archonten und Ruhmeshelme. Offiziere der Lyranischen Garde debattieren Strategie.')},
  {id:'castillo',rep:65,ic:'🏰',col:'#9fb4cf',bp:[2,0],n:L3('Castillo de Tharkad','Castle of Tharkad','Burg von Tharkad'),tx:L3('Torres de piedra blanca sobre un acantilado nevado. La corte del Archon recibe con protocolo estricto.','White stone towers on a snowy cliff. The Archon’s court receives with strict protocol.','Weiße Steintürme auf einer verschneiten Klippe. Der Hof des Archons empfängt mit strengem Protokoll.')}]},
 atreusfwl:{th:'FWL',lm:[
  {id:'foro',rep:0,ic:'🏛️',col:'#6a4a9a',bp:[1,1],n:L3('Foro de Atreus','Atreus Forum','Forum von Atreus'),tx:L3('Oradores, mercaderes y funcionarios llenan el foro bajo columnas de mármol.','Orators, merchants and officials fill the forum beneath marble columns.','Redner, Händler und Beamte füllen das Forum unter Marmorsäulen.')},
  {id:'milicia',rep:30,ic:'🪖',col:'#4a3a7a',bp:[4,2],n:L3('Cuartel de la Milicia Libre','Free Militia Barracks','Kaserne der Freien Miliz'),tx:L3('Sargentos gritan órdenes en el patio de armas. Siempre hay sitio para un piloto con experiencia.','Sergeants bark orders in the parade ground. There is always room for an experienced pilot.','Feldwebel brüllen Befehle auf dem Exerzierplatz. Für einen erfahrenen Piloten ist immer Platz.')},
  {id:'marikpal',rep:65,ic:'🏰',col:'#8a6fc0',bp:[2,0],n:L3('Palacio Marik','Marik Palace','Marik-Palast'),tx:L3('Un palacio de torres violetas entre jardines vigilados. El Capitán General recibe a pocos.','A palace of violet towers amid watched gardens. The Captain-General receives few.','Ein Palast mit violetten Türmen inmitten bewachter Gärten. Der Generalhauptmann empfängt nur wenige.')}]}
};
CAPS.solaris={th:'SOL',lm:[
  {id:'ishiyama',rep:0,sol:1,ic:'🏙️',col:'#c2185b',bp:[1,1],n:L3('Distrito Ishiyama','Ishiyama District','Ishiyama-Distrikt'),tx:L3('Neones, pantallas gigantes y aficionados con camisetas de sus pilotos. Las apuestas se cruzan a gritos frente a la arena principal.','Neon, giant screens and fans in their favourite pilots’ shirts. Bets are shouted across the street outside the main arena.','Neon, Riesenbildschirme und Fans in den Trikots ihrer Lieblingspiloten. Vor der Hauptarena werden Wetten quer über die Straße gerufen.')},
  {id:'blackhills',rep:30,sol:1,ic:'🌑',col:'#4e342e',bp:[4,2],n:L3('Arena de Black Hills','Black Hills Arena','Black-Hills-Arena'),tx:L3('Un anfiteatro oscuro y polvoriento entre colinas negras, donde los mechs se baten bajo focos naranjas.','A dark, dusty amphitheatre among black hills, where mechs fight under orange floodlights.','Ein dunkles, staubiges Amphitheater zwischen schwarzen Hügeln, in dem Mechs unter orangefarbenen Flutlichtern kämpfen.')},
  {id:'cathay',rep:50,sol:1,ic:'🏮',col:'#b3282d',bp:[0,2],n:L3('Distrito Cathay','Cathay District','Cathay-Distrikt'),tx:L3('Farolillos rojos y tejados dorados: el barrio de los grandes patrocinadores y las casas de apuestas de lujo.','Red lanterns and golden roofs: the quarter of the great sponsors and luxury betting houses.','Rote Laternen und goldene Dächer: das Viertel der großen Sponsoren und Luxus-Wettbüros.')},
  {id:'campeones',rep:70,sol:1,ic:'🏆',col:'#c9a227',bp:[2,0],n:L3('Salón de los Campeones','Hall of Champions','Halle der Champions'),tx:L3('Vitrinas de trofeos y la estatua de un mech dorado. Solo entra quien tiene nombre en las arenas.','Trophy cabinets and the statue of a golden mech. Only those with a name in the arenas get in.','Pokalvitrinen und die Statue eines goldenen Mechs. Nur wer sich in den Arenen einen Namen gemacht hat, kommt hinein.')}]};
const PRI=['puerto','cafe','mercado','taberna','clinica','armeria','chatar','hpg','bar','parque','gym','casino','disco','callejon','arena'];
const THEMES={SOL:['#241a33','#3a2850'],FS:['#1d2a44','#2a3d63'],CC:['#27332a','#3a4a38'],DC:['#331e22','#47292e'],LA:['#1f2c3d','#33465e'],FWL:['#2a2236','#3c3150']};
const effRep=()=>S.rep+(S.sol&&S.sol.champ?20:0)+(S.sol?Math.floor((S.sol.fame||0)/10):0);
let CW=null;

function cityPath(m,a,b){
  if(a===b)return [a];const dist={[a]:0},prev={},open=[a],done=new Set();
  while(open.length){open.sort((x,y)=>dist[x]-dist[y]);const u=open.shift();if(done.has(u))continue;done.add(u);if(u===b)break;
    for(const [v,d] of m.adj[u]){const nd=dist[u]+d;if(dist[v]==null||nd<dist[v]){dist[v]=nd;prev[v]=u;open.push(v);}}}
  if(dist[b]==null)return null;const path=[];let c=b;while(c!=null){path.unshift(c);c=prev[c];}return path;
}
function cityWalkMap(){
  if(!CW||CW.id!==S.loc)CW={id:S.loc,m:cityGen(S.loc),tok:0};
  const o=S.out;if(o.node==null||o.sys!==S.loc||o.node>=CW.m.nodes.length){o.node=CW.m.start;o.sys=S.loc;}
  CW.moving=false;cityWalkRender();
}
function cityCap(t){const e=document.getElementById('cwcap');if(e)e.textContent=t;}
function lmEnter(b){
  const lm=b.lm,o=S.out;
  if(effRep()<lm.rep){
    modal(`<h3>${esc(LT(lm.n))}</h3>${lmArt(lm.id,1,LT(lm.n))}<p>${LT(L3('La guardia te cierra el paso: este lugar solo recibe a quien tiene el prestigio necesario.','The guards bar your way: this place only receives those with the necessary standing.','Die Wache versperrt dir den Weg: Dieser Ort empfängt nur Leute mit dem nötigen Ansehen.'))}</p>
    <div class="sub">${LT(L3('Prestigio exigido','Standing required','Erforderliches Ansehen'))}: ${lm.rep} · ${LT(L3('el tuyo','yours','deines'))}: ${effRep()}</div>
    <div class="btns last"><button class="btn" data-act="lmsneak" data-id="${b.id}">${LT(L3('Intentar colarte','Try to sneak in','Versuchen, dich hineinzuschleichen'))}</button><button class="btn pri" data-act="lmback">${LT(L3('Volver','Back','Zurück'))}</button></div>`,true);return;}
  if(o.slot>=3)return;
  o.slot++;o.vis.push(b.id);save();startScene(lmScene(lm));
}
function lmScene(lm){
  const tier=lm.rep>=50?'high':lm.rep>=25?'mid':'open',sc=(es,en,de)=>LT(L3(es,en,de));
  const O={
   open:[{t:sc('Mezclarte con la gente y escuchar','Mingle and listen','Dich unter die Leute mischen und zuhören'),sk:'cal',d:1,ok:{rumor:1,rep:1,tx:sc('Entre conversaciones oyes dónde se mueve el dinero.','In the chatter you learn where the money is moving.','Im Gespräch erfährst du, wo das Geld fließt.')},ko:{tx:sc('Solo oyes cortesías vacías.','You only hear empty pleasantries.','Du hörst nur leere Höflichkeiten.')}},
         {t:sc('Entablar conversación con un oficial','Strike up a conversation with an officer','Einen Offizier ansprechen'),sk:'neg',d:1,ok:{job:1,cb:20000,tx:sc('Te ofrece un trabajo discreto y una propina.','He offers you a discreet job and a tip.','Er bietet dir einen diskreten Job und ein Trinkgeld an.')},ko:{tx:sc('Te ignora con educación.','He ignores you politely.','Er ignoriert dich höflich.')}},
         {t:sc('Pasear sin prisa','Stroll without hurry','Ohne Eile spazieren'),none:1}],
   mid:[{t:sc('Medirte con los mejores del lugar','Test yourself against the best here','Dich mit den Besten hier messen'),sk:'gun',d:1,ok:{skill:1,xp:10,tx:sc('Tu desempeño llama la atención y aprendes algo nuevo.','Your performance draws attention and you learn something new.','Deine Leistung erregt Aufmerksamkeit und du lernst etwas Neues.')},ko:{tx:sc('Te superan con holgura. Aprendes humildad.','You are comfortably outclassed. You learn humility.','Du wirst deutlich übertroffen. Du lernst Demut.')}},
         {t:sc('Ofrecer tus servicios como instructor','Offer your services as an instructor','Deine Dienste als Ausbilder anbieten'),sk:'ldr',d:1,ok:{recruit:1,rep:1,tx:sc('Un alumno aventajado quiere unirse a ti.','A gifted student wants to join you.','Ein begabter Schüler will sich dir anschließen.')},ko:{tx:sc('Nadie te toma en serio.','Nobody takes you seriously.','Niemand nimmt dich ernst.')}},
         {t:sc('Marcharte','Leave','Gehen'),none:1}],
   high:[{t:sc('Pedir audiencia con la corte','Request an audience with the court','Um eine Audienz am Hof bitten'),sk:'neg',d:2,ok:{rep:3,cb:150000,rumor:1,tx:sc('Un consejero te encarga cuidar los intereses del reino: pago y buenos contactos.','A counsellor entrusts you with the realm’s interests: pay and good contacts.','Ein Berater vertraut dir die Interessen des Reiches an: Bezahlung und gute Kontakte.')},ko:{rep:-1,tx:sc('El chambelán te despide con frialdad.','The chamberlain dismisses you coldly.','Der Kämmerer verabschiedet dich kühl.')}},
         {t:sc('Presentar un informe de tus campañas','Present a report of your campaigns','Einen Bericht über deine Feldzüge vorlegen'),sk:'tac',d:1,ok:{xp:20,rep:2,tx:sc('Los oficiales toman nota de tu experiencia.','The officers take note of your experience.','Die Offiziere nehmen deine Erfahrung zur Kenntnis.')},ko:{tx:sc('Te escuchan sin demasiado interés.','They listen without much interest.','Sie hören ohne großes Interesse zu.')}},
         {t:sc('Marcharte con respeto','Leave respectfully','Respektvoll gehen'),none:1}]}[tier];
  let oo=O;
  if(lm.sol){const k=lm.rep>=50?3:lm.rep>=25?2:1;oo=[
    {t:sc('Hablar con los aficionados','Talk to the fans','Mit den Fans reden'),sk:'cal',d:1,ok:{rumor:1,cb:4000*k,tx:sc('Entre apuestas y chismes te enteras de quién paga bien por pilotos.','Between bets and gossip you learn who pays well for pilots.','Zwischen Wetten und Klatsch erfährst du, wer Piloten gut bezahlt.')},ko:{tx:sc('Solo quieren hablar de sus favoritos.','They only want to talk about their favourites.','Sie wollen nur über ihre Favoriten reden.')}},
    {t:sc('Buscar un patrocinador','Look for a sponsor','Einen Sponsor suchen'),sk:'neg',d:k,ok:{fame:2*k,cb:20000*k,tx:sc('Un patrocinador toma nota de tu nombre y te adelanta unos fondos.','A sponsor notes your name and advances you some funds.','Ein Sponsor notiert deinen Namen und gibt dir einen Vorschuss.')},ko:{tx:sc('Te piden resultados antes de hablar de dinero.','They want results before talking money.','Sie wollen Ergebnisse, bevor sie über Geld reden.')}},
    {t:sc('Estudiar los combates','Study the bouts','Die Kämpfe studieren'),sk:'tac',d:1,ok:{xp:6*k,skill:k>1?1:0,tx:sc('Tomas notas de cada táctica de los combatientes.','You take notes on every fighter’s tactics.','Du machst dir Notizen zu den Taktiken der Kämpfer.')},ko:{tx:sc('Se te escapan los detalles entre el ruido.','The details slip away in the noise.','Die Einzelheiten gehen im Lärm unter.')}},
    {t:sc('Marcharte','Leave','Gehen'),none:1}];}
  return {id:'lm_'+lm.id,ok:()=>true,t:LT(lm.n),tx:LT(lm.tx),art:lmArt(lm.id,0,LT(lm.n)),o:oo};
}
{const _cm=cityMap;cityMap=function(){cityWalkMap();};}
Object.assign(ACT,{
  cwalk(d,el,e){
    if(!CW||!outLive()||!e)return;const svg=document.getElementById('cwsvg');if(!svg)return;
    const r=svg.getBoundingClientRect(),m=CW.m;if(!r.width)return;
    const tx=Math.floor((e.clientX-r.left)/r.width*m.W),ty=Math.floor((e.clientY-r.top)/r.height*m.H);
    cityTap(tx,ty);
  },
  lmback(){closeModal();cityBack();},
  lmsneak(d){const b=CW.m.blocks.find(x=>x.id===d.id);if(!b)return;const a=stActor?stActor('cal',2):S.warriors[0];
    const ev=rpgRoll(a,rpgCheck(a,'cal',2));closeModal();
    if(ev.ok){modal(`<h3>${esc(LT(b.lm.n))}</h3>${reportHTML([ev])}<p>${LT(L3('Te cuelas entre el personal de servicio y entras sin que nadie lo note.','You slip in among the service staff and enter unnoticed.','Du schlüpfst unter das Dienstpersonal und gelangst unbemerkt hinein.'))}</p><div class="btns last"><button class="btn pri" data-act="lmforce" data-id="${b.id}">${LT(L3('Entrar','Enter','Eintreten'))}</button></div>`,true);}
    else{S.rep=Math.max(0,S.rep-1);save();modal(`<h3>${esc(LT(b.lm.n))}</h3>${reportHTML([ev])}<p>${LT(L3('Te sorprenden y te acompañan a la salida. Tu reputación sufre un poco.','You are caught and escorted out. Your reputation suffers slightly.','Man ertappt dich und begleitet dich hinaus. Dein Ruf leidet ein wenig.'))}</p><div class="btns last"><button class="btn pri" data-act="lmback">${LT(L3('Volver','Back','Zurück'))}</button></div>`,true);}},
  lmforce(d){const b=CW.m.blocks.find(x=>x.id===d.id),o=S.out;closeModal();if(o.slot>=3)return cityBack();o.slot++;o.vis.push(b.id);save();startScene(lmScene(b.lm));}
});


/* ---- encuentros casuales en la calle (no gastan franja) ---- */
function cityEncScene(){
  const sc=(es,en,de)=>LT(L3(es,en,de)),famous=effRep()>=30;
  const pool=[];
  if(famous)pool.push({id:'enc_fan',t:sc('Un admirador','An admirer','Ein Bewunderer'),tx:sc('Un chaval te reconoce en plena calle: «¡Eres tú! ¡Vi tu último combate en las noticias!»','A kid recognises you in the street: “It’s you! I saw your last fight on the news!”','Ein Junge erkennt dich auf der Straße: „Du bist es! Ich habe deinen letzten Kampf in den Nachrichten gesehen!“'),o:[
    {t:sc('Firmar un autógrafo','Sign an autograph','Ein Autogramm geben'),none:0,ok:{rep:1,tx:sc('La noticia corre por el barrio. Tu nombre suena un poco más.','Word spreads round the neighbourhood. Your name rings a little louder.','Die Nachricht verbreitet sich im Viertel. Dein Name klingt etwas lauter.')},ko:{tx:''},sk:'cal',d:0},
    {t:sc('Charlar con él y su familia','Chat with him and his family','Mit ihm und seiner Familie plaudern'),sk:'cal',d:1,ok:{rumor:1,cb:8000,tx:sc('Su tío trabaja en el puerto y te cuenta quién busca lanzas, además de darte una propina.','His uncle works at the port and tells you who is hiring lances, and tips you.','Sein Onkel arbeitet im Hafen und erzählt dir, wer Lanzen sucht, und gibt dir ein Trinkgeld.')},ko:{tx:sc('Se pone tímido y se esconde tras su madre.','He turns shy and hides behind his mother.','Er wird schüchtern und versteckt sich hinter seiner Mutter.')}},
    {t:sc('Seguir tu camino','Walk on','Weitergehen'),none:1}]});
  pool.push({id:'enc_info',t:sc('Un informador','An informant','Ein Informant'),tx:sc('Un tipo de gabardina te corta el paso y baja la voz: «Sé de gente que paga bien por soldados discretos…»','A man in a trench coat blocks your way and lowers his voice: “I know people who pay well for discreet soldiers…”','Ein Mann im Trenchcoat versperrt dir den Weg und senkt die Stimme: „Ich kenne Leute, die diskrete Soldaten gut bezahlen …“'),o:[
    {t:sc('Escucharle con atención','Hear him out','Ihn aufmerksam anhören'),sk:'neg',d:1,ok:{job:1,tx:sc('Te pasa un nombre y un lugar. Un trabajo nuevo se abre en Trabajos locales.','He hands you a name and a place. A new job appears under Local jobs.','Er nennt dir einen Namen und einen Ort. Ein neuer Job erscheint unter Lokale Aufträge.')},ko:{cb:-4000,tx:sc('Era un timador: te vende humo por 4.000 C.','He was a con man: he sells you smoke for 4,000 C.','Er war ein Betrüger: Er verkauft dir heiße Luft für 4.000 C.')}},
    {t:sc('Ignorarle','Ignore him','Ihn ignorieren'),none:1}]});
  pool.push({id:'enc_thief',t:sc('Un carterista','A pickpocket','Ein Taschendieb'),tx:sc('Notas un tirón en el cinturón: un chaval sale corriendo con tu cartera.','You feel a tug at your belt: a youth bolts off with your wallet.','Du spürst einen Ruck am Gürtel: Ein Junge rennt mit deiner Börse davon.'),o:[
    {t:sc('Perseguirle','Chase him','Ihn verfolgen'),sk:'gun',d:1,ok:{rep:1,cb:3000,tx:sc('Lo alcanzas en un callejón; devuelve la cartera y algo más por el susto.','You catch him in an alley; he returns the wallet and a bit more for the fright.','Du holst ihn in einer Gasse ein; er gibt die Börse und etwas mehr zurück.')},ko:{cb:-6000,tx:sc('Se pierde entre la gente. Pierdes 6.000 C.','He vanishes into the crowd. You lose 6,000 C.','Er verschwindet in der Menge. Du verlierst 6.000 C.')}},
    {t:sc('Dejarlo ir','Let him go','Ihn laufen lassen'),none:0,ok:{cb:-6000,tx:sc('Un mal trago. Pierdes 6.000 C.','A bad moment. You lose 6,000 C.','Ärgerlich. Du verlierst 6.000 C.')},ko:{tx:''},sk:'cal',d:-9}]});
  pool.push({id:'enc_vet',t:sc('Un veterano','A veteran','Ein Veteran'),tx:sc('Un antiguo MechWarrior con una pierna biónica pide unas monedas junto a un puesto de comida.','A former MechWarrior with a bionic leg asks for coins by a food stall.','Ein ehemaliger MechWarrior mit Beinprothese bittet an einem Imbiss um Münzen.'),o:[
    {t:sc('Invitarle a comer y hablar','Buy him a meal and talk','Ihn zum Essen einladen und reden'),sk:'ldr',d:1,ok:{recruit:1,cb:-2000,tx:sc('Aún conserva buenos reflejos. Quiere volver a un cockpit… contigo.','He still has sharp reflexes. He wants a cockpit again… with you.','Er hat noch scharfe Reflexe. Er will wieder in ein Cockpit … mit dir.')},ko:{cb:-2000,tx:sc('Come, agradece y se marcha sin más.','He eats, thanks you and leaves.','Er isst, dankt dir und geht.')}},
    {t:sc('Darle unas monedas','Give him some coins','Ihm ein paar Münzen geben'),none:0,ok:{cb:-500,rep:0,tx:sc('Asiente con la cabeza, agradecido.','He nods, grateful.','Er nickt dankbar.')},ko:{tx:''},sk:'cal',d:-9},
    {t:sc('Seguir tu camino','Walk on','Weitergehen'),none:1}]});
  pool.push({id:'enc_find',t:sc('Un golpe de suerte','A stroke of luck','Ein Glücksfall'),tx:sc('Entre los adoquines brilla algo: una cartera olvidada en un banco.','Something glints between the paving stones: a wallet forgotten on a bench.','Zwischen den Pflastersteinen blitzt etwas: eine vergessene Börse auf einer Bank.'),o:[
    {t:sc('Quedártela','Keep it','Behalten'),none:0,ok:{cb:12000,tx:sc('Dentro hay 12.000 C. Nadie mira.','Inside are 12,000 C. Nobody is watching.','Darin sind 12.000 C. Niemand sieht zu.')},ko:{tx:''},sk:'cal',d:-9},
    {t:sc('Entregarla a la policía','Hand it to the police','Der Polizei übergeben'),none:0,ok:{rep:2,tx:sc('El dueño es un funcionario agradecido: tu nombre queda anotado.','The owner is a grateful official: your name is noted.','Der Besitzer ist ein dankbarer Beamter: Dein Name wird notiert.')},ko:{tx:''},sk:'cal',d:-9}]});
  pool.push({id:'enc_brawl',t:sc('Pelea callejera','Street brawl','Straßenschlägerei'),tx:sc('Unos matones acosan a un tendero. La gente mira a otro lado.','Some thugs are harassing a shopkeeper. People look the other way.','Ein paar Schläger bedrängen einen Ladenbesitzer. Die Leute schauen weg.'),o:[
    {t:sc('Intervenir','Step in','Eingreifen'),sk:'gun',d:1,ok:{rep:1,xp:6,tx:sc('Los espantas. El tendero te regala una cena y su gratitud.','You scare them off. The shopkeeper gives you a dinner and his thanks.','Du vertreibst sie. Der Ladenbesitzer schenkt dir ein Essen und seinen Dank.')},ko:{w:1,tx:sc('Te llevas unos golpes antes de que huyan.','You take a few blows before they flee.','Du steckst ein paar Schläge ein, bevor sie fliehen.')}},
    {t:sc('Pasar de largo','Walk past','Vorbeigehen'),none:1}]});
  if(Math.random()<.35){const r=stRumorScene();if(r)return r;}
  return pick(pool);
}
function cityEnc(len,force){
  const o=S&&S.out;if(!o||!outLive()||!S.warriors.length||SC||B)return false;
  if(!force){if((o.enc||0)>=2||Math.random()>Math.min(.3,len/700))return false;}
  o.enc=(o.enc||0)+1;const sc=cityEncScene();if(!sc)return false;
  cityCap(LT(L3('Algo te sale al paso…','Something crosses your path…','Etwas kommt dir in den Weg…')));
  startScene(sc);return true;
}
