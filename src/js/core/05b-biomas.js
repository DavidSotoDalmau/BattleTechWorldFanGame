/* ================= escenarios: biomas, relieve y peligros ================= */
/* Terrenos nuevos: hl colina (nivel 1) · mt montaña (nivel 2) · la lava · ic hielo · sw pantano · dp terreno blando (dunas, ventisca, ceniza) */
const LV={hl:1,mt:2};
const lvlAt=(M,q,r)=>{const k=hk(q,r);if(M.lv&&M.lv[k]!=null)return M.lv[k];return LV[M.t[k]]||0;};   // M.lv: alturas por casilla (mapas de arena, 0 = suelo, negativo = foso)
const BIOMES={
  tem:{n:'Llanuras templadas',d:'Campo abierto, bosques y alguna colina.',pal:null,heat:0},
  des:{n:'Desierto árido',d:'Dunas que frenan a los vehículos de ruedas y calor ambiental: los mechs disipan peor.',pal:{c:'#b99a5e',lw:'#8a8a4a',hw:'#6a7a3e',ro:'#8c6a4a',wa:'#3a8ea8'},heat:-1},
  arc:{n:'Tundra helada',d:'Nieve profunda, lagos helados donde es fácil resbalar y frío que ayuda a disipar calor.',pal:{c:'#d4e0e6',lw:'#9fb8b0',hw:'#5f857c',ro:'#8d98a2',wa:'#7fb4cf'},heat:1},
  vol:{n:'Campo volcánico',d:'Ríos de lava (+5 de calor por turno dentro de ellos), ceniza y calor ambiental.',pal:{c:'#3b3532',lw:'#4f4136',hw:'#5a3a2c',ro:'#2d2927',wa:'#3b3f4a'},heat:-2},
  pan:{n:'Pantano',d:'Barro y charcas: los vehículos de ruedas se atascan.',pal:{c:'#4e5f3a',lw:'#3f5a35',hw:'#2c4a2e',ro:'#5b5a46',wa:'#3c6a58'},heat:0},
  alt:{n:'Tierras altas',d:'Colinas y montañas: la altura da ventaja y bloquea la visión.',pal:{c:'#6a7a52',lw:'#4f7a46',hw:'#32623a',ro:'#8a8478',wa:'#2f6f99'},heat:0}
};
/* bioma del planeta: fijo por sistema (con algunas excepciones conocidas) y una variante secundaria */
const BIOFIX={tharkad:'arc',northwind:'alt',hesperusii:'des',helm:'des',luthien:'tem',galatea:'tem',outreach:'tem',solaris:'tem',terra:'tem',coventry:'tem',newavalon:'tem',sian:'tem',tikonov:'tem',wolcott:'alt',tukayyid:'tem'};
function hashS(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function bioFor(sys,mt){
  const keys=['tem','des','arc','vol','pan','alt'],h=hashS(String(sys||'x')),a=BIOFIX[sys]||keys[h%6],b=keys[(h>>>8)%6];
  let bio=Math.random()<.7?a:b;
  if(mt&&mt.id==='amb'&&Math.random()<.5)bio='alt';
  return bio;
}
const bioHeat=()=>(B&&B.map&&BIOMES[B.map.biome]?BIOMES[B.map.biome].heat:0);
function genMap(W=15,H=17,bio='tem'){
  const M={W,H,t:{},bd:{},biome:bio},all=[];
  for(let x=0;x<W;x++)for(let y=0;y<H;y++){const {q,r}=fromOff(x,y);all.push([q,r]);M.t[hk(q,r)]='c';}
  const blob=(type,cnt,sz,over)=>{for(let i=0;i<cnt;i++){let [q,r]=pick(all);const n=sz+rnd(sz);
    for(let j=0;j<n;j++){if(inMap(M,q,r)&&(M.t[hk(q,r)]==='c'||over))M.t[hk(q,r)]=type;const d=pick(DIRS);q+=d[0];r+=d[1];}}};
  const skirt=(from,to,p)=>{for(const [q,r] of all)if(M.t[hk(q,r)]===from)for(const d of DIRS){const k=hk(q+d[0],r+d[1]);if(M.t[k]==='c'&&Math.random()<p)M.t[k]=to;}};
  const river=type=>{ // río de norte a sur con pasos practicables
    let x=3+rnd(W-6),y=2,cells=[];
    while(y<H-2){const h=fromOff(x,y);cells.push(hk(h.q,h.r));
      const rr=Math.random();if(rr<.35&&x>2)x--;else if(rr<.7&&x<W-3)x++;y++;
      if(Math.random()<.4){const h2=fromOff(x,y-1);cells.push(hk(h2.q,h2.r));}}
    for(const k of cells)M.t[k]=type;
    for(let i=0;i<2;i++){const k=pick(cells);M.t[k]=type==='la'?'ro':'c';}};
  switch(bio){
    case 'des':blob('dp',7,8);blob('ro',5,5);blob('hl',3,5);blob('lw',2,4);blob('wa',1,3);break;
    case 'arc':blob('dp',5,7);blob('ic',2,7);blob('hw',4,5);blob('lw',3,6);blob('ro',3,5);blob('hl',2,5);blob('mt',1,3);skirt('mt','hl',.7);break;
    case 'vol':river('la');if(Math.random()<.5)river('la');blob('ro',6,5);blob('hl',3,5);blob('mt',2,4);blob('dp',3,6);skirt('mt','hl',.7);break;
    case 'pan':blob('sw',8,8);blob('wa',3,5);blob('hw',4,6);blob('lw',4,6);break;
    case 'alt':blob('mt',3,5);skirt('mt','hl',.8);blob('hl',5,7);blob('lw',4,6);blob('hw',2,5);blob('ro',3,5);blob('wa',1,4);break;
    default:blob('lw',6,8);blob('hw',3,5);blob('ro',4,5);blob('wa',2,5);blob('hl',2,5);
  }
  for(const [q,r] of all){const o=toOff(q,r);if(o.y<=1||o.y>=H-2)M.t[hk(q,r)]='c';}
  /* poblado con carretera */
  if(Math.random()<(bio==='pan'?.3:.5)){
    const cx=3+rnd(W-6),cy=5+rnd(H-10),c0=fromOff(cx,cy);
    for(let y=0;y<H;y++){const h=fromOff(cx,y),k=hk(h.q,h.r);if(M.t[k]!=='la'&&!LV[M.t[k]]&&!/^b/.test(M.t[k]||''))M.t[k]='rd';}
    const spots=[[c0.q,c0.r],...DIRS.map(d=>[c0.q+d[0],c0.r+d[1]]).filter(()=>Math.random()<.55)];
    for(const [q,r] of spots){if(!inMap(M,q,r))continue;const t=Math.random()<.2?'bh':Math.random()<.5?'bm':'bl';M.t[hk(q,r)]=t;M.bd[hk(q,r)]={cf:BLD[t].cf,max:BLD[t].cf};}
  }
  if(typeof markDeep==='function')markDeep(M,all);
  /* rampa: toda montaña (nivel 2) queda rodeada de colinas (nivel 1) para poder subir andando */
  for(const [q,r] of all)if(M.t[hk(q,r)]==='mt')for(const d of DIRS){const k=hk(q+d[0],r+d[1]);if(inMap(M,q+d[0],r+d[1])&&['c','lw','hw','ro','dp','sw','ic','rd','ru'].includes(M.t[k])){M.t[k]='hl';if(M.bd)delete M.bd[k];}}
  return M;
}
/* el enemigo adapta su fuerza al terreno: aerodeslizadores en desierto y pantano, infantería en las montañas */
const BIOFORCE={des:{mech:.6,inf:.25,mv:['hv','hv','hv','tr','wh']},pan:{mech:.65,inf:.4,mv:['hv']},arc:{mech:.6,inf:.35,mv:['tr','wh']},alt:{mech:.55,inf:.7,mv:['tr']}};
function bioForce(target,bio,cln,cl,ef){
  const cf=BIOFORCE[bio];
  if(cln)return clanForce(target,cl,ef);
  if(!cf)return mechForce(target,false,cl,ef).map(k=>({k,kind:'mech'}));
  const out=mechForce(target*cf.mech,false,cl,ef).map(k=>({k,kind:'mech'}));let rest=target*(1-cf.mech),g=0;
  const vk=Object.keys(VEHS).filter(k=>cf.mv.includes(VEHS[k].mv)&&!VEHS[k].fix),ik=Object.keys(INFS).filter(k=>!INFS[k].clan);
  while(rest>25&&g++<40&&out.length<12){const inf=Math.random()<cf.inf,k=pick(inf?ik:vk),r=kRating(inf?INFS[k]:VEHS[k],inf?'inf':'veh');if(r>rest*1.4&&out.length>=3)continue;out.push({k,kind:inf?'inf':'veh'});rest-=r;}
  return out;
}

/* tamaño de formación por facción: lanza (4), estrella Clan (5), Nivel II de ComStar y la Palabra de Blake (6) */
const FORM={CS:{n:'Nivel II',size:6},WOB:{n:'Nivel II',size:6},PIR:{n:'Banda',size:4},_clan:{n:'Estrella',size:5},_def:{n:'Lanza',size:4}};
const formOf=ef=>FORM[ef]||(ef&&isClan(ef)?FORM._clan:FORM._def);
function mechForce(target,clan,cl,ef){
  const f=formOf(ef),keys=Object.keys(MECHS).filter(k=>!MECHS[k].custom&&mechAvail(k)&&!!MECHS[k].clan===!!clan),pool=clan&&cl&&CLANPREF[cl]?CLANPREF[cl].filter(k=>MECHS[k]):keys;
  const avg=pool.reduce((a,k)=>a+rating(k),0)/pool.length,nf=clamp(Math.round(target/(avg*f.size*.8)),1,2),pts=f.size*nf,share=target/pts,out=[];
  for(let i=0;i<pts;i++){let c=pool.filter(k=>rating(k)<=share*1.3);if(!c.length)c=[pool.slice().sort((a,b)=>rating(a)-rating(b))[0]];out.push(pick(c));}
  return out;
}
function clanForce(target,cl,ef){
  /* los Clanes ajustan la fuerza a la del rival (zellbrigen): hasta una Estrella completa de mechs y Elementales */
  const f=formOf(ef),out=[],pool=cl&&CLANPREF[cl]?CLANPREF[cl].filter(k=>MECHS[k]):Object.keys(MECHS).filter(k=>MECHS[k].clan&&mechAvail(k)),er=kRating(INFS.ELEM,'inf');
  const avg=pool.reduce((a,k)=>a+rating(k),0)/pool.length,m=clamp(Math.round(target*.7/avg),1,f.size-1),e=clamp(Math.round((target-m*avg*.9)/er)+1,1,f.size-m);
  const share=Math.max(target/(m+e*.35),1);
  for(let i=0;i<m;i++){let c=pool.filter(k=>rating(k)<=share*1.3);if(!c.length)c=[pool.slice().sort((a,b)=>rating(a)-rating(b))[0]];out.push({k:pick(c),kind:'mech'});}
  for(let i=0;i<e;i++)out.push({k:'ELEM',kind:'inf'});
  return out;
}
