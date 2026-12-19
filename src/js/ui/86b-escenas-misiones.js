/* Escenas 3D de los seis encargos restantes: estación orbital, rescate en la montaña, escolta diplomática,
   persecución, milicia y bestia. Mismo esquema que minas/torre/desertor: 3 fases con dos puntos brillantes
   (una habilidad por punto) y un minijuego por punto. Los textos de cada punto salen del propio encargo. */
ES_OPS3.push('orbita','rescate','escolta','persec','milicia','bestia');

/* ---------- minijuegos con sentido para cada opción: motor + piel (83d) ---------- */
const Tt=a=>TX(a[0],a[1],a[2]);
const sp=(n,i,thr,run)=>({n,i,thr,run});
const cmTalk=(title,intro,lvl,rows)=>({title,intro,target:4,fails:3+Math.floor(lvl/3),hint:lvl>=2?2:0,states:rows.map(r=>({e:r[0],t:Tt(r[1])})),tones:rows.map(r=>Tt(r[2]))});
const SP6={
orbita:[
 sp([ 'minijuego: control de propulsores','minigame: thruster control','Minispiel: Schubkontrolle'],['Los propulsores de tu traje derivan. Corrígelos para mantenerte dentro del anillo mientras te acercas a la fuga.','Your suit thrusters drift. Correct them to stay inside the ring as you approach the leak.','Die Triebwerke deines Anzugs driften. Korrigiere sie, um beim Anflug im Ring zu bleiben.'],.6,
  (t,l,d,f)=>mgHold({title:t,dim:2,icon:'🧑‍🚀',zone:.24-d*.02,time:14,drift:.015+d*.004,intro:Tt(['Mantén el cursor dentro del anillo el mayor tiempo posible.','Keep the cursor inside the ring as long as you can.','Halte den Cursor möglichst lange im Ring.'])},f)),
 sp(['minijuego: ruta de menor combustible','minigame: lowest-fuel route','Minispiel: Route mit wenig Treibstoff'],['Traza la trayectoria hasta la fuga gastando el menor combustible. Los campos de escombros (☄️) la hacen casi imposible.','Plot the trajectory to the leak using as little fuel as you can. Debris fields (☄️) make it all but impossible.','Plane die Flugbahn zum Leck mit möglichst wenig Treibstoff. Trümmerfelder (☄️) machen sie fast unmöglich.'],.5,
  (t,l,d,f)=>mgRoute({title:t,icon:'🚀',goal:'🕳️',haz:'☄️',unit:TX('Combustible','Fuel','Treibstoff'),lvl:l,hint:l>=3?1:0,intro:Tt(['Toca una casilla contigua para moverte; cada casilla indica su coste. Llega a la fuga sin pasarte del presupuesto.','Tap an adjacent cell to move; each cell shows its cost. Reach the leak without exceeding the budget.','Tippe ein benachbartes Feld an; jedes zeigt seine Kosten. Erreiche das Leck, ohne das Budget zu überschreiten.'])},f)),
 sp(['minijuego: reconectar el arnés','minigame: reconnect the harness','Minispiel: Kabelbaum verbinden'],['El arnés del panel dañado se ha soltado. Conecta cada borne con su pareja antes de que se agote el aire del módulo.','The damaged panel’s harness has come loose. Connect each terminal to its match before the module’s air runs out.','Der Kabelbaum der beschädigten Tafel hat sich gelöst. Verbinde jede Klemme mit ihrem Gegenstück, bevor die Luft im Modul ausgeht.'],.6,
  (t,l,d,f)=>mgWire({title:t,n:5,time:24+l,fails:2+Math.floor(l/2),intro:Tt(['Elige un borne a la izquierda y su pareja del mismo color a la derecha.','Pick a terminal on the left and its same-colored match on the right.','Wähle links eine Klemme und rechts die gleichfarbige.'])},f)),
 sp(['minijuego: sonda ultrasónica','minigame: ultrasonic probe','Minispiel: Ultraschallsonde'],['Pasa la sonda por el casco para localizar la microfisura: 🔥 muy cerca, 🟧 cerca, 🟦 lejos.','Sweep the probe over the hull to find the micro-crack: 🔥 very close, 🟧 close, 🟦 far.','Fahre mit der Sonde über die Hülle, um den Haarriss zu finden: 🔥 sehr nah, 🟧 nah, 🟦 fern.'],.7,
  (t,l,d,f)=>mgSearch({title:t,w:6,h:4,items:1,probes:7+Math.floor(l/2)-d,hint:1,cells:['🔩','▫️','▪️'],found:'💨',probe:TX('Sondeos','Probes','Sonden'),what:TX('Fugas','Leaks','Lecks'),intro:Tt(['Cada sondeo indica lo cerca que estás de la fuga.','Each probe tells you how close you are to the leak.','Jede Messung zeigt, wie nah du am Leck bist.'])},f)),
 sp(['minijuego: cargas de corte','minigame: cutting charges','Minispiel: Schneidladungen'],['Cada carga debe detonar en el instante justo para trocear los restos sin dañar el casco.','Each charge must fire at exactly the right instant to cut the debris without harming the hull.','Jede Ladung muss genau im richtigen Moment zünden, um die Trümmer zu zerteilen, ohne die Hülle zu beschädigen.'],.67,
  (t,l,d,f)=>mgStamp({title:t,rounds:3+(d>0?1:0),margin:l,speed:1.5+d*.25,btn:TX('Detonar','Fire','Zünden'),intro:Tt(['Pulsa cuando el indicador esté en la zona verde.','Press when the marker is in the green zone.','Drücke, wenn der Marker in der grünen Zone ist.'])},f)),
 sp(['minijuego: acoplamiento','minigame: docking','Minispiel: Andocken'],['Alinea la lanzadera con el anillo de atraque y mantenla estable hasta que enganchen los anclajes.','Align the shuttle with the docking ring and hold it steady until the clamps engage.','Richte die Fähre am Andockring aus und halte sie ruhig, bis die Klammern greifen.'],.6,
  (t,l,d,f)=>mgHold({title:t,dim:2,icon:'🛰️',zone:.15-d*.01,time:16,drift:.012+d*.003,intro:Tt(['Los propulsores son delicados: corrige con pulsos cortos.','The thrusters are delicate: correct with short bursts.','Die Triebwerke sind empfindlich: Korrigiere mit kurzen Stößen.'])},f))],
rescate:[
 sp(['minijuego: escalada','minigame: climbing','Minispiel: Klettern'],['Elige agarres hacia la cima. Un salto largo cuesta el doble de fuerza y la roca suelta (⚠️) te la roba.','Pick holds toward the top. A long reach costs double the stamina and loose rock (⚠️) drains it.','Wähle Griffe bis zum Gipfel. Ein weiter Zug kostet doppelte Kraft, loses Gestein (⚠️) raubt sie dir.'],.6,
  (t,l,d,f)=>mgClimb({title:t,icon:'🧗',top:'🏔️',stamina:11+l-d,hint:l>=2?1:0,intro:Tt(['Toca un agarre contiguo para subir. Llega arriba antes de quedarte sin fuerza.','Tap an adjacent hold to climb. Reach the top before you run out of stamina.','Tippe einen angrenzenden Griff an. Erreiche den Gipfel, bevor dir die Kraft ausgeht.'])},f)),
 sp(['minijuego: ruta de menor esfuerzo','minigame: lowest-effort route','Minispiel: Route mit wenig Aufwand'],['Busca el paso con menos esfuerzo hasta los mineros. Las grietas (🧊) son mortales: rodéalas.','Find the pass that costs the least effort to reach the miners. Crevasses (🧊) are deadly: go around them.','Finde den Weg mit dem geringsten Aufwand zu den Bergleuten. Gletscherspalten (🧊) sind tödlich: umgehe sie.'],.5,
  (t,l,d,f)=>mgRoute({title:t,icon:'🥾',goal:'⛏️',haz:'🧊',unit:TX('Esfuerzo','Effort','Aufwand'),lvl:l,hint:l>=3?1:0,intro:Tt(['Toca una casilla contigua para avanzar; cada una muestra su esfuerzo.','Tap an adjacent cell to advance; each shows its effort.','Tippe ein benachbartes Feld an; jedes zeigt seinen Aufwand.'])},f)),
 sp(['minijuego: pulso quirúrgico','minigame: surgical steady hand','Minispiel: ruhige Chirurgenhand'],['Con el herido en la camilla, mantén el bisturí sobre la línea de incisión sin que te tiemble el pulso.','With the patient on the stretcher, keep the scalpel on the incision line without letting your hand shake.','Halte das Skalpell am Verletzten auf der Schnittlinie, ohne dass deine Hand zittert.'],.65,
  (t,l,d,f)=>mgHold({title:t,dim:1,icon:'🔪',zone:.2-d*.02,time:12,drift:.018+d*.003,intro:Tt(['Corrige a izquierda y derecha para mantener el bisturí en la zona verde.','Correct left and right to keep the scalpel in the green zone.','Korrigiere links und rechts, um das Skalpell in der grünen Zone zu halten.'])},f)),
 sp(['minijuego: triaje de urgencia','minigame: emergency triage','Minispiel: Notfall-Triage'],['El herido se debilita por tres frentes a la vez. Aplica el tratamiento adecuado antes de que alguna constante llegue a cero.','The patient is failing on three fronts at once. Apply the right treatment before any vital reaches zero.','Der Verletzte verliert an drei Fronten zugleich. Wende die richtige Behandlung an, bevor ein Wert null erreicht.'],.7,
  (t,l,d,f)=>mgTriage({title:t,time:18,intro:Tt(['Cada tratamiento tarda en poder repetirse: reparte tu atención.','Each treatment needs time before it can be reused: split your attention.','Jede Behandlung braucht Zeit bis zur Wiederholung: Teile deine Aufmerksamkeit.']),
    vitals:[{e:'🩸',n:TX('Hemorragia','Bleeding','Blutung'),rate:3.6+d*.5},{e:'🫁',n:TX('Respiración','Breathing','Atmung'),rate:2.7+d*.4},{e:'🥶',n:TX('Temperatura','Temperature','Temperatur'),rate:2}],
    treat:[{e:'🩹',n:TX('Torniquete','Tourniquet','Aderpresse'),fix:[[0,45]],cd:2400},{e:'😮‍💨',n:TX('Despejar vía aérea','Clear airway','Atemweg freimachen'),fix:[[1,45]],cd:2400},{e:'🧣',n:TX('Manta térmica','Thermal blanket','Rettungsdecke'),fix:[[2,50]],cd:2400},{e:'💉',n:TX('Estimulante','Stimulant','Stimulans'),fix:[[0,15],[1,15],[2,15]],cost:[],cd:4200}]},f)),
 sp(['minijuego: guiar por la ladera','minigame: leading them down the slope','Minispiel: über den Hang führen'],['Guía a los supervivientes por la ladera inestable: esquiva desprendimientos y bloques de hielo. Cada golpe es un herido más.','Lead the survivors across the unstable slope: dodge rockfall and ice blocks. Every hit is another casualty.','Führe die Überlebenden über den instabilen Hang: Weiche Steinschlag und Eisblöcken aus. Jeder Treffer ist ein weiterer Verletzter.'],.6,
  (t,l,d,f)=>mgLane({title:t,icon:'🥾',obs:['🪨','🧊','❄️'],lanes:3,time:16,lives:2+Math.floor(l/3),speed:.85+d*.1,lvl:l,intro:Tt(['Sube o baja de carril para esquivar lo que cae.','Move up or down a lane to dodge what falls.','Wechsle die Spur nach oben oder unten, um auszuweichen.'])},f)),
 sp(['minijuego: brazadas','minigame: strokes','Minispiel: Schwimmzüge'],['La corriente es helada y fuerte. Da cada brazada en el momento justo para no agotarte antes de la otra orilla.','The current is icy and strong. Time each stroke right so you do not tire before the far bank.','Die Strömung ist eisig und stark. Setze jeden Zug im richtigen Moment, damit du das andere Ufer erreichst.'],.67,
  (t,l,d,f)=>mgStamp({title:t,rounds:4,margin:l,speed:1.6+d*.25,btn:TX('Brazada','Stroke','Zug'),intro:Tt(['Pulsa cuando el indicador esté en la zona verde: una brazada por acierto.','Press when the marker is in the green zone: one stroke per hit.','Drücke, wenn der Marker in der grünen Zone ist: ein Zug pro Treffer.'])},f))],
escolta:[
 sp(['minijuego: etiqueta de la corte','minigame: court etiquette','Minispiel: Hofetikette'],['Cada gesto cuenta: elige la respuesta que exige el protocolo en cada saludo.','Every gesture counts: pick the reply the protocol demands at each greeting.','Jede Geste zählt: Wähle bei jeder Begrüßung die Antwort, die das Protokoll verlangt.'],1,
  (t,l,d,f)=>mgTalk(cmTalk(t,Tt(['Lee la situación y elige la fórmula correcta.','Read the situation and choose the right formula.','Lies die Lage und wähle die richtige Formel.']),l,[
   ['🤴',['El chambelán anuncia al emisario con todos sus títulos.','The chamberlain announces the envoy with all his titles.','Der Kammerherr kündigt den Gesandten mit allen Titeln an.'],['Responder con el título completo del anfitrión','Reply with the host’s full title','Mit dem vollen Titel des Gastgebers antworten']],
   ['👑',['La anfitriona ofrece la mano con el dorso hacia arriba.','The hostess offers her hand, back facing up.','Die Gastgeberin reicht die Hand mit dem Handrücken nach oben.'],['Inclinarte sobre su mano sin tocarla','Bow over her hand without touching it','Dich über ihre Hand beugen, ohne sie zu berühren']],
   ['🍷',['Te indican un asiento lejos del emisario.','You are shown a seat far from the envoy.','Man weist dir einen Platz weit vom Gesandten zu.'],['Aceptar con una sonrisa, sin protestar','Accept with a smile, no protest','Mit einem Lächeln annehmen, ohne zu protestieren']]]),f)),
 sp(['minijuego: imponer orden','minigame: imposing order','Minispiel: Ordnung durchsetzen'],['Tu escolta está nerviosa en un palacio ajeno. Elige cómo mantener la disciplina sin un incidente.','Your escort is on edge in a foreign palace. Choose how to keep discipline without an incident.','Deine Eskorte ist in einem fremden Palast nervös. Wähle, wie du Disziplin ohne Zwischenfall hältst.'],1,
  (t,l,d,f)=>mgTalk(cmTalk(t,Tt(['Lee a cada escolta y elige la orden adecuada.','Read each escort and pick the right order.','Lies jeden Begleiter und wähle den passenden Befehl.']),l,[
   ['😡',['Dos escoltas discuten a gritos en el vestíbulo.','Two escorts shout at each other in the lobby.','Zwei Begleiter streiten laut in der Eingangshalle.'],['Cortarlos con una orden seca','Cut them off with a sharp order','Mit einem knappen Befehl unterbrechen']],
   ['😰',['Un joven de la guardia no sabe dónde ponerse.','A young guard does not know where to stand.','Ein junger Gardist weiß nicht, wohin mit sich.'],['Darle un puesto y una tarea concreta','Give him a post and a clear task','Ihm einen Posten und eine klare Aufgabe geben']],
   ['😏',['Un veterano cuestiona tu autoridad ante los demás.','A veteran questions your authority in front of the rest.','Ein Veteran stellt deine Autorität vor den anderen infrage.'],['Pedirle consejo en público','Ask his advice in public','Ihn öffentlich um Rat fragen']]]),f)),
 sp(['minijuego: disimular la ofensa','minigame: hiding the offense','Minispiel: Beleidigung überspielen'],['El emisario no puede ofenderse. Elige cómo encajar cada provocación sin perder la sonrisa.','The envoy cannot take offense. Choose how to absorb each provocation without losing the smile.','Der Gesandte darf sich nicht beleidigen lassen. Wähle, wie du jede Provokation mit einem Lächeln hinnimmst.'],1,
  (t,l,d,f)=>mgTalk(cmTalk(t,Tt(['Cada provocación pide una respuesta distinta.','Each provocation calls for a different reply.','Jede Provokation verlangt eine andere Antwort.']),l,[
   ['🤬',['Un invitado se burla del emisario a media voz.','A guest mocks the envoy under his breath.','Ein Gast verspottet den Gesandten halblaut.'],['Sonreír y dejarlo pasar','Smile and let it pass','Lächeln und es übergehen']],
   ['🥂',['Brindan por la caída de tu patria.','They toast the fall of your homeland.','Man trinkt auf den Untergang deiner Heimat.'],['Alzar la copa en silencio','Raise your glass in silence','Schweigend das Glas heben']],
   ['😂',['Alguien hace un chiste a costa de tu familia.','Someone cracks a joke at your family’s expense.','Jemand reißt einen Witz auf Kosten deiner Familie.'],['Devolverle el chiste con elegancia','Return the joke with elegance','Den Witz elegant zurückgeben']]]),f)),
 sp(['minijuego: reconducir la conversación','minigame: steering the conversation','Minispiel: Gespräch umlenken'],['Dos dignatarios se enzarzan y el emisario está en medio. Elige cómo desviar la conversación.','Two dignitaries are at each other’s throats with the envoy in between. Choose how to steer the conversation away.','Zwei Würdenträger geraten aneinander, der Gesandte steht dazwischen. Wähle, wie du das Gespräch umlenkst.'],1,
  (t,l,d,f)=>mgTalk(cmTalk(t,Tt(['Lee el ambiente de la mesa y elige la maniobra.','Read the mood at the table and choose the maneuver.','Lies die Stimmung am Tisch und wähle das Manöver.']),l,[
   ['🗣️',['La discusión gira en torno a un viejo agravio.','The argument circles an old grievance.','Der Streit dreht sich um eine alte Kränkung.'],['Cambiar de tema con tacto','Change the subject tactfully','Taktvoll das Thema wechseln']],
   ['😠',['Exigen una compensación por un retraso.','They demand compensation for a delay.','Man verlangt Entschädigung für eine Verspätung.'],['Ofrecer una concesión menor','Offer a small concession','Ein kleines Zugeständnis anbieten']],
   ['👀',['El tono sube y todos miran al emisario.','Voices rise and everyone looks at the envoy.','Die Stimmen werden lauter und alle sehen den Gesandten an.'],['Proponer un brindis por la paz','Propose a toast to peace','Einen Toast auf den Frieden ausbringen']]]),f)),
 sp(['minijuego: registrar la sala','minigame: searching the hall','Minispiel: Saal durchsuchen'],['Revisa la sala y sus accesos antes de la cena. Hay algo que no debería estar allí.','Check the hall and its entrances before dinner. Something is there that should not be.','Prüfe den Saal und die Zugänge vor dem Essen. Etwas ist dort, das nicht hinein gehört.'],.7,
  (t,l,d,f)=>mgSearch({title:t,w:6,h:4,items:2,probes:9+Math.floor(l/2)-d,hint:l>=2?1:0,cells:['🪑','🖼️','🕯️','🚪','🪟','🛋️','🌸'],found:'🎙️',probe:TX('Inspecciones','Inspections','Kontrollen'),what:TX('Hallazgos','Finds','Funde'),intro:Tt(['Toca un rincón para inspeccionarlo. Tienes pocas inspecciones.','Tap a spot to inspect it. You have few inspections.','Tippe eine Stelle an, um sie zu prüfen. Du hast nur wenige Kontrollen.'])},f)),
 sp(['minijuego: vigilar a los invitados','minigame: watching the guests','Minispiel: Gäste beobachten'],['Mira con disimulo a los invitados: quien se delata con gestos nerviosos puede ser el culpable. Un aviso en falso sería un incidente.','Discreetly watch the guests: whoever gives himself away with nervous gestures may be the culprit. A false alarm would be an incident.','Beobachte die Gäste unauffällig: Wer sich durch nervöse Gesten verrät, könnte der Täter sein. Ein falscher Alarm wäre ein Zwischenfall.'],.7,
  (t,l,d,f)=>mgObserve({title:t,n:8,sus:2,time:22+l,lvl:l,tells:[TX('👀 mira la salida','👀 eyes the exit','👀 blickt zum Ausgang'),TX('🧤 mano bajo la chaqueta','🧤 hand in jacket','🧤 Hand unter dem Jackett'),TX('💧 suda','💧 sweating','💧 schwitzt'),TX('📱 mensajea a escondidas','📱 texts in secret','📱 schreibt heimlich')],calm:[TX('🍷 bebe','🍷 drinking','🍷 trinkt'),TX('🗣️ charla','🗣️ chatting','🗣️ plaudert'),TX('😄 ríe','😄 laughing','😄 lacht'),TX('🍽️ come','🍽️ eating','🍽️ isst')],alarm:TX('Dar aviso','Raise the alarm','Alarm geben'),intro:Tt(['Marca a quien se delate y pulsa «Dar aviso». Marcar a un inocente resta.','Mark whoever gives himself away and press “Raise the alarm”. Marking an innocent costs points.','Markiere, wer sich verrät, und drücke „Alarm geben“. Einen Unschuldigen zu markieren kostet Punkte.'])},f))],
persec:[
 sp(['minijuego: persecución en coche','minigame: car chase','Minispiel: Verfolgungsjagd im Auto'],['Esquiva el tráfico y los obstáculos sin perder de vista al fugitivo.','Weave through traffic and obstacles without losing sight of the fugitive.','Weiche dem Verkehr und den Hindernissen aus, ohne den Flüchtigen aus den Augen zu verlieren.'],.6,
  (t,l,d,f)=>mgDrive({title:t,df:d,time:60,need:16,intro:Tt(['Conduces desde el volante: acércate al fugitivo y mantente pegado a él sin chocar con el tráfico ni con lo que suelta.','You drive from the wheel: close in on the fugitive and stay on him without hitting traffic or what he drops.','Du fährst am Steuer: Komm an den Flüchtigen heran und bleib dran, ohne Verkehr oder seine Hindernisse zu rammen.'])},f)),
 sp(['minijuego: carrera a pie','minigame: foot chase','Minispiel: Verfolgung zu Fuß'],['El fugitivo corre calle abajo entre puestos y cajas. Esquiva lo que arroja a su paso.','The fugitive runs down the street among stalls and crates. Dodge what he throws in your path.','Der Flüchtige rennt zwischen Ständen und Kisten die Straße hinunter. Weiche dem aus, was er dir in den Weg wirft.'],.6,
  (t,l,d,f)=>mgLane({title:t,icon:'🏃',obs:['📦','🧺','🚲','🥫'],lanes:3,time:15,lives:2+Math.floor(l/3),speed:1.15+d*.1,lvl:l,intro:Tt(['Esquiva los estorbos que te lanza y no pierdas ritmo.','Dodge the clutter he throws and keep your pace.','Weiche dem Gerümpel aus, das er wirft, und halte das Tempo.'])},f)),
 sp(['minijuego: salto entre tejados','minigame: rooftop leap','Minispiel: Sprung zwischen den Dächern'],['Hay un hueco entre los tejados. Salta en el instante exacto del impulso.','There is a gap between the rooftops. Jump at the exact instant of your run-up.','Zwischen den Dächern klafft eine Lücke. Springe im genauen Moment des Anlaufs.'],.67,
  (t,l,d,f)=>mgStamp({title:t,rounds:3,margin:l,speed:1.7+d*.25,btn:TX('Saltar','Jump','Springen'),intro:Tt(['Pulsa cuando el indicador esté en la zona verde para impulsarte.','Press when the marker is in the green zone to push off.','Drücke, wenn der Marker in der grünen Zone ist, um abzuspringen.'])},f)),
 sp(['minijuego: trepar la fachada','minigame: climbing the facade','Minispiel: Fassade erklimmen'],['Escala la fachada hasta la azotea. Las cornisas sueltas (⚠️) ceden bajo tu peso.','Climb the facade to the roof. Loose cornices (⚠️) give way under your weight.','Erklimme die Fassade bis zum Dach. Lose Gesimse (⚠️) geben unter deinem Gewicht nach.'],.6,
  (t,l,d,f)=>mgClimb({title:t,icon:'🧗',top:'🏠',stamina:10+l-d,hint:l>=2?1:0,rows:6,cols:4,intro:Tt(['Toca un asidero contiguo para subir; no te quedes sin aliento.','Tap an adjacent handhold to climb; do not run out of breath.','Tippe einen angrenzenden Halt an; geh nicht die Luft aus.'])},f)),
 sp(['minijuego: placaje','minigame: tackle','Minispiel: Tackling'],['Lo tienes a un paso. Anticipa hacia dónde intenta zafarse y corta su salida.','He is one step away. Anticipate where he tries to break free and cut off his escape.','Er ist nur einen Schritt entfernt. Errate, wohin er ausweichen will, und schneide ihm den Weg ab.'],.6,
  (t,l,d,f)=>mgDuel({title:t,rounds:5,lvl:l,intro:Tt(['Cuando se mueva, pulsa la dirección hacia donde se lanza.','When he moves, press the direction he lunges toward.','Wenn er sich bewegt, drücke die Richtung, in die er springt.'])},f)),
 sp(['minijuego: lanzamiento','minigame: throw','Minispiel: Wurf'],['Está a tiro, pero se mueve. Lanza cuando la mira lo cubra para frenarlo.','He is in range but moving. Throw when the reticle covers him to stop him.','Er ist in Reichweite, bewegt sich aber. Wirf, wenn das Fadenkreuz ihn deckt, um ihn zu stoppen.'],.67,
  (t,l,d,f)=>mgHold({title:t,mode:'shoot',moving:true,shots:3,dim:2,icon:'✚',fire:TX('Lanzar','Throw','Werfen'),zone:.2-d*.02,drift:.012,intro:Tt(['La mira oscila y el blanco corre: corrige y lanza.','The reticle sways and the target runs: correct and throw.','Das Fadenkreuz schwankt und das Ziel rennt: Korrigiere und wirf.'])},f))],
milicia:[
 sp(['minijuego: demostración de tiro','minigame: shooting demonstration','Minispiel: Schießvorführung'],['Enseña con el ejemplo cómo se dispara: respira, centra la mira y aprieta el gatillo.','Teach by example how to shoot: breathe, center the sights and squeeze the trigger.','Zeige vor, wie man schießt: atmen, Visier zentrieren, abdrücken.'],.67,
  (t,l,d,f)=>mgFps({title:t,kind:'range',n:10,df:d,time:45,intro:Tt(['Galería de tiro: las siluetas asoman unos segundos. Muévete, apunta y enseña a tus reclutas cómo se hace.','Firing range: silhouettes pop up for a few seconds. Move, aim and show your recruits how it is done.','Schießstand: Die Silhouetten tauchen nur kurz auf. Beweg dich, ziel und zeig deinen Rekruten, wie es geht.'])},f)),
 sp(['minijuego: ganarte a los reclutas','minigame: winning the recruits over','Minispiel: Rekruten gewinnen'],['Cada recluta tiene su propio miedo. Elige qué decirle para que te siga.','Each recruit has a fear of his own. Choose what to say so he follows you.','Jeder Rekrut hat seine eigene Angst. Wähle, was du sagst, damit er dir folgt.'],1,
  (t,l,d,f)=>mgTalk(cmTalk(t,Tt(['Lee a cada recluta y elige tus palabras.','Read each recruit and choose your words.','Lies jeden Rekruten und wähle deine Worte.']),l,[
   ['😨',['Un recluta tiembla al ver el campo de tiro.','A recruit trembles at the sight of the firing range.','Ein Rekrut zittert beim Anblick des Schießstands.'],['Dispararle tú primero para darle confianza','Fire first yourself to give him confidence','Zuerst selbst schießen, um ihm Mut zu machen']],
   ['😤',['Otro quiere volver a su granja.','Another wants to go back to his farm.','Ein anderer will zurück auf seinen Hof.'],['Recordarle a quién defiende','Remind him who he is defending','Ihn daran erinnern, wen er verteidigt']],
   ['🙄',['Un tercero se burla de los demás.','A third one mocks the others.','Ein Dritter macht sich über die anderen lustig.'],['Ponerlo a enseñar a los novatos','Put him to teaching the rookies','Ihn die Anfänger unterrichten lassen']]]),f)),
 sp(['minijuego: reparto de defensas','minigame: deploying the defense','Minispiel: Verteidigung verteilen'],['Reparte a los reclutas entre los accesos al pueblo según el peligro previsto (● = amenaza).','Split the recruits among the village approaches according to the expected danger (● = threat).','Verteile die Rekruten auf die Zugänge zum Dorf nach der erwarteten Gefahr (● = Bedrohung).'],.65,
  (t,l,d,f)=>mgAlloc({title:t,total:10,unit:TX('Reclutas libres','Free recruits','Freie Rekruten'),hint:l>=3?1:0,items:[{e:'🌲',n:TX('Camino del bosque','Forest track','Waldweg'),need:2},{e:'🌉',n:TX('Puente','Bridge','Brücke'),need:4},{e:'⛰️',n:TX('Colina','Hill','Hügel'),need:1},{e:'🏘️',n:TX('Plaza','Square','Dorfplatz'),need:3}],intro:Tt(['Pulsa + y − para repartir; no hace falta usarlos todos.','Press + and − to allocate; you need not use them all.','Drücke + und −, um zu verteilen; du musst nicht alle einsetzen.'])},f)),
 sp(['minijuego: preparar la emboscada','minigame: setting the ambush','Minispiel: Hinterhalt vorbereiten'],['Los exploradores han marcado la ruta del enemigo. Sitúa tus pelotones para batir el mayor tramo posible sin que te vean.','Scouts have marked the enemy’s route. Place your squads to cover the longest stretch without being seen.','Die Späher haben den Weg des Feindes markiert. Platziere deine Trupps so, dass sie den längsten Abschnitt abdecken, ohne gesehen zu werden.'],.7,
  (t,l,d,f)=>mgAmbush({title:t,k:3+(l>=4?1:0),foe:'👹',unit:'🪖',intro:Tt(['Cada pelotón cubre su casilla y las contiguas. No puedes ponerlos sobre la ruta.','Each squad covers its cell and the adjacent ones. You cannot place them on the route.','Jeder Trupp deckt sein Feld und die angrenzenden ab. Du darfst sie nicht auf die Route stellen.'])},f)),
 sp(['minijuego: intendencia','minigame: quartermaster','Minispiel: Versorgung'],['Los suministros no llegan para todo. Reparte las cajas según lo que más necesitan los reclutas.','Supplies will not cover everything. Split the crates by what the recruits need most.','Die Vorräte reichen nicht für alles. Verteile die Kisten danach, was die Rekruten am dringendsten brauchen.'],.65,
  (t,l,d,f)=>mgAlloc({title:t,total:12,unit:TX('Cajas libres','Free crates','Freie Kisten'),hint:l>=3?1:0,items:[{e:'🔫',n:TX('Munición','Ammo','Munition'),need:4},{e:'🥫',n:TX('Raciones','Rations','Rationen'),need:3},{e:'💊',n:TX('Medicinas','Medicine','Medizin'),need:2},{e:'🧣',n:TX('Mantas','Blankets','Decken'),need:1}],intro:Tt(['Los puntos (●) indican la necesidad de cada cosa.','The dots (●) show how much of each is needed.','Die Punkte (●) zeigen den Bedarf an.'])},f)),
 sp(['minijuego: sintonizar la red de radios','minigame: tuning the radio net','Minispiel: Funknetz einstellen'],['Sintoniza las tres radios del pueblo para que se oigan entre sí: la barra se llena cuando la señal es limpia.','Tune the village’s three radios so they can hear each other: the bar fills when the signal is clean.','Stimme die drei Funkgeräte des Dorfes aufeinander ab: Der Balken füllt sich, wenn das Signal sauber ist.'],.75,
  (t,l,d,f)=>mgTune({title:t,n:3,range:34-d*4+l,names:[TX('Torre','Tower','Turm'),TX('Granja','Farm','Hof'),TX('Puente','Bridge','Brücke')],ok:TX('Transmitir','Transmit','Senden'),intro:Tt(['Mueve cada dial hasta que la barra se ponga verde.','Move each dial until the bar turns green.','Bewege jeden Regler, bis der Balken grün wird.'])},f))],
bestia:[
 sp(['minijuego: seguir el rastro','minigame: following the trail','Minispiel: der Spur folgen'],['Cada huella apunta hacia la siguiente. Síguelas hasta la guarida; los falsos rastros te hacen perder tiempo.','Each print points toward the next. Follow them to the lair; false trails cost you time.','Jeder Abdruck weist zum nächsten. Folge ihnen bis zum Bau; falsche Spuren kosten Zeit.'],.6,
  (t,l,d,f)=>mgTrail({title:t,fails:4+Math.floor(l/2)-d,mark:'🐾',goal:'🐺',intro:Tt(['Toca la casilla a la que apunta la última huella.','Tap the cell the last print points to.','Tippe das Feld an, auf das der letzte Abdruck zeigt.'])},f)),
 sp(['minijuego: guiar a los perros','minigame: guiding the dogs','Minispiel: die Hunde führen'],['Los perros de las granjas huelen a la bestia, pero cada uno responde a algo distinto. Elige cómo ayudarte de ellos.','The farm dogs can smell the beast, but each one responds to something different. Choose how to work with them.','Die Hofhunde wittern das Raubtier, doch jeder reagiert auf etwas anderes. Wähle, wie du sie einsetzt.'],1,
  (t,l,d,f)=>mgTalk(cmTalk(t,Tt(['Lee a cada perro y elige cómo tratarlo.','Read each dog and choose how to handle it.','Lies jeden Hund und wähle, wie du ihn behandelst.']),l,[
   ['🐕',['Un perro gruñe nervioso mirando al bosque.','A dog growls nervously toward the forest.','Ein Hund knurrt nervös zum Wald hin.'],['Soltarlo para que te guíe','Let it loose to guide you','Ihn loslassen, damit er dich führt']],
   ['🐕‍🦺',['Otro ladra pero no se separa de su amo.','Another barks but will not leave its master.','Ein anderer bellt, weicht aber nicht von seinem Herrn.'],['Pedir al granjero que lo anime','Ask the farmer to urge it on','Den Bauern bitten, ihn anzutreiben']],
   ['🐩',['Uno huele la huella y se queda quieto.','One sniffs the print and freezes.','Einer schnuppert am Abdruck und erstarrt.'],['Acercarle algo de la presa','Offer it something of the prey’s','Ihm etwas von der Beute hinhalten']]]),f)),
 sp(['minijuego: tiro a la bestia','minigame: shooting the beast','Minispiel: Schuss auf das Raubtier'],['La bestia se acerca al cercado. Respira, centra la mira y dispara cuando la tengas.','The beast closes in on the fence. Breathe, center the sights and fire when you have it.','Das Raubtier nähert sich dem Zaun. Atme, zentriere das Visier und schieße, wenn du es im Visier hast.'],.67,
  (t,l,d,f)=>mgFps({title:t,kind:'beast',hp:6,df:d,time:40,intro:Tt(['La bestia carga contra ti. Muévete para ganar tiempo y apunta a la cabeza: dos impactos valen por uno.','The beast charges. Keep moving to buy time and aim for the head: a headshot counts double.','Das Tier greift an. Beweg dich, um Zeit zu gewinnen, und ziel auf den Kopf: Ein Kopftreffer zählt doppelt.'])},f)),
 sp(['minijuego: el arpón','minigame: the harpoon','Minispiel: die Harpune'],['Espera a que cargue contra ti y arroja el arpón en el instante en que salte, ni antes ni después.','Wait for it to charge and hurl the harpoon the instant it leaps, neither sooner nor later.','Warte, bis es angreift, und wirf die Harpune genau im Sprung, weder früher noch später.'],.6,
  (t,l,d,f)=>mgDuel({title:t,mode:'draw',rounds:3,lvl:l,intro:Tt(['Quieto hasta que salte; pulsa «¡Disparar!» en cuanto lo veas lanzarse.','Hold still until it leaps; press “Fire!” the moment you see it spring.','Halte still, bis es springt; drücke „Feuer!“, sobald du es springen siehst.'])},f)),
 sp(['minijuego: calmar al ganado','minigame: calming the herd','Minispiel: Vieh beruhigen'],['El ganado está aterrado. Cada animal necesita un trato distinto: elige el gesto que lo calma.','The livestock is terrified. Each animal needs different handling: choose the gesture that calms it.','Das Vieh ist in Panik. Jedes Tier braucht eine andere Behandlung: Wähle die Geste, die es beruhigt.'],1,
  (t,l,d,f)=>mgTalk(cmTalk(t,Tt(['Lee a cada animal y elige cómo tratarlo.','Read each animal and choose how to handle it.','Lies jedes Tier und wähle, wie du es behandelst.']),l,[
   ['🐄',['Una vaca herida muge y patea.','A wounded cow bellows and kicks.','Eine verletzte Kuh brüllt und tritt aus.'],['Acercarte despacio por el costado','Approach slowly from the side','Dich langsam von der Seite nähern']],
   ['🐑',['El rebaño se amontona contra la valla.','The flock crowds against the fence.','Die Herde drängt sich gegen den Zaun.'],['Abrir la puerta y guiarlo al establo','Open the gate and lead it to the barn','Das Tor öffnen und sie zum Stall führen']],
   ['🐂',['El toro embiste contra el cercado.','The bull charges the fence.','Der Bulle rammt den Zaun.'],['Taparle los ojos y hablarle bajo','Cover its eyes and speak low','Ihm die Augen verdecken und leise sprechen']]]),f)),
 sp(['minijuego: tranquilizar a los granjeros','minigame: reassuring the farmers','Minispiel: Bauern beruhigen'],['La gente de las granjas tiene miedo y rabia. Elige qué decirle a cada uno para que no estorbe.','The farm folk are scared and angry. Choose what to tell each one so they stay out of the way.','Die Leute von den Höfen haben Angst und Wut. Wähle, was du jedem sagst, damit sie nicht im Weg stehen.'],1,
  (t,l,d,f)=>mgTalk(cmTalk(t,Tt(['Lee a cada granjero y elige tus palabras.','Read each farmer and choose your words.','Lies jeden Bauern und wähle deine Worte.']),l,[
   ['😡',['Un granjero exige que mates a la bestia ya.','A farmer demands you kill the beast now.','Ein Bauer verlangt, dass du das Raubtier sofort tötest.'],['Prometerle que acabarás con ella','Promise him you will finish it','Ihm versprechen, dass du es erledigst']],
   ['😢',['Una granjera llora por su ternera.','A farmer’s wife weeps for her calf.','Eine Bäuerin weint um ihr Kalb.'],['Escucharla y ofrecer ayuda','Listen to her and offer help','Ihr zuhören und Hilfe anbieten']],
   ['😤',['Otro culpa a las autoridades.','Another blames the authorities.','Ein anderer gibt den Behörden die Schuld.'],['Reconocer su enfado con calma','Acknowledge his anger calmly','Seinen Zorn ruhig anerkennen']]]),f))]
};
function cm6Run(id,i){
  const o=ES.op.st[ES.ph].o[i],lvl=es3Lvl(i),df=ES.of.df,title=LT(o[0]),s=SP6[id][ES.ph*2+i];
  s.run(title,lvl,df,r=>es3OptEnd(i,r,s.thr));
}
function cm6Hot(id,hid){
  const m=ES.hot6[hid],s=SP6[id][ES.ph*2+m];
  ES.lastHot=hid;es3OptPanel(m,Tt(s.n),Tt(s.i));
}
function cm6Def(id,cfg){
  ES_SC[id]={
    build(e){
      const sc=ES.sc;ES.d={};ES.hot6={};ES.anim6=[];
      cfg.env(sc);
      cfg.spots.forEach((ph,p)=>ph.forEach((s,k)=>{const o=ES.op.st[p].o[k];ES.hot6[s.id]=k;es3Hot(s.id,LT(o[0]),s.pos,s.size||[1.8,1.4,1.8],s.stand,s.pos);}));
      for(const hid in ES.hs){const h=ES.hs[hid];h.my=h.mk.position.y;}
      ES.tick=t=>{for(const f of ES.anim6)f(t);};
    },
    phase(i){cmPhase(id,i,cfg.spots.map(ph=>ph.map(s=>s.id)),cfg.cams,cfg.titles.map(t=>TX(t[0],t[1],t[2])));},
    back(){ES_SC.hack.back();},
    hot(hid){cm6Hot(id,hid);},
    refresh(){ES.lastHot?ES_SC[id].hot(ES.lastHot):ES_SC[id].back();},
    run(i){cm6Run(id,i);}
  };
}
const cm6Up=(g,y)=>{if(g)g.position.y=y;return g;};
const cm6Sky=(bg)=>{const c=new THREE.Color(bg),h={};c.getHSL(h);const top=new THREE.Color().setHSL(h.h+(h.l>.3?.02:0),Math.min(1,h.s+(h.l>.3?.25:.1)),Math.max(.02,h.l*(h.l>.3?.62:.5))),low=new THREE.Color().setHSL(h.h,h.s*.7,Math.min(.95,h.l*1.12));
  return br3Tex(8,256,(g,W,H)=>{const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#'+top.getHexString());gr.addColorStop(.45,bg);gr.addColorStop(.62,'#'+low.getHexString());gr.addColorStop(1,bg);g.fillStyle=gr;g.fillRect(0,0,W,H);});};
const cm6Fog=(sc,bg,near,far,hemi,gnd,dirCol,dirI)=>{sc.background=cm6Sky(bg);sc.fog=new THREE.Fog(bg,near,far);sc.add(new THREE.HemisphereLight(hemi,gnd,1.35));const d=new THREE.DirectionalLight(dirCol||0xffffff,dirI==null?1:dirI);d.position.set(5,9,6);sc.add(d);};
const cm6Pt=(sc,col,i,d,x,y,z)=>{const l=new THREE.PointLight(col,i,d,1.6);l.position.set(x,y,z);sc.add(l);return l;};
const cm6Fence=(sc,x0,x1,z,h)=>{const M=es3Mat;for(let x=x0;x<=x1+.01;x+=1.2)es3Add(sc,es3B(.1,h||1,.1),M('#6a4a2b'),x,(h||1)/2,z);for(const y of[.35,.75])es3Add(sc,es3B(x1-x0,.08,.06),M('#7a5a36'),(x0+x1)/2,y*(h||1),z);};

/* ---------- ESTACIÓN ORBITAL ---------- */
cm6Def('orbita',{
  env(sc){const M=es3Mat;
    cm6Fog(sc,'#04070c',16,48,0x8fb4e0,0x1a222c,0xcfe0ff,.7);
    /* módulo: suelo, techo y muros */
    cmGround(sc,13,26,'#2a323c',-9);const ce=cmGround(sc,13,26,'#1d242c',-9);ce.rotation.x=Math.PI/2;ce.position.y=4.6;
    es3Add(sc,es3B(.3,4.6,26),M('#3a4552',{metalness:.5,roughness:.5}),-6.5,2.3,-9);es3Add(sc,es3B(.3,4.6,26),M('#3a4552',{metalness:.5,roughness:.5}),6.5,2.3,-9);
    es3Add(sc,es3B(13,4.6,.3),M('#2f3a46',{metalness:.5}),0,2.3,-22);
    for(let z=-3;z>-21;z-=3.6){es3Add(sc,es3B(12.6,.08,.1),M('#6adfff',{emissive:'#3cc8ff',emissiveIntensity:.9}),0,4.55,z);es3Add(sc,es3B(.08,.08,3),M('#4dff9a',{emissive:'#2adf7a',emissiveIntensity:.8}),-6.3,.1,z+1.2);es3Add(sc,es3B(.08,.08,3),M('#4dff9a',{emissive:'#2adf7a',emissiveIntensity:.8}),6.3,.1,z+1.2);}
    cm6Pt(sc,0x6adfff,1.8,14,0,3.6,-6);cm6Pt(sc,0xff8a3a,1.3,10,-3,2,-14);cm6Pt(sc,0x4dff9a,1.1,10,4,2,-18);
    /* ventanal con la Tierra y un satélite */
    const pl=new THREE.Mesh(new THREE.SphereGeometry(14,40,28),es3Mat('#2a5d9a',{roughness:.8,metalness:0,emissive:'#0a2a4a',emissiveIntensity:.6}));pl.position.set(-6,-6,-44);sc.add(pl);
    const sp=[];const rg=GFX.rng(77);for(let i=0;i<500;i++)sp.push((rg()-.5)*160,(rg()-.2)*70,-60-rg()*30);const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));sc.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xdfeaff,size:1.1,sizeAttenuation:false,fog:false})));
    es3Add(sc,es3B(12,.4,.2),M('#10161d'),0,3.9,-21.9);es3Add(sc,es3B(.2,2.6,.2),M('#10161d'),-2,2.5,-21.9);es3Add(sc,es3B(.2,2.6,.2),M('#10161d'),2,2.5,-21.9);
    const sat=es3Set(sc,'sat',-3.4,-34,.5,5,'w');if(sat){sat.position.y=2.2;ES.anim6.push(t=>{sat.rotation.y=.5+t*.25;sat.position.y=2.2+Math.sin(t*.4)*.3;});}
    /* esclusa al fondo, consolas y carga flotante */
    es3Set(sc,'airlock',3.2,-21.6,0,3.0,'w');
    es3Set(sc,'cmdcon',-4.2,-8.5,Math.PI*.5,2.3,'w');es3Set(sc,'cmdcon',4.2,-13,-Math.PI*.5,2.3,'w');
    const deb=[];for(let k=0;k<9;k++){const gg=new THREE.IcosahedronGeometry(.3+rg()*.28,1),ps=gg.attributes.position,mp=new Map();for(let v=0;v<ps.count;v++){const kk=ps.getX(v).toFixed(2)+ps.getY(v).toFixed(2)+ps.getZ(v).toFixed(2);let d=mp.get(kk);if(!d){d=.7+rg()*.6;mp.set(kk,d);}ps.setXYZ(v,ps.getX(v)*d*1.7,ps.getY(v)*d*.22,ps.getZ(v)*d*1.2);}gg.computeVertexNormals();const m=es3Add(sc,gg,new THREE.MeshStandardMaterial({color:'#ffffff',map:br3Metal(2,2,k%3?'#6a737d':'#8a5a3a'),metalness:.55,roughness:.55,flatShading:true}),(rg()-.5)*5,1.2+rg()*2.4,-4-rg()*5);m.userData.s=[rg()*2,rg()*2,rg()*2];deb.push(m);}
    ES.anim6.push(t=>{for(const m of deb){m.rotation.x=t*m.userData.s[0]*.5;m.rotation.y=t*m.userData.s[1]*.5;m.position.y+=Math.sin(t+m.userData.s[2]*3)*.0015;}});
    es3Npc(sc,'#c8cdd2',-3.4,-9.4,Math.PI*.5,{model:'tecnico'});es3Npc(sc,'#c8cdd2',3,-14,-Math.PI*.5,{model:'piloto'});
    es3Set(sc,'crate',-2.6,-16,.4,1.1,'w');es3Set(sc,'drum',1,-18,0,1.0,'h');es3Set(sc,'crate',5.4,-6,.2,1.0,'w');
    es3Add(sc,es3B(.5,.5,2.6),M('#c8cdd2',{metalness:.5}),-4.3,3.4,-14);es3Add(sc,es3B(.5,.5,2.6),M('#c8cdd2',{metalness:.5}),4.3,3.5,-10);
    es3Add(sc,es3B(.04,1.8,.04),M('#ff5a42',{emissive:'#ff3a22',emissiveIntensity:1}),-6.3,2.2,-12);
  },
  spots:[[{id:'zgo',pos:[-2.2,1.8,-5],size:[2.6,2.4,2.6],stand:[-2.2,-2.4]},{id:'nav',pos:[-4.2,1.2,-8.5],size:[1.6,1.6,2.4],stand:[-2.6,-8.5]}],
    [{id:'tec',pos:[-6.2,2.3,-12],size:[.8,2.4,2.4],stand:[-4.6,-12]},{id:'sci',pos:[4.2,1.2,-13],size:[1.6,1.6,2.4],stand:[2.6,-13]}],
    [{id:'dem',pos:[-2.6,.9,-16],size:[1.8,1.6,1.8],stand:[-1.2,-14]},{id:'spc',pos:[3.2,1.6,-21],size:[3.2,3,1.4],stand:[3,-18.6]}]],
  cams:[[0,3.2,[-2,1.8,-6]],[0,-6,[0,1.8,-12]],[0,-12,[0,1.8,-18]]],
  titles:[['Moverse a la deriva','Drifting through the module','Durch das Modul treiben'],['Sellar la brecha','Sealing the breach','Die Bresche abdichten'],['Presurizar y acoplar','Pressurize and dock','Druck aufbauen und andocken']]
});

/* ---------- RESCATE EN LA MONTAÑA ---------- */
/* cumbre irregular: cono con ruido y color por altura (roca → nieve) */
function cm6Peak(sc,x,z,s,snowAt,seed){const g=new THREE.ConeGeometry(s*.95,s*2.6,14,9,true),pos=g.attributes.position,col=[],h=s*2.6;let q=seed||1;const rnd=()=>{q=(q*16807)%2147483647;return q/2147483647;};
  const nz=new Map();for(let i=0;i<pos.count;i++){const px=pos.getX(i),py=pos.getY(i),pz=pos.getZ(i),k=Math.round(px*10)+','+Math.round(py*10)+','+Math.round(pz*10);let d=nz.get(k);if(!d){d=[(rnd()-.5)*s*.22,(rnd()-.5)*s*.16,(rnd()-.5)*s*.22];nz.set(k,d);}
    const f=(h/2-py)/h;pos.setXYZ(i,px+d[0]*f,py+d[1]*(f>.02?1:0),pz+d[2]*f);}
  g.computeVertexNormals();
  const rock=new THREE.Color('#6a655e'),dark=new THREE.Color('#4a4640'),snow=new THREE.Color('#f4f8fc');
  for(let i=0;i<pos.count;i++){const t=(pos.getY(i)+h/2)/h,n=(Math.sin(pos.getX(i)*3.1+pos.getZ(i)*2.3)+1)/2,c=(t>snowAt+n*.12)?snow:rock.clone().lerp(dark,n*.8);col.push(c.r,c.g,c.b);}
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true,side:THREE.DoubleSide}));m.position.set(x,h/2-.4,z);m.rotation.y=seed*1.7;sc.add(m);return m;}
function cm6Pine(sc,x,z,s,ry){const g=es3Set(sc,'@tree-pines',x,z,ry||0,s,'h');if(!g)cmTree(sc,x,z,s*.6,'#2c4a3a');return g;}
cm6Def('rescate',{
  env(sc){const M=es3Mat;
    cm6Fog(sc,'#b9ccdb',16,52,0xeaf4ff,0x7a8a98,0xfff4e0,1.1);
    cmGround(sc,80,60,'#dfe8ee',-14);
    /* cordillera: cumbres rugosas con nieve en lo alto, varias capas */
    [[-9,-19,5.2,.55],[-3,-22,7.2,.5],[4.5,-21,5.8,.52],[11,-18,4.8,.6],[-14,-15,4,.62],[16,-14,4.2,.6],[0,-28,9,.45],[-12,-26,6.5,.5],[10,-27,7,.5]].forEach(([x,z,s,sn],n)=>cm6Peak(sc,x,z,s,sn,n+3));
    /* bosque de pinos */
    [[-12,-5,2.8],[-13.5,-9,3.2],[12.5,-5.6,2.9],[14,-10,3.3],[-11,-14,3.2],[12,-15,3.2],[8.5,-18,3],[-7.5,-17.5,3],[15.5,-3,2.8],[-15.5,-4,2.9],[-3,-18.5,3.2],[14.5,-16,3.2]].forEach(([x,z,s],n)=>cm6Pine(sc,x,z,s,n*1.3));
    for(const [x,z,s] of[[-7,-3,1.2],[8,-3.4,1],[-4,-11,1.4],[2,-14,1.1],[-9,-8,.9]])cmRock(sc,x,z,s,'#7a7770');
    /* río helado */
    const rv=es3Add(sc,new THREE.PlaneGeometry(40,2.8),M('#3f86b8',{roughness:.15,metalness:.35,emissive:'#12354f',emissiveIntensity:.5}),0,.04,-3.2);rv.rotation.x=-Math.PI/2;
    for(let k=0;k<3;k++){const bk=es3Add(sc,new THREE.PlaneGeometry(40,.5),M('#eef6fb',{roughness:.9}),0,.06,-4.9+k*0+(k?0:0));bk.rotation.x=-Math.PI/2;bk.visible=k===0;}
    for(const zz of[-1.6,-4.9]){const bank=es3Add(sc,new THREE.BoxGeometry(40,.16,.5),M('#f4f8fc',{roughness:1}),0,.08,zz);}
    for(let k=0;k<26;k++){const fl=es3Add(sc,new THREE.BoxGeometry(.5+Math.random()*.9,.05,.3+Math.random()*.4),M('#dff0fa',{roughness:.3}),-18+k*1.45,.07,-3.2+(Math.random()-.5)*2);fl.rotation.y=Math.random();}
    for(const x of[-2.4,2.6]){es3Add(sc,es3B(.04,.04,3),M('#e0c070'),x,.5,-3.2).rotation.y=Math.PI/2;}
    es3Add(sc,es3B(9,.05,.05),M('#e0c070'),0,.9,-2.2);
    /* campamento */
    es3Set(sc,'tent',-6.4,-9.2,.4,4.2,'w');es3Set(sc,'heli',7,-10.5,-.7,6.4,'w');es3Set(sc,'stretcher',-2.6,-7.2,.3,2.4,'w');es3Set(sc,'cot',-4.2,-6.4,.6,2.2,'w');
    es3Set(sc,'crate',3.4,-6.2,.3,1.0,'w');es3Set(sc,'crate',3.8,-7,-.2,.9,'w');es3Set(sc,'lantern',-1.1,-8.4,0,.5,'h');
    es3Npc(sc,'#b0402f',-2.6,-8.2,0,{model:'tecnico'});es3Npc(sc,'#3a5a8a',-1.2,-10,.8,{model:'veterano'});es3Npc(sc,'#7a6a3a',.6,-11,-.5,{model:'civil'});es3Npc(sc,'#7a6a3a',5.2,-8.4,2.6,{model:'piloto'});es3Npc(sc,'#7a6a3a',-4.6,-7.2,1,{model:'empleada'});
    for(let k=0;k<5;k++)es3Add(sc,es3B(.03,.9,.03),M('#e8e8e8'),-3.6+k*.15,.45,-14).rotation.z=.15;
    es3Add(sc,es3B(.025,6.5,.025),M('#d89a3a'),-6,3.3,-16.4).rotation.z=.04;
    cm6Pt(sc,0xffe0a0,1,7,-1.1,1.1,-8.4);
  },
  spots:[[{id:'clm',pos:[-6,3,-16],size:[4.4,5,2],stand:[-5,-12.5]},{id:'nav',pos:[3.6,.7,-6.6],size:[2.4,1.4,2.2],stand:[2,-4.6]}],
    [{id:'srg',pos:[-2.6,.7,-7.2],size:[2.6,1.2,1.6],stand:[-1.2,-5.2]},{id:'med',pos:[-4.4,.7,-6.4],size:[2,1.2,1.8],stand:[-5.6,-4.6]}],
    [{id:'sur',pos:[-.2,1,-11],size:[3.6,1.8,2.2],stand:[1.6,-8.6]},{id:'swm',pos:[0,.4,-3.2],size:[7,1,3],stand:[0,-.8]}]],
  cams:[[0,3.2,[-1,1.8,-9]],[0,2.8,[-3,.9,-7]],[0,2.4,[0,.8,-7]]],
  titles:[['Llegar hasta ellos','Reaching them','Zu ihnen gelangen'],['Atender al herido','Treating the injured','Den Verletzten versorgen'],['Sacarlos de la montaña','Getting them off the mountain','Sie vom Berg holen']]
});

/* ---------- ESCOLTA DIPLOMÁTICA ---------- */
cm6Def('escolta',{
  env(sc){const M=es3Mat;
    cm6Fog(sc,'#1a1214',18,50,0xffe6c8,0x3a2a22,0xffd9a8,.7);
    /* salón de baile: parqué, paredes empapeladas con zócalo, columnas y lámparas */
    const parq=br3Tex(256,256,(g,W,H)=>{g.fillStyle='#4a2f1c';g.fillRect(0,0,W,H);let q=7;const r=()=>{q=(q*16807)%2147483647;return q/2147483647;};const cols=['#6a4428','#5a3a22','#7a5230','#503219','#684226'];for(let row=0;row<8;row++){let x=-(row%2)*32;while(x<W){const w=48+((r()*3)|0)*16;g.fillStyle=cols[(r()*5)|0];g.fillRect(x+1,row*32+1,w-2,30);g.fillStyle='rgba(255,230,190,.07)';for(let k=0;k<4;k++)g.fillRect(x+3,row*32+4+k*7,w-6,1);x+=w;}}g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=1;for(let row=0;row<=8;row++){g.beginPath();g.moveTo(0,row*32);g.lineTo(W,row*32);g.stroke();}});
    parq.wrapS=parq.wrapT=THREE.RepeatWrapping;parq.repeat.set(11,13);
    const fl=new THREE.Mesh(new THREE.PlaneGeometry(22,26),new THREE.MeshStandardMaterial({color:'#ffffff',map:parq,roughness:.35,metalness:.1}));fl.rotation.x=-Math.PI/2;fl.position.set(0,0,-9);sc.add(fl);
    const wallT=(rep)=>{const t=br3Tex(256,512,(g,W,H)=>{g.fillStyle='#d9c7a3';g.fillRect(0,0,W,H*.66);g.fillStyle='rgba(120,30,40,.16)';for(let x=0;x<W;x+=32)g.fillRect(x,0,14,H*.66);g.fillStyle='rgba(150,110,60,.18)';for(let x=16;x<W;x+=64)for(let y=24;y<H*.62;y+=70){g.beginPath();g.arc(x+8,y,7,0,6.283);g.fill();}
      g.fillStyle='#5a3a22';g.fillRect(0,H*.66,W,H*.34);g.fillStyle='#6e4a2c';for(let x=6;x<W;x+=64)g.fillRect(x,H*.69,52,H*.26);g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=2;for(let x=6;x<W;x+=64)g.strokeRect(x,H*.69,52,H*.26);g.fillStyle='#8a6a40';g.fillRect(0,H*.655,W,6);g.fillRect(0,0,W,8);});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,1);return t;};
    es3Add(sc,es3B(22,5.2,.3),new THREE.MeshStandardMaterial({color:'#ffffff',map:wallT(4),roughness:.9}),0,2.6,-22);
    /* alfombra roja con ribete dorado */
    es3Add(sc,es3B(2.4,.02,15),M('#c9a24a',{roughness:.6,metalness:.4}),0,.028,-5.5);es3Add(sc,es3B(2.1,.025,15),M('#8a1d2a',{roughness:1}),0,.034,-5.5);
    for(const s of[-1,1]){const wm=new THREE.MeshStandardMaterial({color:'#ffffff',map:wallT(5),roughness:.9});if(s<0)es3Add(sc,es3B(.3,5.2,26),wm,-11,2.6,-9);else{es3Add(sc,es3B(.3,5.2,17.2),wm,11,2.6,-13.4);es3Add(sc,es3B(.3,5.2,6.4),wm,11,2.6,.8);es3Add(sc,es3B(.3,2.5,2.4),wm,11,3.95,-3.6);ES.solid.push([10.85,11.15,-22,-4.8,5.2,null],[10.85,11.15,-2.4,4,5.2,null]);}
      for(let z=-2;z>-20;z-=4.5){const col=new THREE.Mesh(new THREE.CylinderGeometry(.26,.3,4.6,20),M('#e8e2d4',{roughness:.35,metalness:.1}));col.position.set(s*10.4,2.3,z);sc.add(col);es3Add(sc,new THREE.CylinderGeometry(.4,.34,.25,20),M('#c9a24a',{metalness:.7,roughness:.35}),s*10.4,4.55,z);es3Add(sc,new THREE.CylinderGeometry(.36,.4,.22,20),M('#c9a24a',{metalness:.7,roughness:.35}),s*10.4,.11,z);
        es3Add(sc,new THREE.CylinderGeometry(.05,.05,.38,8),M('#c9a24a',{metalness:.8}),s*10.0,3.0,z);es3Add(sc,new THREE.SphereGeometry(.09,10,8),M('#ffe3a0',{emissive:'#ffb84a',emissiveIntensity:1.5}),s*10.0,3.28,z);cm6Pt(sc,0xffc880,1.0,8,s*9.6,3.1,z);}
      /* ventanales con cortinas */
      for(let z=-4;z>-20;z-=4.5){es3Add(sc,es3B(.05,2.8,1.4),M('#1a2a44',{emissive:'#2a4a7a',emissiveIntensity:.55}),s*10.82,2.3,z+2.2);es3Add(sc,es3B(.08,3.1,.14),M('#c9a24a',{metalness:.6}),s*10.8,2.3,z+2.2-.78);es3Add(sc,es3B(.08,3.1,.14),M('#c9a24a',{metalness:.6}),s*10.8,2.3,z+2.2+.78);es3Add(sc,es3B(.2,3.2,.5),M('#7a1d2a',{roughness:1}),s*10.7,2.3,z+2.2-1.05);es3Add(sc,es3B(.2,3.2,.5),M('#7a1d2a',{roughness:1}),s*10.7,2.3,z+2.2+1.05);}}
    const ce=cmGround(sc,22,26,'#e6dcc6',-9);ce.rotation.x=Math.PI/2;ce.position.y=5.2;
    /* telones del fondo y estandartes */
    for(const x of[-6,0,6])es3Add(sc,es3B(2.2,3.4,.06),M(x?'#1d3a6a':'#8a1d2a',{roughness:1}),x,2.8,-21.8);
    /* lámparas de araña */
    for(const [cx,cz] of[[-4,-6],[4,-6],[0,-13],[-4,-18],[4,-18]]){es3Add(sc,new THREE.CylinderGeometry(.02,.02,.9,6),M('#c9a24a'),cx,4.75,cz);for(const [r,y,n] of[[.9,4.25,10],[.55,4.0,6]]){es3Add(sc,new THREE.TorusGeometry(r,.035,8,36),M('#c9a24a',{metalness:.8,roughness:.3}),cx,y,cz).rotation.x=Math.PI/2;for(let k=0;k<n;k++){const an=k/n*6.283;es3Add(sc,new THREE.CylinderGeometry(.025,.025,.14,6),M('#f4efe0'),cx+Math.cos(an)*r,y+.1,cz+Math.sin(an)*r);es3Add(sc,new THREE.SphereGeometry(.035,8,6),M('#fff0c0',{emissive:'#ffcf6a',emissiveIntensity:2}),cx+Math.cos(an)*r,y+.2,cz+Math.sin(an)*r);}}cm6Pt(sc,0xffd9a0,1.2,10,cx,3.8,cz);}
    /* mesas redondas de banquete con mantel, vajilla, velas y centro floral; sillas reales */
    const cloth=br3Tex(256,256,(g,W,H)=>{g.fillStyle='#f4f0e6';g.fillRect(0,0,W,H);g.strokeStyle='rgba(180,160,120,.3)';g.lineWidth=1;for(let i=0;i<W;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i,H);g.stroke();}g.fillStyle='rgba(190,170,130,.25)';for(let x=8;x<W;x+=32)for(let y=8;y<H;y+=32){g.beginPath();g.arc(x,y,3,0,6.283);g.fill();}});cloth.wrapS=cloth.wrapT=THREE.RepeatWrapping;cloth.repeat.set(3,1.2);
    const clothM=new THREE.MeshStandardMaterial({color:'#ffffff',map:cloth,roughness:.95}),topM=M('#f6f2e8',{roughness:.9}),porc=M('#fbfbf6',{roughness:.25,metalness:.05}),glassM=new THREE.MeshStandardMaterial({color:'#dfeaf4',transparent:true,opacity:.45,roughness:.05,metalness:.2}),gold=M('#c9a24a',{metalness:.85,roughness:.3});
    const table=(cx,cz)=>{const R=1.15;es3Add(sc,new THREE.CylinderGeometry(R,R*1.08,.76,32,1,true),clothM,cx,.38,cz);es3Add(sc,new THREE.CylinderGeometry(R,R,.02,32),topM,cx,.77,cz);es3Add(sc,new THREE.CylinderGeometry(R*1.08,R*1.08,.02,32),clothM,cx,.01,cz);
      for(let k=0;k<6;k++){const an=k*Math.PI/3+Math.PI/2,px=cx+Math.cos(an)*.82,pz=cz+Math.sin(an)*.82;es3Add(sc,new THREE.CylinderGeometry(.14,.12,.014,20),porc,px,.79,pz);es3Add(sc,new THREE.CylinderGeometry(.08,.07,.008,16),porc,px,.8,pz);
        const gx=cx+Math.cos(an+.25)*.95,gz=cz+Math.sin(an+.25)*.95;es3Add(sc,new THREE.CylinderGeometry(.032,.026,.1,12),glassM,gx,.83,gz);es3Add(sc,new THREE.CylinderGeometry(.006,.006,.07,6),glassM,gx,.8,gz);
        es3Add(sc,es3B(.04,.012,.22),gold,cx+Math.cos(an-.22)*.9,.785,cz+Math.sin(an-.22)*.9).rotation.y=-an;es3Add(sc,es3B(.1,.04,.1),M('#7a1d2a',{roughness:1}),cx+Math.cos(an)*.62,.8,cz+Math.sin(an)*.62);}
      es3Add(sc,new THREE.CylinderGeometry(.16,.11,.2,16),gold,cx,.88,cz);for(let k=0;k<9;k++){const an=k*.7,rr=.05+k%3*.05;es3Add(sc,new THREE.SphereGeometry(.07+k%2*.02,8,6),M(['#c2453a','#e8d6c8','#d98a9a'][k%3],{roughness:.9}),cx+Math.cos(an)*rr,1.0+(k%3)*.04,cz+Math.sin(an)*rr);}
      for(const dx of[-.3,.3]){es3Add(sc,new THREE.CylinderGeometry(.018,.02,.22,8),gold,cx+dx,.9,cz);es3Add(sc,new THREE.CylinderGeometry(.012,.012,.1,6),M('#f4efe0'),cx+dx,1.07,cz);es3Add(sc,new THREE.SphereGeometry(.018,8,6),M('#fff0c0',{emissive:'#ffcf6a',emissiveIntensity:2.2}),cx+dx,1.13,cz);}
      for(let k=0;k<6;k++){const an=k*Math.PI/3+Math.PI/2;{const ch=new THREE.Group();ch.position.set(cx+Math.cos(an)*1.55,0,cz+Math.sin(an)*1.55);ch.rotation.y=-an+Math.PI/2;const wd=M('#c9a24a',{metalness:.5,roughness:.4}),cu=M('#7a1d2a',{roughness:.9});for(const [lx,lz] of[[-.2,-.2],[.2,-.2],[-.2,.2],[.2,.2]])es3Add(ch,es3B(.04,.45,.04),wd,lx,.225,lz);es3Add(ch,es3B(.46,.07,.46),cu,0,.48,0);es3Add(ch,es3B(.46,.05,.46),wd,0,.44,0);es3Add(ch,es3B(.44,.5,.05),cu,0,.78,-.22);es3Add(ch,es3B(.04,.6,.04),wd,-.22,.74,-.22);es3Add(ch,es3B(.04,.6,.04),wd,.22,.74,-.22);es3Add(ch,es3B(.48,.05,.05),wd,0,1.04,-.22);sc.add(ch);}}};
    for(const [x,z] of[[-5.4,-9.5],[5.4,-9.5],[-2.6,-16],[2.8,-16]])table(x,z);
    /* puerta de servicio al patio exterior, con la limusina esperando */
    {const wood=M('#4a2e1a',{roughness:.6}),g2=M('#c9a24a',{metalness:.7,roughness:.35});
      for(const z of[-4.85,-2.35]){es3Add(sc,es3B(.2,2.9,.2),g2,11,1.45,z);}es3Add(sc,es3B(.22,.2,2.8),g2,11,2.85,-3.6);
      es3Add(sc,es3B(1.15,2.7,.07),wood,11.7,1.35,-4.8);es3Add(sc,es3B(1.15,2.7,.07),wood,11.7,1.35,-2.4);
      es3Add(sc,es3B(6.4,.02,1.7),g2,8,.026,-3.6);es3Add(sc,es3B(6.4,.025,1.45),M('#8a1d2a',{roughness:1}),8,.032,-3.6);
      es3Add(sc,es3B(1.1,.12,2.6),M('#8a8d90',{roughness:1}),11.7,.06,-3.6);
      const sg=es3Label(TX('SALIDA','EXIT','AUSGANG'),'#7dffb0',1.5,.36);sg.position.set(10.7,3.25,-3.6);sg.rotation.y=-Math.PI/2;sc.add(sg);
      /* patio: asfalto, setos, farolas, valla y arbolado */
      const yd=cmGround(sc,10,13,'#43474d',-3.75);yd.position.x=16;yd.position.y=.002;
      es3Add(sc,es3B(8.6,.012,3.2),M('#2f3338',{roughness:1}),15.9,.02,-3.6);
      for(const z of[-9.5,2.3]){es3Add(sc,es3B(9.6,1.1,.8),M('#2f5a2a',{roughness:1}),16,.55,z);}
      es3Add(sc,es3B(.1,1.8,12),M('#2a2f36',{metalness:.6,roughness:.5}),20.4,.9,-3.75);for(let z=-9;z<=2;z+=1.1)es3Add(sc,es3B(.08,1.9,.08),M('#1a1d22',{metalness:.7}),20.4,.95,z);
      for(const z of[-8,.6]){es3Add(sc,new THREE.CylinderGeometry(.06,.08,3.6,8),M('#2a2f36',{metalness:.6}),19.4,1.8,z);es3Add(sc,es3B(.5,.1,.14),M('#ffe3a0',{emissive:'#ffcf6a',emissiveIntensity:1}),19.1,3.6,z);cm6Pt(sc,0xffd890,1.1,9,18.6,3.4,z);}
      cm6Pt(sc,0xffe0b0,1.3,10,14.5,3,-3.6);
      for(const [x,z,k] of[[24,-10,1.4],[25,-2,1.5],[23,5,1.3],[24,-15,1.4]])cmTree(sc,x,z,k);
      es3Set(sc,'limo',15.6,-3.6,-Math.PI/2+.1,4.7,'w');
      ES.solid.push([11.15,20.8,-10,-9.1,1.1,null],[11.15,20.8,1.9,2.8,1.1,null],[20.2,20.8,-10,2.8,1.8,null]);}
    es3Set(sc,'podium',0,-20.4,0,1.9,'h');
    es3Npc(sc,'#2a2f3a',-5.4,-8.0,Math.PI,{model:'mercader',sit:true});es3Npc(sc,'#7a2a3a',5.4,-8.0,Math.PI,{model:'empleada',sit:true});es3Npc(sc,'#3a5a4a',-2.6,-14.4,Math.PI,{model:'inspectora'});es3Npc(sc,'#3a3a5a',0,-2.4,0,{model:'piloto'});es3Npc(sc,'#3a3a5a',-2,-3.4,.2,{model:'guardiai'});es3Npc(sc,'#3a3a5a',2,-3.4,-.2,{model:'guardiad'});es3Npc(sc,'#3a3a5a',8,-1.6,Math.PI/2,{model:'guardiad'});
    es3Add(sc,new THREE.TorusGeometry(1.2,.05,8,40),M('#ffd27a',{emissive:'#ffb84a',emissiveIntensity:1,metalness:.8}),0,4.3,-12).rotation.x=Math.PI/2;
  },
  spots:[[{id:'pro',pos:[0,.9,-3.6],size:[2.8,1.8,2.4],stand:[0,-1.4]},{id:'ldr',pos:[0,1.4,-19.4],size:[2.6,2.6,1.4],stand:[0,-17.6]}],
    [{id:'act',pos:[5.4,1.4,-10],size:[3.4,2,3],stand:[3.2,-7.6]},{id:'neg',pos:[-5.4,1.4,-10],size:[3.4,2,3],stand:[-3.2,-7.6]}],
    [{id:'sec',pos:[15.6,1,-3.6],size:[2,1.8,4.8],stand:[8.2,-3.6]},{id:'prc',pos:[0,1.8,-16],size:[6.8,2.2,3.4],stand:[0,-13.2]}]],
  cams:[[0,2.6,[0,1.4,-9]],[0,-5,[0,1.2,-10.5]],[0,2.6,[1,1.4,-10]]],
  titles:[['La llegada a la corte','Arriving at court','Die Ankunft bei Hof'],['La cena','The banquet','Das Bankett'],['Algo no cuadra','Something is off','Etwas stimmt nicht']]
});

/* ---------- PERSECUCIÓN POR LA CIUDAD ---------- */
cm6Def('persec',{
  env(sc){const M=es3Mat;
    cm6Fog(sc,'#8a9aa8',16,48,0xdfe8f0,0x4a5058,0xfff0d0,1.0);
    cmGround(sc,60,60,'#3a3e44',-14);
    /* calle con marcas y aceras */
    for(let z=-1;z>-30;z-=2.4)es3Add(sc,es3B(.15,.02,1.2),M('#e8e0b0'),0,.035,z);
    for(const s of[-1,1]){es3Add(sc,es3B(3.4,.2,60),M('#8a8d90',{roughness:1}),s*6.2,.1,-14);}
    /* edificios */
    const cols=['#7a6a5a','#5a6a7a','#8a7a64','#6a5a58','#566a62'];let k=0;
    for(const s of[-1,1])for(let z=-2;z>-28;z-=5.4){const h=5+((k*37)%7);es3Add(sc,es3B(5,h,5),M(cols[k%5],{roughness:.9}),s*10.2,h/2,z);for(let y=1.6;y<h-.8;y+=1.5)for(const dz of[-1.4,0,1.4])es3Add(sc,es3B(.05,.7,.7),M('#cfe2ee',{emissive:'#6a8aa0',emissiveIntensity:.35}),s*7.65,y,z+dz);k++;}
    /* farolas */
    for(const s of[-1,1])for(let z=-3;z>-26;z-=7){es3Add(sc,new THREE.CylinderGeometry(.06,.08,3.6,8),M('#2a2f36',{metalness:.6}),s*5.1,1.8,z);es3Add(sc,es3B(.5,.1,.14),M('#ffe3a0',{emissive:'#ffcf6a',emissiveIntensity:1}),s*4.85,3.6,z);}
    /* coches aparcados, vallas, contenedores y cajas */
    es3Set(sc,'jeep',-3.3,-5.4,Math.PI/2+.15,3.2,'w');es3Set(sc,'limo',3.4,-9.6,Math.PI/2+.12,4.6,'w');
    es3Set(sc,'crate',4.9,-5.8,.3,1.0,'w');es3Set(sc,'crate',5.3,-6.6,-.2,.9,'w');cm6Up(es3Set(sc,'crate',5.1,-6.1,.1,.8,'w'),.9);es3Set(sc,'drum',4.7,-8.2,0,1.0,'h');es3Set(sc,'drum',5.4,-8.8,0,1.0,'h');
    es3Set(sc,'barrera',0,-10,0,3.4,'w');es3Set(sc,'sandbag',-4.6,-14.4,.2,2.4,'w');
    es3Npc(sc,'#3a3a3a',0,-17.4,Math.PI,{model:'mercader'});es3Npc(sc,'#7a5a3a',-5.5,-3.4,.5,{model:'civil'});es3Npc(sc,'#7a5a3a',5.6,-4.2,-.5,{model:'empleada'});es3Npc(sc,'#7a5a3a',-5.4,-9.6,1,{model:'guardiad'});
    /* cornisas y pasarela entre tejados */
    es3Add(sc,es3B(9,.2,1.4),M('#5a5a5a',{metalness:.5}),0,5.2,-18.8);es3Add(sc,es3B(.1,1,9),M('#a0a4a8'),-6.2,3.4,-9).rotation.z=.04;
  },
  spots:[[{id:'drv',pos:[-3.3,1,-5.4],size:[3.4,1.6,1.8],stand:[-1.6,-3.2]},{id:'run',pos:[0,.6,-9.4],size:[4.6,1.4,2],stand:[0,-6.6]}],
    [{id:'acr',pos:[0,3.2,-18.8],size:[8,2.2,2.2],stand:[0,-15.8]},{id:'clm',pos:[-6.6,3,-12],size:[1.6,5.6,4.6],stand:[-4.6,-11]}],
    [{id:'mar',pos:[0,1.2,-17.4],size:[1.8,2.4,1.8],stand:[0,-14.6]},{id:'thr',pos:[5,.7,-7],size:[2.4,1.6,3.4],stand:[3,-6]}]],
  cams:[[0,3.4,[0,1.2,-9]],[0,-2,[0,2,-15]],[0,-3,[0,1.6,-14]]],
  titles:[['Tras sus pasos','On his heels','Ihm auf den Fersen'],['Por vallas y tejados','Over fences and rooftops','Über Zäune und Dächer'],['Darle caza','Running him down','Ihn stellen']]
});

/* ---------- INSTRUIR A LA MILICIA ---------- */
cm6Def('milicia',{
  env(sc){const M=es3Mat;
    cm6Fog(sc,'#a9c4d8',16,52,0xfff2dc,0x5a6a3a,0xffe6b8,1.15);
    cmGround(sc,80,60,'#6e8244',-14);cmGround(sc,14,14,'#8a7a50',-8).position.y=.01;
    for(const [x,z,s] of[[-12,-6,1.4],[12,-8,1.6],[-13,-14,1.5],[13,-16,1.3],[-8,-20,1.3]])cmTree(sc,x,z,s);
    for(const [x,z,s] of[[-9,-3,1],[9.4,-3,1.1],[-11,-10,1.2]])cmRock(sc,x,z,s);
    cmHouse(sc,-11,-18,5,2.8,4,'#8a7b64','#6a3a2a');cmHouse(sc,10,-19,4.4,3,3.6,'#7a6a52','#55382a');
    /* campo de tiro */
    for(let k=0;k<5;k++)es3Set(sc,'dummy',-4+k*2,-13.6,.05*(k-2),2.1,'h');
    es3Add(sc,es3B(10,.4,.6),M('#7a5a36'),0,.2,-11.6);for(const x of[-5,5])es3Add(sc,es3B(.3,1.6,.3),M('#5a4630'),x,.8,-11.6);
    es3Set(sc,'lookout',-8,-9.6,.4,6.2,'h');es3Set(sc,'tent',8.4,-8.4,-.4,4.4,'w');es3Set(sc,'crate',3.8,-6,.3,1.0,'w');es3Set(sc,'crate',4.6,-6.4,-.2,1.0,'w');cm6Up(es3Set(sc,'crate',3.9,-6.2,.1,.9,'w'),.9);
    es3Set(sc,'desk',6.2,-4.6,-Math.PI/2,2.4,'w');es3Set(sc,'radio',-3.6,-6.4,.3,1.2,'w');es3Set(sc,'sandbag',-1.5,-9.6,0,2.8,'w');es3Set(sc,'jeep',-8.6,-3.6,.9,3.2,'w');es3Set(sc,'drum',9.8,-5.6,0,1,'h');
    for(let k=0;k<6;k++)es3Npc(sc,['#6a7a4a','#5a6a3a','#7a7a52'][k%3],-3+k*1.1,-8+((k*7)%3)*.9,0,{model:['guardiad','guardiai','civil','guardiad','empleada','guardiai'][k]});es3Npc(sc,'#6a7a4a',0,-6.6,Math.PI,{model:'veterano'});
    cmFlag(sc,0,-2,'#2a5aaa');
  },
  spots:[[{id:'tra',pos:[0,1,-9.2],size:[7,2,3.6],stand:[0,-6.2]},{id:'ldr',pos:[-1,1,-3.6],size:[4.6,2,3],stand:[2.6,-2.2]}],
    [{id:'stg',pos:[6.2,1,-4.6],size:[2.6,1.4,2.4],stand:[4.2,-3.2]},{id:'tac',pos:[-8,3,-9.6],size:[2,6,2],stand:[-5.8,-8]}],
    [{id:'adm',pos:[4.2,.7,-6.2],size:[2.4,1.6,2.2],stand:[2.4,-4.6]},{id:'com',pos:[-3.6,.7,-6.4],size:[1.8,1.4,1.8],stand:[-2,-4.8]}]],
  cams:[[0,4,[0,1.2,-9]],[0,4,[0,1.6,-6.5]],[0,4,[0,1,-6]]],
  titles:[['Los reclutas','The recruits','Die Rekruten'],['Defender el pueblo','Defending the village','Das Dorf verteidigen'],['Provisiones y radios','Supplies and radios','Vorräte und Funk']]
});

/* ---------- UNA BESTIA EN EL GANADO ---------- */
cm6Def('bestia',{
  env(sc){const M=es3Mat;
    cm6Fog(sc,'#7a8a98',14,46,0xdde4e8,0x4a5a34,0xc8d4ff,.8);
    cmGround(sc,80,60,'#5c7a3a',-14);
    for(const [x,z,s] of[[-11,-6,1.5],[12,-7,1.6],[-12,-14,1.4],[13,-15,1.5],[3,-21,1.6],[-4,-22,1.4]])cmTree(sc,x,z,s,'#2a4a2a');
    for(const [x,z,s] of[[-6,-4,1],[9,-3.6,1.2],[6,-12,1.4]])cmRock(sc,x,z,s);
    es3Set(sc,'barn',-8.4,-11.6,.3,7.2,'w');cm6Fence(sc,-6,8,-2.2,1.1);cm6Fence(sc,-6,8,-16.5,1.1);
    es3Set(sc,'cow',-3.4,-8.4,.6,2.0,'w');es3Set(sc,'cow',-5.6,-10.4,-.5,2.0,'w');es3Set(sc,'cow',-1.2,-11.6,2.2,2.0,'w');es3Set(sc,'cow',-6.8,-7.2,1.4,2.0,'w');
    const hurt=es3Set(sc,'cow',-2.8,-9.6,1.6,2.0,'w');if(hurt)hurt.rotation.z=1.2,hurt.position.y=.6;
    es3Set(sc,'beast',7,-14.6,-.9,3.8,'h');cm6Pt(sc,0xff3a2a,1.2,8,6.4,1.2,-13.6);
    for(const [x,z] of[[3.6,-6.4],[3.2,-7.4],[3.9,-8.3],[3.3,-9.3]]){const m=es3Add(sc,new THREE.CylinderGeometry(.22,.22,.04,10),M('#3a2a1a',{roughness:1}),x,.03,z);m.scale.z=1.4;}
    for(const [x,z] of[[1.6,-3.6],[2.4,-11.4],[-.4,-13]]){const h=es3Add(sc,new THREE.CylinderGeometry(.5,.5,.8,14),M('#c8a84a',{roughness:1}),x,.4,z);h.rotation.z=Math.PI/2;}
    es3Set(sc,'crate',5.6,-4.2,.4,.9,'w');es3Set(sc,'jeep',6.4,-2.6,Math.PI/2+.5,3.2,'w');
    es3Npc(sc,'#7a5a3a',1.2,-4,.3,{model:'veterano'});es3Npc(sc,'#4a6a8a',3.2,-3.4,-.3,{model:'civil'});es3Npc(sc,'#8a3a3a',-.2,-2.8,.6,{model:'empleada'});es3Npc(sc,'#8a3a3a',4.8,-4.6,-.8,{model:'tecnico'});
  },
  spots:[[{id:'tkr',pos:[3.5,.3,-7.8],size:[1.8,1,4],stand:[2,-5.6]},{id:'ani',pos:[-1.6,.8,-3.2],size:[2.6,1.6,2],stand:[0,-1.2]}],
    [{id:'arm',pos:[2,1,-10.4],size:[4,2,2.6],stand:[1,-6.4]},{id:'thr',pos:[7,1.6,-14.4],size:[3,3.2,3],stand:[4.6,-9.4]}],
    [{id:'ani2',pos:[-4.2,.8,-7.4],size:[4.2,1.6,4.2],stand:[-2.6,-3.6]},{id:'neg',pos:[2.2,1,-3.8],size:[3.6,2,2.4],stand:[3.2,-1.6]}]],
  cams:[[0,4,[2,.8,-8]],[0,4,[3,1.2,-10]],[0,4,[-2,1,-8]]],
  titles:[['Dar con su rastro','Finding its trail','Seiner Spur folgen'],['Cara a cara','Face to face','Auge in Auge'],['Tras la bestia','After the beast','Nach dem Raubtier']]
});
