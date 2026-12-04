/* ====== CIUDAD CAMINABLE: mapa de calles por el que mueves a tu personaje ====== */
const CTS=16;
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
const PRI=['puerto','cafe','mercado','taberna','clinica','armeria','chatar','hpg','bar','parque','gym','casino','disco','callejon','arena'];
const THEMES={FS:['#1d2a44','#2a3d63'],CC:['#27332a','#3a4a38'],DC:['#331e22','#47292e'],LA:['#1f2c3d','#33465e'],FWL:['#2a2236','#3c3150']};
const effRep=()=>S.rep+(S.sol&&S.sol.champ?20:0)+(S.sol?Math.floor((S.sol.fame||0)/10):0);
let CW=null;
function cityGen(id){
  const cap=CAPS[id],pop=POP(id),rng=GFX.rng(GFX.hashStr('city'+id));
  let bx=3,by=2;if(cap){bx=6;by=4;}else if(pop>=1e8){bx=5;by=3;}else if(pop>=1e7){bx=4;by=3;}else if(pop>=1e6){bx=4;by=2;}
  const W=bx*4+1,H=by*4+1,blocks=[];
  for(let j=0;j<by;j++)for(let i=0;i<bx;i++)blocks.push({i,j,x:i*4+1,y:j*4+1,t:'res'});
  const take=(i,j)=>{const b=blocks.find(q=>q.i===i&&q.j===j);return b&&b.t==='res'?b:null;};
  const lms=[];
  if(cap)cap.lm.forEach(l=>{const b=take(l.bp[0],l.bp[1])||blocks.find(q=>q.t==='res');if(b){b.t='lm';b.id=l.id;b.lm=l;lms.push(b);}});
  const avail=PRI.filter(k=>{const p=POIS.find(x=>x.id===k);return p&&(!p.only||p.only===id);});
  const free=blocks.filter(b=>b.t==='res');for(let k=free.length-1;k>0;k--){const r=Math.floor(rng()*(k+1));[free[k],free[r]]=[free[r],free[k]];}
  const n=Math.max(3,Math.min(avail.length,free.length-(cap?2:1)));
  avail.slice(0,n).forEach((pid,k)=>{free[k].t='poi';free[k].id=pid;});
  free.slice(n).forEach((b,k)=>{if(k%2===0)b.t='park';});
  const walk=[];for(let y=0;y<H;y++){walk.push([]);for(let x=0;x<W;x++)walk[y].push(x%4===0||y%4===0);}
  blocks.forEach(b=>{b.ex=b.x+1;b.ey=b.y+3;if(b.t==='park'||b.t==='res')for(let y=b.y;y<b.y+3;y++)for(let x=b.x;x<b.x+3;x++)if(b.t==='park')walk[y][x]=true;});
  const pb=blocks.find(b=>b.id==='puerto')||blocks.find(b=>b.t==='poi')||blocks[0];
  return {id,W,H,blocks,walk,cap,start:{x:pb.ex,y:pb.ey},th:(cap&&cap.th)||OWN(id),rng:GFX.rng(GFX.hashStr('trees'+id))};
}
function cityBfs(m,a,b){
  const q=[[a.x,a.y]],prev={},k=(x,y)=>x+','+y;prev[k(a.x,a.y)]=null;
  while(q.length){const [x,y]=q.shift();if(x===b.x&&y===b.y)break;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=m.W||ny>=m.H||!m.walk[ny][nx]||k(nx,ny) in prev)continue;prev[k(nx,ny)]=[x,y];q.push([nx,ny]);}}
  if(!(k(b.x,b.y) in prev))return null;
  const path=[];let c=[b.x,b.y];while(c){path.unshift({x:c[0],y:c[1]});c=prev[k(c[0],c[1])];}return path;
}
function blockAt(m,x,y){return m.blocks.find(b=>x>=b.x&&x<b.x+3&&y>=b.y&&y<b.y+3);}
function cityDraw(m,o){
  const sl=o.slot,night=sl===2,T=CTS,th=THEMES[m.th]||['#222b36','#2f3a48'],sky=['#1b2a3a','#2a2a3a','#0a0d18'][sl],tint=['rgba(255,220,140,.06)','rgba(255,150,80,.12)','rgba(10,20,60,.35)'][sl];
  let s=`<rect width="${m.W*T}" height="${m.H*T}" fill="#232b36"/>`;
  for(let y=0;y<m.H;y+=4)s+=`<path d="M0 ${y*T+T/2} H${m.W*T}" stroke="#4a5568" stroke-width="1" stroke-dasharray="6 5" opacity=".5"/>`;
  for(let x=0;x<m.W;x+=4)s+=`<path d="M${x*T+T/2} 0 V${m.H*T}" stroke="#4a5568" stroke-width="1" stroke-dasharray="6 5" opacity=".5"/>`;
  const tr=GFX.rng(GFX.hashStr('t'+m.id));
  m.blocks.forEach(b=>{
    const x=b.x*T,y=b.y*T,w=3*T,h=3*T;
    if(b.t==='park'){s+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#25402b"/>`;for(let k=0;k<4;k++)s+=`<circle cx="${x+6+tr()*(w-12)}" cy="${y+6+tr()*(h-12)}" r="${4+tr()*3}" fill="#3a7a48"/>`;s+=`<circle cx="${x+w/2}" cy="${y+h/2}" r="4" fill="#3a6f9a"/>`;return;}
    if(b.t==='res'){s+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${th[0]}"/>`;for(let k=0;k<3;k++){const bx=x+3+k*15,by=y+4+(k%2)*8;s+=`<rect x="${bx}" y="${by}" width="12" height="${14+(k%2)*8}" fill="${th[1]}"/><rect x="${bx+3}" y="${by+3}" width="3" height="3" fill="${night?'#ffd98a':'#0a0e16'}" opacity="${night?.8:.5}"/>`;}return;}
    const lm=b.t==='lm',p=lm?{id:b.id,n:LT(b.lm.n),ic:b.lm.ic,col:b.lm.col,s:[0,1,2]}:POIS.find(q=>q.id===b.id);
    const open=p.s.includes(sl),vis=!lm&&o.vis.includes(p.id),lock=lm&&effRep()<b.lm.rep;
    s+=`<g class="poi${open&&!lock?'':' cl'}${vis?' vs':''}" data-bid="${b.id}"><rect class="pb" x="${x}" y="${y}" width="${w}" height="${h}" rx="${lm?6:4}" fill="${p.col}" stroke="${lm?'#ffd166':'#0b0f17'}" stroke-width="${lm?2:1}"/>`;
    for(let k=0;k<3;k++)s+=`<rect x="${x+4+k*14}" y="${y+3}" width="8" height="4" fill="${night&&open?'#ffd98a':'#0a0e16'}" opacity="${night&&open?.9:.5}"/>`;
    s+=`<text x="${x+w/2}" y="${y+h/2+9}" font-size="${lm?24:20}" text-anchor="middle">${p.ic}</text>${lock?`<text x="${x+w-8}" y="${y+12}" font-size="11" text-anchor="middle">🔒</text>`:''}</g>`;
    s+=`<rect x="${b.ex*T+2}" y="${b.ey*T+3}" width="${T-4}" height="3" fill="${open&&!lock?'#e8c36a':'#555'}"/>`;
  });
  s+=`<rect width="${m.W*T}" height="${m.H*T}" fill="${tint}" pointer-events="none"/>`;
  return s;
}
function cityWalkRender(){
  const o=S.out,m=CW.m,left=3-o.slot,T=CTS,pos=o.pos||m.start,sl=o.slot;
  const cap=m.cap?`<div class="sub" style="margin-bottom:4px">${LT(L3('Capital','Capital','Hauptstadt'))} · ${LT(L3('prestigio','standing','Ansehen'))} ${effRep()}</div>`:'';
  modal(`<h2>${esc(SYS[S.loc].n)}</h2>${cap}
  <div class="cslots">${SLOTN.map((n,i)=>`<span class="${i===sl?'on':i<sl?'dn':''}">${n}</span>`).join('')}</div>
  <svg class="cmap" id="cwsvg" data-act="cwalk" viewBox="0 0 ${m.W*T} ${m.H*T}" role="img" aria-label="${LT(L3('Mapa de la ciudad','City map','Stadtplan'))}">${cityDraw(m,o)}<g id="cav" transform="translate(${pos.x*T+T/2} ${pos.y*T+T/2})"><circle r="6" fill="#ffd24d" stroke="#10141c" stroke-width="2"/><circle r="2.2" fill="#10141c"/></g></svg>
  <p class="sub" id="cwcap" style="margin-top:8px">${LT(L3('Toca un edificio o una calle para caminar hasta allí. Cada visita ocupa una franja del día (te quedan '+left+'). Algunos sitios solo abren a ciertas horas.','Tap a building or a street to walk there. Each visit takes one slot of the day ('+left+' left). Some places only open at certain hours.','Tippe auf ein Gebäude oder eine Straße, um dorthin zu gehen. Jeder Besuch belegt einen Tagesabschnitt ('+left+' übrig). Manche Orte öffnen nur zu bestimmten Zeiten.'))}</p>
  <div class="btns last"><button class="btn pri" data-act="cityx">${LT(L3('Volver a la nave','Back to the ship','Zurück zum Schiff'))}</button></div>`,true);
}
function cityWalkMap(){
  if(!CW||CW.id!==S.loc)CW={id:S.loc,m:cityGen(S.loc),tok:0};
  const o=S.out;if(!o.pos||o.sys!==S.loc){o.pos={...CW.m.start};o.sys=S.loc;}
  cityWalkRender();
}
function cityCap(t){const e=document.getElementById('cwcap');if(e)e.textContent=t;}
function cityGoto(tx,ty,onArrive){
  if(!CW||!outLive())return;const m=CW.m,o=S.out;if(CW.moving)return;
  const path=cityBfs(m,o.pos,{x:tx,y:ty});if(!path||path.length<2){if(onArrive)onArrive();return;}
  const my=++CW.tok;CW.moving=true;let i=1;
  const step=()=>{
    if(CW.tok!==my)return;const p=path[i],av=document.getElementById('cav');
    if(av)av.setAttribute('transform',`translate(${p.x*CTS+CTS/2} ${p.y*CTS+CTS/2})`);
    o.pos={x:p.x,y:p.y};i++;
    if(i<path.length)setTimeout(step,CW.fast?0:60);else{CW.moving=false;save();if(onArrive)onArrive();}
  };
  setTimeout(step,CW.fast?0:60);
}
function lmEnter(b){
  const lm=b.lm,o=S.out;
  if(effRep()<lm.rep){
    modal(`<h3>${esc(LT(lm.n))}</h3><p>${LT(L3('La guardia te cierra el paso: este lugar solo recibe a quien tiene el prestigio necesario.','The guards bar your way: this place only receives those with the necessary standing.','Die Wache versperrt dir den Weg: Dieser Ort empfängt nur Leute mit dem nötigen Ansehen.'))}</p>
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
  return {id:'lm_'+lm.id,ok:()=>true,t:LT(lm.n),tx:LT(lm.tx),o:O};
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
function cityTap(tx,ty){
  const m=CW.m,o=S.out;if(tx<0||ty<0||tx>=m.W||ty>=m.H)return;
  const b=blockAt(m,tx,ty);
  if(b&&(b.t==='poi'||b.t==='lm')){
    const p=b.t==='lm'?{n:LT(b.lm.n),s:[0,1,2]}:POIS.find(q=>q.id===b.id);
    cityCap(`${LT(L3('Hacia','Heading to','Auf dem Weg zu'))}: ${LT(typeof p.n==='string'?p.n:p.n)}`);
    cityGoto(b.ex,b.ey,()=>{
      if(!outLive())return;
      if(b.t==='lm')return lmEnter(b);
      ACT.poi({id:b.id});
    });
    return;
  }
  if(b&&b.t==='res'){cityCap(LT(L3('Viviendas particulares.','Private homes.','Privatwohnungen.')));return;}
  if(m.walk[ty][tx])cityGoto(tx,ty);
}
