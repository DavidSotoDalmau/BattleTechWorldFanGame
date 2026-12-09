/* ====== VARIEDAD EN LA CIUDAD: más escenas por lugar, algunas según tu situación; no se repiten las últimas ======
   formato: [id, lugar, [título es,en], [texto es,en], condición|null, [[opción es,en], hab, dif, fxOK, [ok es,en], fxKO, [ko es,en]]...] */
const CV=[
['cf3','cafe',['Una estudiante de periodismo','A journalism student'],['Una estudiante te pide una entrevista sobre la vida mercenaria para su revista.','A student asks you for an interview about the mercenary life for her magazine.'],null,[
 [['Contestar con encanto','Answer with charm'],'neg',0,{rep:1},['El artículo te deja en buen lugar.','The article makes you look good.'],{rep:-1},['Se te escapa un comentario desafortunado.','An unfortunate remark slips out.']],
 [['Aprovechar para sonsacarle fuentes','Pump her for sources'],'cal',1,{rumor:1},['Sus contactos saben dónde hay trabajo.','Her contacts know where the work is.'],{},['No suelta prenda.','She gives nothing away.']],
 [['Declinar con educación','Politely decline'],null]]],
['cf4','cafe',['Una cartera olvidada','A forgotten wallet'],['Alguien ha dejado una cartera sobre la mesa de al lado.','Someone left a wallet on the next table.'],null,[
 [['Buscar a su dueño','Track down the owner'],'inv',0,{rep:1,cb:15000},['Su dueño te lo agradece con una recompensa.','The owner thanks you with a reward.'],{},['Lo dejas en el mostrador y te olvidas.','You leave it at the counter and forget it.']],
 [['Quedártela discretamente','Pocket it quietly'],'pre',1,{cb:40000},['Nadie te ve y tu bolsillo lo agradece.','Nobody sees you.'],{rep:-1,cb:-10000},['Te pillan con las manos en la masa.','You are caught red-handed.']],
 [['Ignorarla','Ignore it'],null]]],
['cf5','cafe',['Alguien pregunta por ti','Someone is asking about you'],['El camarero susurra que un desconocido lleva días preguntando por tu unidad.','The waiter whispers that a stranger has been asking about your unit for days.'],()=>S.nem&&S.nem.length,[
 [['Seguirle la pista','Follow his trail'],'tkr',1,{nemhint:1},['Das con el mensajero y le sacas información útil.','You find the messenger and get useful information.'],{nemspot:1},['Se da cuenta y avisa a su jefe.','He notices and warns his boss.']],
 [['Dejar que se acerque','Let him come closer'],'prc',1,{xp:4},['Te preparas bien para lo que venga.','You prepare well for what comes.'],{},['No averiguas nada.','You learn nothing.']],
 [['Pasar del tema','Drop it'],null]]],
['ch2','chatar',['Un niño con un cacharro','A kid with a gadget'],['Un niño te enseña un cacharro que montó con restos de mech. Funciona a medias.','A kid shows you a gadget made from mech scraps. It half works.'],null,[
 [['Arreglarlo con él','Fix it together'],'tec',0,{xp:5,rep:1},['Aprendéis los dos algo útil.','You both learn something useful.'],{},['Se rompe del todo, pero el niño se ríe.','It breaks for good, but the kid laughs.']],
 [['Comprarle los componentes','Buy the parts'],'apr',1,{patch:1},['Hay piezas aprovechables.','There are salvageable parts.'],{cb:-15000},['Pagas por chatarra.','You pay for junk.']],
 [['Seguir tu camino','Walk on'],null]]],
['ch3','chatar',['Subasta improvisada','Impromptu auction'],['Un chatarrero subasta un lote «sin abrir» a voces.','A scrapper shouts out a “sealed” lot at auction.'],null,[
 [['Pujar fuerte','Bid hard'],'neg',1,{item:1},['Ganas y dentro hay buen equipo.','You win and there is good gear inside.'],{cb:-40000},['Pagas de más por cables viejos.','You overpay for old cables.']],
 [['Tasar el lote antes','Appraise the lot first'],'apr',0,{cb:25000},['Lo reventas con beneficio.','You flip it for profit.'],{},['No sacas nada en claro.','You get nothing clear.']],
 [['Mirar y marcharte','Just watch'],null]]],
['am2','armeria',['El armero necesita un favor','The gunsmith needs a favour'],['El armero busca a alguien que pruebe un lote de armas recién reparadas.','The gunsmith needs someone to test a batch of freshly repaired weapons.'],null,[
 [['Probarlas en el campo de tiro','Test them on the range'],'arm',0,{cb:20000,xp:3},['Todas funcionan y te paga.','All work and he pays you.'],{w:1},['Una se encasquilla y te lastima.','One jams and hurts you.']],
 [['Revisarlas por dentro','Inspect them inside'],'tec',1,{item:1},['Te regala una pieza.','He gifts you a piece.'],{},['No ves el defecto.','You miss the defect.']],
 [['Decir que no','Say no'],null]]],
['cl3','clinica',['Brote en el barrio','Outbreak in the neighbourhood'],['La clínica se llena: una fiebre extraña se extiende por el distrito.','The clinic fills up: a strange fever spreads through the district.'],null,[
 [['Ayudar a atender','Help treat patients'],'med',1,{rep:2,xp:5},['Contienes el brote y el barrio te lo agradece.','You contain the outbreak and the neighbourhood thanks you.'],{w:1},['Te contagias y pasas unos días mal.','You catch it and spend rough days.']],
 [['Organizar un cordón','Organise a cordon'],'ldr',1,{rep:1},['La gente colabora.','People cooperate.'],{},['Nadie hace caso.','Nobody listens.']],
 [['Mantenerte al margen','Keep out'],null]]],
['tb3','taberna',['Concurso de historias','Storytelling contest'],['La taberna celebra un concurso: quien cuente mejor su batalla, bebe gratis.','The tavern holds a contest: best battle story drinks free.'],null,[
 [['Contar una batalla épica','Tell an epic battle'],'act',1,{cb:20000,rep:1},['La sala te ovaciona.','The room cheers you.'],{rep:-1},['Se te enreda la historia.','Your tale tangles.']],
 [['Dar un discurso inspirador','Give an inspiring speech'],'ldr',1,{xp:5},['Los veteranos te toman en serio.','Veterans take you seriously.'],{},['Te ignoran.','They ignore you.']],
 [['Solo escuchar','Just listen'],null]]],
['tb4','taberna',['Un reclutador de otra unidad','A recruiter from another unit'],['Un sargento de otra unidad intenta llevarse a un buen piloto de la barra.','A sergeant from another unit is trying to poach a good pilot at the bar.'],null,[
 [['Ofrecerle algo mejor al piloto','Offer the pilot something better'],'neg',1,{recruit:1},['El piloto te sigue.','The pilot follows you.'],{rep:-1},['El sargento te humilla.','The sergeant humiliates you.']],
 [['Interrogar al sargento','Grill the sergeant'],'itg',1,{rumor:1},['Se le escapa un contrato.','A contract slips out.'],{},['Se cierra en banda.','He clams up.']],
 [['Dejarlos','Leave them'],null]]],
['br3','bar',['Un veterano con mapas','A veteran with maps'],['Un veterano borracho jura que conoce atajos secretos del planeta.','A drunk veteran swears he knows secret shortcuts on the planet.'],null,[
 [['Escucharle con paciencia','Listen patiently'],'tac',0,{xp:5},['Entre divagaciones hay verdad útil.','There is useful truth among the rambling.'],{},['Solo son batallitas.','Just war stories.']],
 [['Invitarle y sonsacarle','Buy him drinks and probe'],'cal',1,{job:1},['Te habla de un trabajo.','He tells you of a job.'],{cb:-10000},['Se duerme sobre la barra.','He falls asleep on the bar.']],
 [['Pasar','Pass'],null]]],
['br4','bar',['Partida de dados','Dice game'],['Los dados ruedan en una mesa del fondo. Alguien te hace sitio.','Dice roll at a back table. Someone makes room.'],null,[
 [['Jugar limpio','Play fair'],'cal',1,{cb:30000},['Tienes suerte.','You get lucky.'],{cb:-20000},['Los dados te dan la espalda.','The dice turn on you.']],
 [['Descubrir los dados trucados','Spot the loaded dice'],'prc',1,{cb:50000,rep:1},['Los desenmascaras y te llevas el bote.','You expose them and take the pot.'],{w:1},['Se enfadan contigo.','They get angry with you.']],
 [['Rechazar','Decline'],null]]],
['ds3','disco',['El DJ necesita ayuda','The DJ needs help'],['El equipo de sonido falla en plena noche y el dueño está desesperado.','The sound system fails mid-night and the owner is desperate.'],null,[
 [['Reparar la mesa de mezclas','Repair the mixing board'],'tec',1,{cb:35000,rep:1},['Vuelve la música y te pagan.','Music returns and you get paid.'],{},['Fundes algo más.','You fry something else.']],
 [['Reconfigurar el sistema','Reconfigure the system'],'cmp',1,{cb:25000},['Arreglas el software.','You fix the software.'],{},['El problema es otro.','The problem is elsewhere.']],
 [['Bailar y olvidarte','Dance it off'],null]]],
['cs2','casino',['Un crupier sospechoso','A suspicious dealer'],['Algo no cuadra en una mesa: el crupier gana demasiado a menudo.','Something is off at a table: the dealer wins too often.'],null,[
 [['Vigilarle de cerca','Watch him closely'],'prc',1,{cb:60000},['Cazas la trampa y la casa te premia.','You catch the cheat and the house rewards you.'],{rep:-1},['Te acusan de tramposo a ti.','You get accused instead.']],
 [['Investigar la mesa','Investigate the table'],'inv',1,{rep:1,cb:30000},['Hay un mecanismo oculto.','There is a hidden mechanism.'],{},['No encuentras nada.','You find nothing.']],
 [['Jugar sin más','Just play'],null]]],
['ca2','callejon',['Médico clandestino','Back-alley doctor'],['Un médico sin licencia ofrece curas baratas, sin preguntas.','An unlicensed doctor offers cheap treatment, no questions.'],null,[
 [['Pedirle que te cure','Ask him to treat you'],'neg',0,{heal:1},['Te recompone a buen precio.','He patches you up cheaply.'],{cb:-20000,w:1},['Su remedio te sienta fatal.','His remedy goes badly.']],
 [['Echarle una mano','Lend a hand'],'med',1,{xp:5,rumor:1},['Te lo agradece con información.','He thanks you with information.'],{},['Estorbas más que ayudas.','You hinder more than help.']],
 [['Alejarte','Walk away'],null]]],
['ca3','callejon',['Un mensajero herido','A wounded courier'],['Un mensajero sangra contra la pared con un paquete bajo el brazo.','A courier bleeds against a wall with a package under his arm.'],null,[
 [['Estabilizarle','Stabilise him'],'srg',1,{job:1,rep:1},['Te debe un favor y un trabajo.','He owes you a favour and a job.'],{w:1},['Se te muere entre las manos.','He dies in your hands.']],
 [['Primeros auxilios','First aid'],'med',0,{rep:1},['Se salva.','He survives.'],{},['Poco puedes hacer.','Not much you can do.']],
 [['No meterte','Stay out'],null]]],
['hp2','hpg',['Cola de mensajes','Message queue'],['La estación HPG tiene un atasco y los operadores piden ayuda para ordenar mensajes.','The HPG station is jammed and operators want help sorting messages.'],null,[
 [['Ordenar el flujo','Sort the flow'],'cmp',0,{rumor:1},['Entre los mensajes ves ofertas.','Among the messages you see offers.'],{},['Todo es burocracia.','All bureaucracy.']],
 [['Descifrar lo cifrado','Decode the encrypted'],'crp',1,{cb:40000},['Cobras por tu discreción.','You get paid for discretion.'],{rep:-1},['Te pillan fisgando.','You are caught snooping.']],
 [['Irte','Leave'],null]]],
['pu2','puerto',['Capitán de carga','Cargo captain'],['Un capitán de carga pierde a su navegante y necesita una ruta ya.','A cargo captain lost his navigator and needs a route now.'],null,[
 [['Calcular la ruta','Plot the route'],'nav',1,{cb:30000,job:'crg'},['Te paga y te ofrece más trabajo.','He pays you and offers more work.'],{},['Tu cálculo falla.','Your numbers fail.']],
 [['Negociar tu parte','Negotiate your cut'],'neg',1,{cb:40000},['Cobras bien.','You earn well.'],{rep:-1},['Se ofende.','He is offended.']],
 [['Declinar','Decline'],null]]],
['pu3','puerto',['Huelga de estibadores','Dockers on strike'],['Los estibadores se plantan y el puerto se paraliza.','Dockers down tools and the port freezes.'],null,[
 [['Mediar en el conflicto','Mediate'],'pro',1,{rep:2},['Consigues un acuerdo digno.','You broker a decent deal.'],{rep:-1},['Ambos bandos te culpan.','Both sides blame you.']],
 [['Liderar la negociación','Lead the talks'],'ldr',1,{cb:20000,rep:1},['Te ganas el respeto del muelle.','You earn the dock’s respect.'],{},['Nadie te escucha.','Nobody listens.']],
 [['Rodear el piquete','Skirt the picket'],null]]],
['gy2','gym',['Un novato con ganas','An eager rookie'],['Un piloto novato te pide que le enseñes algo en el simulador.','A rookie pilot asks you to teach him something in the simulator.'],null,[
 [['Entrenarle','Train him'],'tra',0,{xp:8},['Aprende rápido y tú también.','He learns fast and so do you.'],{},['No cuajan sus lecciones.','The lessons do not stick.']],
 [['Retarle a un duelo','Challenge him to a duel'],'pil',0,{cb:20000,xp:3},['Le ganas y cobras la apuesta.','You win and collect the bet.'],{cb:-15000},['Te gana el novato.','The rookie beats you.']],
 [['Rehusar','Decline'],null]]],
['gy3','gym',['Torneo de simuladores','Simulator tournament'],['Hay un torneo rápido en el gimnasio. Premio en metálico.','A quick tournament runs at the gym. Cash prize.'],null,[
 [['Inscribirte como piloto','Enter as a pilot'],'pil',1,{cb:40000,rep:1},['Ganas el torneo.','You win the tournament.'],{cb:-10000},['Caes en cuartos.','You fall in the quarter-finals.']],
 [['Apostar a tu puntería','Bet on marksmanship'],'gun',1,{cb:40000},['Aciertas todo.','You hit everything.'],{cb:-10000},['Fallas las dianas.','You miss the targets.']],
 [['Mirar','Watch'],null]]],
['pq2','parque',['Una partida de ajedrez','A chess game'],['Un anciano te reta a una partida en un banco del parque.','An old man challenges you to a chess game on a park bench.'],null,[
 [['Jugar a ganar','Play to win'],'stg',1,{xp:6,rumor:1},['Gana tu estrategia y él te cuenta algo.','Your strategy wins and he tells you something.'],{},['Te da jaque en diez jugadas.','He checkmates you in ten moves.']],
 [['Jugar y charlar','Play and chat'],'cal',0,{rumor:1},['Te hace una confidencia.','He makes a confidence.'],{},['Solo habla de su nieta.','He only talks about his granddaughter.']],
 [['Declinar','Decline'],null]]],
['pq3','parque',['Un perro perdido','A lost dog'],['Una niña llora porque su perro se ha escapado.','A girl is crying because her dog ran away.'],null,[
 [['Buscarlo con calma','Search calmly'],'tkr',0,{rep:1,cb:10000},['Lo encuentras y te lo agradecen.','You find him and they thank you.'],{},['Se hace de noche sin éxito.','Night falls without success.']],
 [['Llamarlo con tacto','Call him gently'],'ani',0,{rep:1},['El perro acude.','The dog comes.'],{},['Huye más lejos.','He runs further.']],
 [['Pasar de largo','Walk past'],null]]],
['mk2','mercado',['Un carterista','A pickpocket'],['Notas una mano rozando tu bolsillo entre la multitud.','You feel a hand brush your pocket in the crowd.'],null,[
 [['Pillarle la mano','Catch his hand'],'prc',1,{xp:4,rep:1},['Le devuelves el susto.','You give him a scare.'],{cb:-12000},['Te limpia el bolsillo.','He empties your pocket.']],
 [['Reducirle','Subdue him'],'mar',1,{cb:15000,rep:1},['Los vendedores te recompensan.','Merchants reward you.'],{w:1},['Se escapa dándote un golpe.','He escapes with a punch.']],
 [['Ignorar','Ignore'],null]]],
['mk3','mercado',['Un puesto de rarezas','A stall of oddities'],['Un tendero vende rarezas «de otros mundos».','A trader sells “off-world” oddities.'],null,[
 [['Tasar las rarezas','Appraise the oddities'],'apr',1,{item:1},['Entre las baratijas, algo de valor.','Among the trinkets, something valuable.'],{cb:-20000},['Todo es imitación.','All imitations.']],
 [['Preguntar por el origen','Ask about the origin'],'cal',0,{rumor:1},['Te habla de un contrato lejano.','He tells you of a distant contract.'],{},['Evita responder.','He avoids answering.']],
 [['Pasar de largo','Walk on'],null]]]
];
(function(){
  const mk=r=>{const [id,,ti,tx,cond,ops]=r,L=a=>LT(L3(a[0],a[1],a[1]));
    return ()=>({t:L(ti),tx:L(tx),ok:cond||(()=>true),o:ops.map(o=>o[1]===null?{t:L(o[0]),none:1}:{t:L(o[0]),sk:o[1],d:o[2],ok:{...o[3],tx:L(o[4])},ko:{...o[5],tx:L(o[6])}})});};
  CV.forEach(r=>{CSC[r[0]]=mk(r);const p=POIS.find(x=>x.id===r[1]);if(p&&!p.sc.includes(r[0]))p.sc.push(r[0]);});
})();
