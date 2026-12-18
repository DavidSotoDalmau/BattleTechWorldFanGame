/* ====== MAPA DE CIUDAD: lugares de interés con eventos ====== */
const SLOTN=['Mañana','Tarde','Noche'];
/* escenas propias de cada lugar (mismo formato que SCENES) */
const CSC={
 cf1:{t:'Café de la plaza',tx:'Entre el olor a café recién hecho, un periodista local comenta rumores y contratos.',o:[
  {t:'Charlar con el periodista',sk:'cal',d:0,ok:{rumor:1,tx:'Te cuenta dónde se mueve el dinero esta semana.'},ko:{cb:-8000,tx:'Te sablea el desayuno y solo habla del tiempo.'}},
  {t:'Escuchar conversaciones ajenas',sk:'prc',d:1,ok:{job:1,tx:'Oyes a alguien que busca manos para un trabajo discreto.'},ko:{tx:'Solo oyes cotilleos sin interés.'}},
  {t:'Tomar un café tranquilo',none:1}]},
 cf2:{t:'Reunión informal',tx:'Un funcionario del distrito te cita en una terraza para hablar de negocios.',o:[
  {t:'Ganarte su favor',sk:'neg',d:1,ok:{rep:1,cb:30000,tx:'Te adelanta una gratificación por tus servicios.'},ko:{tx:'Se marcha sin comprometerse a nada.'}},
  {t:'Sonsacarle información',sk:'cal',d:0,ok:{rumor:1,tx:'Se le escapa un contrato bien pagado.'},ko:{rep:-1,tx:'Se ofende y habla mal de ti.'}}]},
 ds1:{t:'Discoteca «Neón»',tx:'Luces, graves y multitud. En la zona vip hay gente con dinero y con problemas.',o:[
  {t:'Mezclarte entre los vip',sk:'cal',d:1,ok:{cb:50000,rep:1,tx:'Un empresario te paga por unos servicios de seguridad.'},ko:{cb:-30000,tx:'Te gastas una fortuna en copas.'}},
  {t:'Buscar a un piloto con talento',sk:'prc',d:1,ok:{recruit:1,tx:'Entre la multitud ves a alguien que busca unidad.'},ko:{tx:'No encuentras a nadie interesante.'}},
  {t:'Irte pronto',none:1}]},
 ds2:{t:'Problemas en la puerta',tx:'Un grupo de matones intenta colarse y el portero te pide ayuda.',o:[
  {t:'Calmar los ánimos',sk:'ldr',d:1,ok:{cb:25000,rep:1,tx:'El dueño te lo agradece con una buena propina.'},ko:{rep:-1,tx:'Se ponen peor de lo esperado y te retiras.'}},
  {t:'Expulsarlos a la fuerza',sk:'arm',d:1,ok:{xp:6,cb:15000,tx:'Los echas y el local te invita.'},ko:{w:1,tx:'Recibes un buen golpe.'}},
  {t:'Colarte por el almacén',sk:'sig',d:0,ok:{item:1,tx:'Encuentras equipo que nadie echará de menos.'},ko:{rep:-1,tx:'Te pillan hurgando en el almacén.'}}]},
 br1:{t:'Bar de copas «El Último Salto»',tx:'Un oficial retirado reta a todos los clientes a una partida de dardos.',o:[
  {t:'Apostar a los dardos',sk:'arm',d:1,ok:{cb:40000,tx:'Ganas la partida y el bote.'},ko:{cb:-30000,tx:'Pierdes la apuesta.'}},
  {t:'Charlar con la camarera',sk:'cal',d:0,ok:{rumor:1,tx:'Te pasa un chisme sobre un contrato.'},ko:{cb:-10000,tx:'Solo te cobra las copas.'}},
  {t:'Aguantar un duelo de chupitos',sk:'sur',d:1,ok:{xp:6,rep:1,tx:'Lo ganas y el bar te aplaude.'},ko:{tx:'Amaneces con resaca, sin más consecuencias.'}}]},
 br2:{t:'Una mesa en la esquina',tx:'Un desconocido te hace una seña: tiene una propuesta que nadie más debe oír.',o:[
  {t:'Escuchar la propuesta',sk:'prc',d:0,ok:{job:1,tx:'Es un trabajo discreto y bien pagado.'},ko:{tx:'Era un timador. Te alejas a tiempo.'}},
  {t:'Seguirle fuera',sk:'sig',d:1,ok:{cb:35000,tx:'Descubres su escondite y vendes la información a un rival.'},ko:{w:1,tx:'Te descubre y te da una paliza.'}},
  {t:'Ignorarlo',none:1}]},
 cs1:{t:'Casino «Fortuna»',tx:'Mesas de juego, croupiers sonrientes y mucho dinero cambiando de manos.',o:[
  {t:'Jugar al póker',sk:'cal',d:2,ok:{cb:150000,tx:'Pillas una gran mano y limpias la mesa.'},ko:{cb:-90000,tx:'Te dejan sin fondos en tres manos.'}},
  {t:'Contar cartas en el blackjack',sk:'tac',d:1,ok:{cb:80000,tx:'Ganas sin levantar sospechas.'},ko:{cb:-40000,rep:-1,tx:'Te echan del casino por tramposo.'}},
  {t:'Apostar poco a la ruleta',sk:'cal',d:-1,ok:{cb:20000,tx:'Sales con unas ganancias modestas.'},ko:{cb:-10000,tx:'La bola cae donde no debía.'}}]},
 ch1:{t:'Casa de subastas',tx:'Una sala de excedentes militares: lotes de piezas y, con suerte, algún mech completo. Hoy solo hay puja rápida.',o:[
  {t:'Rebuscar entre la chatarra',sk:'tec',d:0,ok:{patch:1,tx:'Encuentras piezas útiles y arreglas parte de un mech.'},ko:{tx:'Solo hay óxido y cables pelados.'}},
  {t:'Comprar al peso',sk:'neg',d:0,ok:{patch:1,tx:'Consigues un lote barato de repuestos.'},ko:{cb:-20000,tx:'Te venden un lote de basura.'}},
  {t:'Buscar algo valioso',sk:'prc',d:1,ok:{item:1,tx:'Entre los restos encuentras equipo en buen estado.'},ko:{tx:'No encuentras nada de valor.'}}]},
 am1:{t:'Tienda de armas',tx:'El armero tiene género de procedencia dudosa.',o:[
  {t:'Regatear un descuento',sk:'neg',d:1,ok:{item:1,tx:'Te llevas un arma a buen precio.'},ko:{cb:-20000,tx:'Te cobra de más.'}},
  {t:'Revisar el género',sk:'tec',d:0,ok:{item:1,tx:'Detectas una pieza buena entre la morralla.'},ko:{tx:'Todo es chatarra.'}},
  {t:'Mirar escaparates',none:1}]},
 ca1:{t:'Callejón del mercado negro',tx:'Entre sombras, un contacto ofrece trabajos que no salen en el tablón oficial.',o:[
  {t:'Aceptar un encargo de infiltración',sk:'cal',d:0,ok:{job:'inf',tx:'Te pasan los detalles de un trabajo de infiltración.'},ko:{rep:-1,tx:'Desconfía de ti y se esfuma.'}},
  {t:'Seguir a un sospechoso',sk:'sig',d:1,ok:{job:'sab',tx:'Descubres un objetivo para un sabotaje bien pagado.'},ko:{w:1,tx:'Te descubre y te golpea.'}},
  {t:'Comprar equipo de contrabando',sk:'neg',d:1,ok:{item:1,tx:'Consigues equipo sin preguntas.'},ko:{cb:-30000,tx:'Era una estafa.'}}]},
 pq1:{t:'Parque de la ciudad',tx:'Un respiro entre tanto polvo y acero.',o:[
  {t:'Descansar y repasar las batallas',sk:'tac',d:-2,ok:{xp:4,tx:'Sacas conclusiones de las últimas batallas.'},ko:{tx:'No consigues relajarte.'}},
  {t:'Ayudar a una familia',sk:'ldr',d:0,ok:{rep:1,tx:'La gente del barrio habla bien de ti.'},ko:{tx:'Nadie te hace caso.'}},
  {t:'Leer el diario',sk:'cal',d:0,ok:{rumor:1,tx:'Entre líneas ves una oportunidad de negocio.'},ko:{tx:'Solo hay noticias viejas.'}}]},
 cl2:{t:'Banco de sangre',tx:'La clínica necesita donantes y ofrece una pequeña compensación.',o:[
  {t:'Donar sangre',sk:'med',d:-2,ok:{cb:10000,rep:1,tx:'Ayudas y te lo agradecen con una compensación.'},ko:{tx:'Te mareas y te mandan a casa.'}},
  {t:'Marcharse',none:1}]}
};
/* lugares: posición en la cuadrícula 5×3, franjas abiertas (0 mañana, 1 tarde, 2 noche), escenas */
const POIS=[
 {id:'cafe',n:'Cafetería',ic:'☕',col:'#8a5a3b',s:[0,1],sc:['cf1','cf2']},
 {id:'mercado',n:'Mercado',ic:'🛒',col:'#6c7a3a',s:[0,1],sc:['mercado']},
 {id:'chatar',n:'Casa de subastas',ic:'🔨',col:'#6d6f73',s:[0,1],sc:['ch1']},
 {id:'armeria',n:'Armería',ic:'🔫',col:'#596072',s:[0,1],sc:['am1']},
 {id:'clinica',n:'Clínica',ic:'⚕️',col:'#3b8f8a',s:[0,1,2],sc:['clinica','cl2']},
 {id:'taberna',n:'Taberna',ic:'🍺',col:'#9a6a24',s:[0,1,2],sc:['taberna','pelea']},
 {id:'bar',n:'Bar de copas',ic:'🍸',col:'#7a3a76',s:[1,2],sc:['br1','br2']},
 {id:'disco',n:'Discoteca',ic:'🪩',col:'#a02f8a',s:[2],sc:['ds1','ds2']},
 {id:'casino',n:'Casino',ic:'🎰',col:'#a1262a',s:[1,2],sc:['cs1']},
 {id:'callejon',n:'Callejón',ic:'🕶️',col:'#33363f',s:[2],sc:['ca1']},
 {id:'hpg',n:'Estación HPG',ic:'📡',col:'#3a5f9a',s:[0,1],sc:['hpg']},
 {id:'puerto',n:'Puerto',ic:'⚓',col:'#2f6f8f',s:[0,1],sc:['aduana','refugiados']},
 {id:'gym',n:'Simulador',ic:'🥊',col:'#7f3f2a',s:[0,1],sc:['rival','academia']},
 {id:'parque',n:'Parque',ic:'⛲',col:'#3f7f4a',s:[0,1],sc:['pq1']},
 {id:'arena',n:'Arenas',ic:'🏟️',col:'#b5651d',s:[1,2],sc:['solaris'],only:'solaris'}
];
const poisHere=()=>POIS.filter(p=>!p.only||p.only===S.loc);
function poiScene(p){
  const L=p.sc.map(i=>CSC[i]?Object.assign({id:i,ok:()=>true},typeof CSC[i]==='function'?CSC[i]():CSC[i]):SCENES.find(x=>x.id===i)).filter(x=>x&&x.ok());
  const seen=(S&&S.seenSc)||[],fresh=L.filter(x=>!seen.includes(x.id)),r=fresh.length?pick(fresh):L.length?pick(L):Object.assign({id:'x'},CSC.pq1);
  if(S){S.seenSc=[...seen,r.id].slice(-12);}
  return r;
}
function outLive(){const o=S&&S.out;return !!(o&&o.live&&o.day===S.day&&o.slot<3);}
function cityMap(){
  const o=S.out,sl=o.slot,P=poisHere(),CW=64,CH=54,GX=10,GY=14,SX=66,SY=76;
  const night=sl===2,sky=['#1b2a3a','#2a2a3a','#0a0d18'][sl],tint=['rgba(255,220,140,.06)','rgba(255,150,80,.12)','rgba(10,20,60,.35)'][sl];
  let svg=`<rect width="340" height="250" fill="${sky}"/>`;
  // calles
  for(let j=0;j<3;j++)svg+=`<rect x="0" y="${GY+CH+j*SY+2}" width="340" height="16" fill="#202733"/><path d="M0 ${GY+CH+10+j*SY} H340" stroke="#4a5568" stroke-width="1" stroke-dasharray="8 6"/>`;
  P.forEach((p,k)=>{
    const x=GX+(k%5)*SX,y=GY+Math.floor(k/5)*SY,open=p.s.includes(sl),vis=o.vis.includes(p.id);
    let win='';for(let w=0;w<3;w++)win+=`<rect x="${x+8+w*17}" y="${y+4}" width="9" height="6" fill="${night&&open?'#ffd98a':'#0a0e16'}" opacity="${night&&open?.9:.5}"/>`;
    svg+=`<g class="poi${open?'':' cl'}${vis?' vs':''}" data-act="poi" data-id="${p.id}" role="button" tabindex="0" aria-label="${esc(p.n)}${open?'':' (cerrado)'}"><title>${esc(p.n)}${open?'':' — cerrado a esta hora'}</title><rect class="pb" x="${x}" y="${y}" width="${CW}" height="${CH}" rx="5" fill="${p.col}" stroke="#0b0f17" stroke-width="1"/>${win}<text x="${x+CW/2}" y="${y+36}" font-size="24" text-anchor="middle">${p.ic}</text><text x="${x+CW/2}" y="${y+CH-3}" font-size="10" font-weight="700" text-anchor="middle" fill="#fff" stroke="#000" stroke-width=".3">${esc(p.n)}</text>${vis?`<text x="${x+CW-6}" y="${y+13}" font-size="11" fill="#9be7b0" text-anchor="middle">✓</text>`:''}${open?'':`<text x="${x+CW-6}" y="${y+13}" font-size="10" text-anchor="middle">🔒</text>`}</g>`;
  });
  svg+=`<rect width="340" height="250" fill="${tint}" pointer-events="none"/>`;
  const left=3-sl;
  modal(`<h2>${esc(SYS[S.loc].n)} · distrito</h2>
  <div class="cslots">${SLOTN.map((n,i)=>`<span class="${i===sl?'on':i<sl?'dn':''}">${n}</span>`).join('')}</div>
  <svg class="cmap" viewBox="0 0 340 250" role="img" aria-label="Mapa del distrito">${svg}</svg>
  <p class="sub" style="margin-top:8px">Toca un lugar para visitarlo. Cada visita ocupa una franja del día (te quedan ${left}). Algunos sitios solo abren a ciertas horas.</p>
  <div class="btns last"><button class="btn pri" data-act="cityx">Volver a la nave</button></div>`,true);
}
function cityBack(){
  if(outLive()){cityMap();return;}
  if(S&&S.out)S.out.live=false;hubView();
}
Object.assign(ACT,{
  city(){
    if(!S.warriors.length)return;
    if(outLive()){cityMap();return;}
    if(S.cityDay===S.day)return toast('Ya has salido hoy; descansa un día.');
    addDays(1);S.cityDay=S.day;S.out={day:S.day,slot:0,live:true,vis:[]};save();topBar();cityMap();
  },
  poi(d){
    if(!outLive())return;const o=S.out,p=poisHere().find(x=>x.id===d.id);if(!p)return;
    if(!p.s.includes(o.slot))return toast('Ese lugar está cerrado a esta hora.');
    o.slot++;o.vis.push(p.id);save();if(p.id==='chatar'&&typeof houseOpen==='function'&&houseOpen())return;if(p.id==='casino'&&typeof csOpen==='function'&&csOpen())return;startScene(poiScene(p));
  },
  cityx(){if(S.out)S.out.live=false;closeModal();hubView();},
  scend(){closeModal();cityBack();}
});
(function(){
  const _o=ACT.scopt;
  ACT.scopt=function(d){const o=SC&&SC.sc.o[+d.i];if(o&&o.none){closeModal();SC=null;cityBack();return;}_o(d);};
})();
