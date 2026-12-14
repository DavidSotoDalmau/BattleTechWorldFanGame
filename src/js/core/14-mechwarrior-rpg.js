/* ================= MechWarrior (JdR): personajes por «caminos de vida» ================= */
/* Adaptación simplificada inspirada en el sistema de caminos de vida de MechWarrior (afiliación, infancia, educación y vida real). */
const ATTR=[['BOD','Cuerpo'],['DEX','Destreza'],['RFL','Reflejos'],['INT','Inteligencia'],['WIL','Voluntad'],['CHA','Carisma'],['EDG','Suerte']];
const SKL={gun:['Artillería (BattleMech)','RFL'],pil:['Pilotaje (BattleMech)','RFL'],spc:['Pilotaje espacial','INT'],tac:['Táctica','INT'],ldr:['Liderazgo','CHA'],neg:['Negociación','CHA'],med:['Medicina','INT'],tec:['Técnico (BattleMech)','INT'],arm:['Armas ligeras','DEX'],cal:['Calle y contactos','CHA'],sur:['Supervivencia','WIL'],prc:['Percepción','INT'],sig:['Sigilo','DEX'],acr:['Acrobacia','RFL'],act:['Actuación','CHA'],adm:['Administración','INT'],apr:['Tasación','INT'],cmp:['Informática','INT'],crp:['Criptografía','INT'],dem:['Demoliciones','DEX'],dsg:['Disfraz','CHA'],drv:['Conducción','RFL'],frg:['Falsificación','DEX'],inv:['Investigación','INT'],itg:['Interrogatorio','WIL'],nav:['Navegación','INT'],pro:['Protocolo','WIL'],sec:['Sistemas de seguridad','DEX'],sso:['Operación de sensores','INT'],stg:['Estrategia','INT'],tkr:['Rastreo','INT'],tra:['Entrenamiento','INT'],clm:['Escalada','DEX'],swm:['Natación','BOD'],mar:['Artes marciales','RFL'],mel:['Armas cuerpo a cuerpo','DEX'],esc:['Escapismo','DEX'],ani:['Trato con animales','WIL'],com:['Comunicaciones','INT'],sci:['Ciencia','INT'],srg:['Cirugía','INT'],run:['Carrera','RFL'],zgo:['Gravedad cero','RFL'],thr:['Armas arrojadizas','DEX'],pre:['Prestidigitación','DEX']};
const TRAITS={vet:{n:'Veterano de guerra',d:'Has visto mucho combate.',mod:{tac:1,ldr:1}},fama:{n:'Fama en la arena',d:'Tu nombre suena en las ligas.',mod:{cal:1,neg:1}},contactos:{n:'Contactos',d:'Conoces a gente útil.',mod:{cal:1}},prodigio:{n:'Reflejos de prodigio',d:'Naciste para pilotar.',mod:{pil:1,gun:1,spc:1}},deuda:{n:'Deudas',d:'Pagas 2.000 C al mes a un prestamista.',mod:{}},rival:{n:'Rencor de un rival',d:'Alguien te quiere mal.',mod:{ldr:-1}},cicatriz:{n:'Cicatrices',d:'Impones respeto, pero tu aspecto cuesta.',mod:{neg:-1,cal:1}}};
const STAGES=[['aff','Afiliación'],['ec','Infancia temprana'],['lc','Infancia tardía'],['he','Educación superior'],['rl','Vida real']];
const PATHS={
 aff:[{n:'Federación de Soles',at:{INT:1},sk:{tac:1}},{n:'Mancomunidad Lirana',at:{CHA:1},sk:{neg:1}},{n:'Condominio de Draconis',at:{WIL:1},sk:{arm:1}},{n:'Confederación de Capela',at:{INT:1},sk:{cal:1}},{n:'Liga de Mundos Libres',at:{DEX:1},sk:{neg:1}},{n:'Periferia o independiente',at:{BOD:1},sk:{sur:1}},{n:'Nacido en una unidad mercenaria',at:{EDG:1},sk:{tec:1}}],
 ec:[{n:'Granja',at:{BOD:1},sk:{sur:1}},{n:'Colonia minera',at:{BOD:1,WIL:1},sk:{tec:1}},{n:'Ciudad industrial',at:{DEX:1},sk:{tec:1,cal:1}},{n:'Hijo de militares',at:{WIL:1},sk:{arm:1,tac:1,run:1}},{n:'Las calles',at:{DEX:1,EDG:-1},sk:{cal:2,pre:1}},{n:'Familia noble',at:{CHA:1},sk:{neg:1,ldr:1,pro:1}}],
 lc:[{n:'Escuela local',at:{INT:1},sk:{prc:1}},{n:'Aprendiz de mecánico',at:{DEX:1},sk:{tec:2}},{n:'Cadete juvenil',at:{WIL:1},sk:{arm:1,ldr:1}},{n:'Pandillas',at:{RFL:1},sk:{cal:1,arm:1,mel:1}},{n:'Hangar de simuladores',at:{RFL:1},sk:{pil:1,gun:1}}],
 he:[{n:'Academia militar (MechWarrior)',at:{RFL:1,INT:1},sk:{gun:2,pil:2,tac:1}},{n:'Universidad',at:{INT:2},sk:{med:1,neg:1,spc:1,sci:1,adm:1}},{n:'Escuela técnica',at:{INT:1,DEX:1},sk:{tec:3}},{n:'Escuela de vuelo',at:{RFL:1},sk:{spc:2,pil:1}},{n:'Escuela de medicina de campaña',at:{INT:1},sk:{med:3}},{n:'Autodidacta',at:{WIL:1},sk:{prc:1,cal:1,cmp:1}}],
 rl:[{n:'Soldado de una Casa',at:{BOD:1,WIL:1},sk:{gun:1,pil:1,arm:1,tac:1}},{n:'Mercenario veterano',at:{BOD:1},sk:{gun:2,pil:1,tac:1,neg:1},tr:'vet'},{n:'Piloto de Solaris',at:{RFL:1,CHA:1},sk:{gun:1,pil:2,cal:1},tr:'fama'},{n:'Contrabandista',at:{DEX:1},sk:{spc:1,cal:2,neg:1,frg:1}},{n:'Técnico jefe',at:{INT:1},sk:{tec:2,med:1}},{n:'Médico militar',at:{INT:1,WIL:1},sk:{med:3}},{n:'Navegante de DropShip',at:{INT:1},sk:{spc:3,prc:1,nav:1,zgo:1}}]
};
const EVT={2:{t:'Una enfermedad grave te deja secuelas.',at:{BOD:-1}},3:{t:'Contraes una deuda con un prestamista.',tr:'deuda'},4:{t:'Te ganas el rencor de un rival.',tr:'rival'},5:{t:'Un accidente te deja una cicatriz.',tr:'cicatriz'},6:{t:'Años tranquilos, sin nada reseñable.'},7:{t:'Un periodo de estudio constante.',sk:1},8:{t:'Un mentor te toma bajo su ala.',sk:1},9:{t:'Aprendes de la gente adecuada.',sk:1},10:{t:'Haces contactos útiles.',tr:'contactos'},11:{t:'Un golpe de suerte.',at:{EDG:1}},12:{t:'Eres una promesa.',at:{RFL:1},tr:'prodigio'}};
const SKEYS=Object.keys(SKL).filter(k=>k!=='gun'&&k!=='pil');
function rpgBlank(){return {at:{BOD:5,DEX:5,RFL:5,INT:5,WIL:5,CHA:5,EDG:6},sk:{},tr:[],life:[]};}
function rpgPath(c,path,label){for(const k in path.at||{})c.at[k]=clamp(c.at[k]+path.at[k],2,10);for(const k in path.sk||{})c.sk[k]=(c.sk[k]||0)+path.sk[k];if(path.tr&&!c.tr.includes(path.tr))c.tr.push(path.tr);c.life.push(label+': '+path.n);}
function rpgEvent(c,roll,skKey){const e=EVT[roll];for(const k in e.at||{})c.at[k]=clamp(c.at[k]+e.at[k],2,10);if(e.tr&&!c.tr.includes(e.tr))c.tr.push(e.tr);if(e.sk)c.sk[skKey]=(c.sk[skKey]||0)+1;c.life.push('Suceso ('+roll+'): '+e.t+(e.sk?' (+1 '+SKL[skKey][0]+')':''));}
function rpgDerive(c,npc){
  const gl=Math.min(5,c.sk.gun||0),pl=Math.min(5,c.sk.pil||0);delete c.sk.gun;delete c.sk.pil;
  c.g=clamp(7-gl,npc?3:2,6);c.p=clamp(8-pl,npc?4:3,6);c.xp=0;c.w=0;c.k=0;c.m=0;c.edge=edgeMax(c);return c;
}
const edgeMax=w=>Math.ceil(w.at.EDG/3);

/* nombres sin repetir: evita los que ya hay en la compañía (guerreros, reclutas, pilotos de caza) y los generados hace poco */
const NAMEREC=[];
function usedNames(){const u=new Set(NAMEREC);try{if(S){for(const l of [S.warriors,S.recruits,S.apool])(l||[]).forEach(w=>w&&w.name&&u.add(w.name));(S.aero||[]).forEach(a=>a.pil&&u.add(a.pil.name));}}catch(e){}return u;}
function uniqueName(){const u=usedNames();let n;for(let i=0;i<60;i++){n=pick(FIRST)+' '+pick(LAST);if(!u.has(n))break;}NAMEREC.push(n);if(NAMEREC.length>40)NAMEREC.shift();return n;}
function rpgGen(npc=true){
  const c=rpgBlank();
  for(const [st] of STAGES){const path=pick(PATHS[st]);rpgPath(c,path,STAGES.find(x=>x[0]===st)[1]);const roll=r2();rpgEvent(c,roll,pick(SKEYS));}
  c.name=uniqueName();c.id=newId();return rpgDerive(c,npc);
}
function skillLevel(w,k){if(k==='gun')return clamp(7-w.g,0,7);if(k==='pil')return clamp(8-w.p,0,7);return (w.sk&&w.sk[k])||0;}
const attrBonus=(w,a)=>Math.floor((((w.at&&w.at[a])||5)-5)/2);
function traitMod(w,k){return (w.tr||[]).reduce((a,t)=>a+((TRAITS[t]&&TRAITS[t].mod[k])||0),0);}
function rpgCheck(w,sk,diff){
  const a=SKL[sk][1],L=skillLevel(w,sk),ab=attrBonus(w,a),tm=traitMod(w,sk),mod=L+ab+tm,tn=8+(diff||0)+(L<=0&&sk!=='gun'&&sk!=='pil'?1:0),need=clamp(tn-mod,2,13);
  return {sk,tn,mod,need,p:P2(need),parts:`nivel ${L}${ab?', '+(ab>0?'+':'')+ab+' '+a:''}${tm?', rasgos '+(tm>0?'+':'')+tm:''}`};
}
function rpgRoll(w,c){const roll=r2(),dice=LD.slice();return {k:'rpg',n:w.name,skill:SKL[c.sk][0],tn:c.tn,mod:c.mod,need:c.need,dice,roll,ok:roll>=c.need};}
/* funciones en la compañía */
const ROLES=[['cmd','Comandante','ldr'],['neg','Negociador','neg'],['med','Médico','med'],['nav','Navegante','spc'],['tec','Jefe técnico','tec']];
const pcW=()=>S.warriors.find(w=>w.pc)||null;
const pcMech=()=>{const w=pcW();return w?S.mechs.find(m=>m.pilot===w.id)||null:null;};
function ensurePc(){if(!S||!S.warriors||!S.warriors.length)return;let w=pcW();
  if(!w){const m=S.mechs.find(x=>x.pilot&&S.warriors.some(y=>y.id===x.pilot));w=m?S.warriors.find(y=>y.id===m.pilot):S.warriors[0];if(!w)return;w.pc=true;}
  S.pcId=w.id;if(!S.mechs.some(m=>m.pilot===w.id)){const f=S.mechs.find(m=>!m.pilot&&m.sys===S.loc);if(f){f.pilot=w.id;jlog(`${w.name} toma el mando de ${mechName(f)}.`);}}
  S.roles=S.roles||{};S.roles.cmd=w.id;}
function roleW(r){return S.warriors.find(x=>x.id===(S.roles||{})[r])||null;}
function roleLvl(r,k){const w=S&&S.warriors?roleW(r):null;return w?skillLevel(w,k):0;}
function autoRoles(force,cmdId){
  S.roles=S.roles||{};
  for(const [r,,k] of ROLES){const cur=S.warriors.find(x=>x.id===S.roles[r]);if(cur&&!force)continue;
    if(r==='cmd'&&(S.pcId||cmdId)){S.roles[r]=S.pcId||cmdId;continue;}
    let best=null;for(const w of S.warriors){const l=skillLevel(w,k)+attrBonus(w,SKL[k][1]);if(!best||l>best.l)best={w,l};}
    S.roles[r]=best?best.w.id:null;}
}
const initBonus=()=>{const w=roleW('cmd');return (w?((skillLevel(w,'ldr')>=3?1:0)+(skillLevel(w,'tac')>=4?1:0)):0)+(B&&B.turn===1?(B.prepInit||0):0);};
const navFactor=()=>1-.05*Math.min(6,roleLvl('nav','spc'));
const techDisc=()=>1-.03*roleLvl('tec','tec');
const medLvl=()=>roleLvl('med','med');
function recruitCost(w){return Math.round((8000*(12-w.g-w.p)+10000+1500*Object.values(w.sk||{}).reduce((a,b)=>a+b,0))*(w.disc?.6:1));}
const FIRST=['Aleksandr','Jaime','Mara','Kenji','Ilse','Tomás','Nadia','Hiro','Elena','Marcus','Sofía','Dmitri','Lucía','Owen','Rina','Víktor','Anya','Bruno','Carla','Declan','Eira','Felix','Greta','Hector','Ingrid','Jonas','Kaito','Lena','Mateo','Nora','Oskar','Petra','Quinn','Rafael','Selene','Tobias','Ulrika','Vera','Wen','Xiomara','Yuri','Zara','Akira','Beatriz','Calum','Dariya','Emil','Fiona','Gustavo','Hana','Ivo','Jun','Katya','Liam','Mei','Nikolai','Olga','Pavel','Rosa','Sven','Tess','Uriel','Valeria','Wulf','Ximena','Yara','Zoltan','Amara','Boris','Camila','Dante','Esme','Fergus','Gael','Helga','Isidro','Jia','Kofi','Leila','Mirko','Nuria','Orla','Pilar','Quentin','Rurik','Saskia','Tarik','Una','Vasco','Wanda','Yusuf','Zinaida','Alba','Brian','Chiara','Dov','Edda','Fabio','Gwen','Hugo','Irina','Joaquín','Kira','Lars','Marta','Neil','Odette','Pedro','Ruth','Stefan','Tamsin','Ugo','Violeta','Wojtek','Yelena','Zeno','Adela','Bashir','Cora','Dev','Eitan','Farah','Goran','Haru','Ilya','Jade'];
const LAST=['Kerensky','Vega','Okada','Brandt','Salazar','Hale','Morrow','Tanaka','Castillo','Reyes','Volkov','Sterling','Ibarra','Hawke','Duval','Méndez','Abernathy','Bianchi','Calloway','Dragomir','Eriksen','Fontaine','Garrido','Holloway','Ishikawa','Jovanović','Kowalski','Lindqvist','MacAllister','Navarro','Ortega','Petrov','Quintero','Rasmussen','Sandoval','Thorne','Ueda','Vasquez','Whitlock','Xavier','Yamamoto','Zielinski','Aldana','Barros','Cortés','Delacroix','Ellison','Farrow','Gallagher','Hartmann','Iglesias','Jansen','Kobayashi','Lombardi','Marchetti','Nakamura','Ostrander','Pellegrini','Quiroga','Ramírez','Sokolov','Teague','Underhill','Valdés','Wexler','Yoshida','Zamora','Ashford','Bergström','Chandra','Dunmore','Espinoza','Fairbanks','Grimaldi','Hollis','Iwasaki','Jankowski','Kessler','Larkin','Moreau','Novak','Oyelaran','Pryce','Rinaldi','Strand','Takahashi','Uchida','Varga','Wolfe','Yilmaz','Zhao','Almeida','Blackwood','Cardenas','Donovan','Estrada','Fitzgerald','Gutiérrez','Hargrove','Imai','Janssen','Kuznetsov','Leclerc','Montoya','Nakagawa','Ochoa','Peralta','Rossi','Santoro','Trevino','Urbina','Vidal','Wang','Yoon','Zubiri'];
const EMP=['Casa Davion','Casa Steiner','Casa Kurita','Casa Liao','Casa Marik','Liga Mercantil de Hanse','Colonos de Tikonov'];
const MTYPES=[{id:'raid',n:'Incursión',obj:'destroy',d:'Destruye o expulsa a todas las fuerzas enemigas.'},{id:'amb',n:'Emboscada',obj:'destroy',d:'El enemigo despliega cerca. Destruye o expulsa a todos.'},{id:'def',n:'Defensa de posición',obj:'survive',turns:8,d:'Resiste 8 turnos o elimina al enemigo.'},
 {id:'urb',n:'Combate urbano',obj:'destroy',urban:true,d:'Ciudad: los edificios bloquean la visión y pueden derrumbarse. El enemigo usa mechs, vehículos e infantería. Destruye o expulsa a todos.'},
 {id:'cdef',n:'Defensa de la ciudad',obj:'survive',turns:8,urban:true,d:'Aguanta 8 turnos entre los edificios o elimina al enemigo.'},
 {id:'dem',n:'Demolición',obj:'dem',turns:10,urban:true,d:'Derriba el edificio marcado con ★ (o elimina al enemigo) en 10 turnos.'},
 {id:'sur',n:'Supervivencia',obj:'survive',turns:10,d:'Terreno hostil y sin respaldo: aguanta 10 turnos o elimina al enemigo. Antes del combate hay pruebas de Supervivencia y Percepción.'},
 {id:'rec',n:'Recuperación tecnológica',obj:'destroy',d:'Asegura un convoy con tecnología enemiga: tu mejor Técnico decide cuánto material recuperas.'}];
const DIFF=[{n:'Fácil',f:.5,p:.8},{n:'Normal',f:.95,p:1},{n:'Difícil',f:1.2,p:1.35},{n:'Brutal',f:1.5,p:1.8}];
const PACKS={
  bal:{n:'Lanza equilibrada',d:'Phoenix Hawk, Shadow Hawk, Wolverine y Wasp. 1.200.000 C.',mechs:['PXH1','SHD2H','WVR6R','WSP1A'],cb:1200000},
  lig:{n:'Lanza ligera y rápida',d:'Jenner, Wasp, Stinger y Commando. 2.200.000 C.',mechs:['JR7D','WSP1A','STG3R','COM2D'],cb:2200000},
  pes:{n:'Lanza lenta y pesada',d:'Warhammer, Centurion, Hunchback y Locust. 600.000 C.',mechs:['WHM6R','CN9A','HBK4G','LCT1V'],cb:600000}
};
const XPC={5:30,4:60,3:120,2:240,1:480,0:960};
const newId=()=>++S.nid;
function dateStr(){const d=S.day;return `${1+d%30}/${1+Math.floor(d/30)%12}/${(+S.era||3025)+Math.floor(d/360)}`;}
function jlog(m){S.log.unshift(`${dateStr()} · ${m}`);S.log=S.log.slice(0,60);}
function mkWarrior(){return rpgGen(true);}
function mkMech(key,used){
  const st=freshState(key);
  if(used){for(const l of LOCS){const f=.5+Math.random()*.4;st.ar[l]=Math.round(st.ar[l]*f);if(st.ar[l+'r']!==undefined)st.ar[l+'r']=Math.round(st.ar[l+'r']*f);}
    if(Math.random()<.5){const d=MECHS[key],i=rnd(d.wp.length),loc=d.wp[i][1],L=layout(key)[loc],s=L.findIndex(x=>x.t==='w'&&x.i===i);if(s>=0)st.crit[loc]=[s];}}
  return {id:newId(),key,pilot:null,sys:S&&S.loc,st};
}
function startCampaign(pk,name,custom,era,cmdr){
  const P=custom||PACKS[pk],E=era==='3050'?'3050':'3025';
  S={v:2,name:name||'Los Lobos Grises',era:E,loc:E==='3050'?'outreach':'galatea',ds:P.mechs.length<=4?'LEO':'UNI',js:null,sel:null,day:0,cb:P.cb,rep:40,techs:2,nid:0,mechs:[],warriors:[],contracts:[],active:null,market:[],recruits:[],log:[],mday:0,customs:[],news:[],specials:[],tlk:null,roles:{},cityDay:-1};
  P.mechs.forEach((k,i)=>{const m=mkMech(k);let w;if(i===0&&cmdr){w=cmdr;w.id=newId();}else w=mkWarrior();S.warriors.push(w);m.pilot=w.id;S.mechs.push(m);});
  S.pcId=S.warriors[0].id;S.warriors[0].pc=true;if(cmdr&&cmdr.call)S.warriors[0].call=cmdr.call;
  autoRoles(true,S.pcId);
  S.mrb={rel:S.rep,exp:expLevel(),rev:0,ok:0,bad:0};S.tlk=dkey();
  genMarket();genContracts();jlog(`Nace la compañía ${S.name} (año ${E}), con base en ${SYS[S.loc].n}.`);save();B=null;TAB='co';show();
}
function genMarket(){S.mday=S.day;const keys=Object.keys(MECHS).filter(k=>!MECHS[k].clan&&!MECHS[k].custom&&mechAvail(k)),ckeys=Object.keys(MECHS).filter(k=>MECHS[k].clan&&!MECHS[k].custom&&mechAvail(k)&&MECHS[k].c<=12000000);S.market=[];for(let i=0;i<6;i++){const k=(dkey()>=305101&&Math.random()<.14)?pick(ckeys):pick(keys),used=Math.random()<.5;const m=mkMech(k,used);S.market.push({m,price:Math.round(MECHS[k].c*(used?.65:1.15)*(MECHS[k].clan?1.5:1))});}
  S.recruits=[mkWarrior(),mkWarrior(),mkWarrior()];}
function compRating(){return S.mechs.map(m=>rating(m.key)).sort((a,b)=>b-a).slice(0,4).reduce((a,b)=>a+b,0)||200;}
function genContracts(){
  const K=dkey(),km=monthIdx(K);
  S.contracts=[];const ref=compRating();
  const pool=SYSK.filter(k=>inhab(k)&&EMPN[OWN(k)]&&POP(k)>=2e6),used=new Set();
  const wars=[];for(const id of SYSK){const w=warOf(id,K);if(w&&POP(id)>0)wars.push({id,w});}
  const choose=list=>{for(let t=0;t<90;t++){const k=pick(list);if(used.has(k))continue;if(Math.random()<Math.exp(-hyp(S.loc,k)/220)||t>80){used.add(k);return k;}}return pick(list);};
  const nWar=Math.min(wars.length,Math.random()<.7?3:2);
  let mk=(sys,w)=>{const df=DIFF[Math.min(3,rnd(4))],n=1+rnd(3),urb=Math.random()<urbP(sys),types=Array.from({length:n},()=>pick(MTYPES.filter(t=>!!t.urban===urb&&(!t.req||t.req()))).id);
    let own=OWN(sys),foe='is',cl=null,ctx='',emp,ef='PIR';
    if(w){const nm=a=>FAC[a]?FAC[a].n:a;
      if(w.clan){foe='clan';cl=w.clan;ef=w.clan;const is=isClan(w.prev)?w.nw:w.prev;emp=empOf(is);
        ctx=(warName(K)||'Guerra Clan')+(isClan(w.prev)?': liberación frente al '+nm(cl):': defensa frente al '+nm(cl));}
      else{const att=w.nw,def=w.prev,side=Math.random()<.5?def:att;emp=empOf(side);ef=side===att?def:att;ctx=(warName(K)||'Conflicto')+': '+nm(def)+' y '+nm(att)+' se disputan el sistema';}}
    else emp=empOf(own);
    return {id:newId(),sys,emp,df:DIFF.indexOf(df),types,done:0,salv:pick([20,30,40,50,60]),foe,cl,ef,ctx,trans:pick([100,100,100,100,75,75,50]),tv2:1,est:Math.round(ref*df.f*1200*df.p*repMul()*(foe==='clan'?1.25:1)/1000)*1000};};
  const mk0=mk;mk=(sys,w)=>{const c=mk0(sys,w);c.dg=dgRating();c.sup=pick([0,50,50,75,100]);c.bl=pick([0,10,25,25,50]);c.est=contractEst(c,DIFF[c.df].p);c.cm=c.est;return c;};
  const picks=wars.slice().sort(()=>Math.random()-.5);
  for(const x of picks){if(S.contracts.length>=nWar)break;if(used.has(x.id))continue;used.add(x.id);S.contracts.push(mk(x.id,x.w));}
  while(S.contracts.length<5)S.contracts.push(mk(choose(pool),null));
  S.specials=(S.specials||[]).filter(sp=>km<=sp.exp);
  S.specials.forEach(sp=>{if(!S.contracts.some(x=>x.id===sp.id)&&!sp.gone)S.contracts.unshift(sp);});
}
function addDays(n){
  for(let i=0;i<n;i++){S.day++;tlTick();
    if(S.day%7===0){maintWeek();S.warriors.forEach(w=>{if(w.w>0)w.w--;if(w.w>1&&medLvl()>=3)w.w--;});(S.aero||[]).forEach(a=>{if(a.pil&&a.pil.w>0)a.pil.w--;});(S.apool||[]).forEach(q=>{if(q.w>0)q.w--;});}
    if(S.day%30===0){S.warriors.forEach(w=>{if(w.edge==null)w.edge=edgeMax(w);if(w.edge<edgeMax(w))w.edge++;if((w.tr||[]).includes('deuda'))S.cb-=2000;});const car=S.career&&!S.career.indep,cost=(car?S.warriors.filter(w=>!w.loan).length*1500+Math.max(0,S.techs-2)*1000+S.mechs.filter(m=>!m.loan).reduce((a,m)=>a+MECHS[m.key].t*250,0):salariesMonthly()+S.techs*1000+S.mechs.reduce((a,m)=>a+MECHS[m.key].t*250,0))+(car?0:shipMonthly())+supMonthly()+(typeof aeroMonthly==='function'?aeroMonthly():0)+(typeof wsMonthly==='function'?wsMonthly():0);S.cb-=cost;if(car&&typeof careerPay==='function')careerPay();if(typeof solMonth==='function')solMonth();jlog(`Nómina y mantenimiento mensuales: -${fmt(cost)} C.`);}
  }
  if(S.day-S.mday>=30)genMarket();
  HOOK.emit('days',n);
}
const CRITC={eng:150000,gyro:100000,sens:30000,cock:100000,life:20000,act:20000};
function toast(m){modal(`<p>${esc(m)}</p><div class="btns"><button class="btn pri" data-act="close">Entendido</button></div>`,false,true);}

