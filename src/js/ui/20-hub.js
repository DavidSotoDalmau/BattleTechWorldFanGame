/* ================= interfaz: hub ================= */
const NAVI={co:'M12 3l7 3v5c0 5-3 8-7 10c-4-2-7-5-7-10V6z',mp:'M12 3a9 9 0 100 18a9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',ct:'M7 3h8l4 4v14H7zM15 3v4h4M10 12h6M10 16h6',pe:'M12 4a4 4 0 100 8a4 4 0 000-8zM4 20c0-4 4-6 8-6s8 2 8 6',ma:'M3 7l9-4l9 4v10l-9 4l-9-4zM3 7l9 4l9-4M12 11v10',mas:'M5 12h.01M12 12h.01M19 12h.01'};
const HEADERS={co:'Compañía',mp:'Mapa',ct:'Contratos',pe:'Personal',ma:'Mercado',mas:'Más'};
function modal(h,lock,ctr){const r=$('#mroot');r.innerHTML=`<div class="modal${ctr?' mc':''}" ${lock?'data-lock="1"':'data-act="bg"'}><div>${h}</div></div>`;}
function closeModal(){$('#mroot').innerHTML='';}
function bar(f){return `<div class="bar"><i class="${f>.66?'':f>.33?'warn':'bad'}" style="width:${pct(f)}"></i></div>`;}
function dollHTML(st,key){
  const f=freshState(key),pos={H:[1,3],CT:[2,3],LT:[2,2],RT:[2,4],LA:[2,1],RA:[2,5],LL:[3,2],RL:[3,4]},short={H:'CAB',CT:'TC',LT:'TI',RT:'TD',LA:'BI',RA:'BD',LL:'PI',RL:'PD'};
  return `<div class="doll">${LOCS.map(l=>{const a=st.ar[l],r=st.ar[l+'r'],mx=f.ar[l]+(f.ar[l+'r']||0)+f.is[l],cur=a+(r||0)+st.is[l];
    const cls=st.gone[l]?'gone':cur/mx>.66?'ok':cur/mx>.33?'warn':'bad';
    return `<div class="${cls}" style="grid-row:${pos[l][0]};grid-column:${pos[l][1]}"><b>${short[l]}</b>${st.gone[l]?'X':a+(r!==undefined?'+'+r:'')}<i>${st.is[l]} E</i></div>`;}).join('')}</div>`;
}
const MIMG={};
/* miniatura cenital del mech (la misma silueta del mapa táctico) sobre fondo de hangar */
function mechImg(key,sz){
  const k=key+'|'+sz;if(MIMG[k]!==undefined)return MIMG[k];
  try{const d=MECHS[key];if(!d)return '';const r=2,cv=document.createElement('canvas');cv.width=cv.height=sz*r;const c=cv.getContext('2d');if(!c||!cv.toDataURL)return '';
    const g=c.createLinearGradient(0,0,sz*r,sz*r);g.addColorStop(0,'#27405a');g.addColorStop(1,'#101c27');c.fillStyle=g;c.fillRect(0,0,sz*r,sz*r);
    c.strokeStyle='rgba(255,255,255,.09)';c.lineWidth=1.2;for(let i=0;i<3;i++)for(let j=0;j<3;j++){const x=(i*.55+(j%2?.27:0)-.1)*sz*r,y=(j*.5-.05)*sz*r,s=sz*r*.17;c.beginPath();for(let a=0;a<6;a++){const t=Math.PI/3*a;c[a?'lineTo':'moveTo'](x+s*Math.cos(t),y+s*Math.sin(t));}c.closePath();c.stroke();}
    c.save();c.scale(r,r);c.translate(sz/2,sz/2);const s=sz/(SZ*1.55);c.scale(s,s);c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=6;c.shadowOffsetY=3;
    mechSprite(c,{d,f:0,tw:0,is:null,pilot:{w:0},moved:'stand',side:'p',heat:0},'#5d9be0');c.restore();
    return MIMG[k]=`<img class="mpt" width="${sz}" height="${sz}" alt="" src="${cv.toDataURL()}">`;}
  catch(e){return MIMG[k]='';}
}
function mechDetail(m){
  const d=MECHS[m.key];
  modal(`<div class="who big">${mechImg(m.key,84)}<div><h3>${esc(d.n)} <small>${esc(d.v)} · ${d.t} t</small></h3><div class="sub">Movimiento ${d.w}/${Math.ceil(d.w*1.5)}${d.j?' · salto '+d.j:''} · ${d.hs}${d.dh?' dobles':''} disipadores · valor ${fmt(d.c)} C${d.clan?' · Clan':''}${d.custom?' · diseño propio':''}</div></div></div>${recordSheet({key:m.key,...m.st})}
  <div class="btns last"><button class="btn" data-act="close">Cerrar</button></div>`);
}
function menuView(){
  $('#top').style.display='none';$('#nav').style.display='none';$('#view').className='';
  const sv=loadSave();
  $('#view').innerHTML=`<div class="hero"><svg class="hgfx" viewBox="0 0 300 300" aria-hidden="true"><defs><radialGradient id="hgp" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#2b6f8c"/><stop offset=".6" stop-color="#0d2a3c"/><stop offset="1" stop-color="#030a10"/></radialGradient></defs><circle cx="150" cy="150" r="96" fill="url(#hgp)" stroke="#3cd8ff" stroke-opacity=".5"/><g class="rr" fill="none" stroke="#3cd8ff" stroke-opacity=".45"><ellipse cx="150" cy="150" rx="140" ry="44" transform="rotate(-24 150 150)" stroke-dasharray="3 7"/><circle cx="276" cy="112" r="5" fill="#4dff9a" stroke="none"/></g><g stroke="#4dff9a" stroke-opacity=".7" fill="none"><path d="M20 20h28M20 20v28M280 280h-28M280 280v-28"/><circle cx="150" cy="150" r="124" stroke-dasharray="1 9"/></g></svg><h1>BATTLE<br>TECH</h1><p>Campaña mercenaria con viaje interestelar. Reglas del Compendium: calor, localizaciones, críticos y munición.</p></div>
  ${sv?`<div class="card"><h3>${esc(sv.name)}</h3><div class="sub">Día ${1+sv.day%30}/${1+Math.floor(sv.day/30)%12}/${(+sv.era||3025)+Math.floor(sv.day/360)} · ${fmt(sv.cb)} C · ${sv.mechs.length} mechs</div><div class="btns"><button class="btn pri" data-act="cont">Continuar</button><button class="btn dan" data-act="wipe">Borrar</button></div></div>`:''}
  <div class="card"><h3>Language · Idioma · Sprache</h3>${LANGH()}</div>
  <div class="card"><h3>Nueva campaña</h3><label class="l">Nombre de la compañía <input type="text" id="cname" value="Los Lobos Grises" maxlength="28"></label>
  <label class="l">Época <select id="era"><option value="3025">3025 · Guerras de Sucesión</option><option value="3050">3050 · Invasión Clan</option></select></label>
  <div class="field" style="margin-top:10px"><button class="btn pri" data-act="build" style="text-align:left"><b>Elegir mi propia lanza</b><br><span>18.000.000 C para comprar tus mechs</span></button>${Object.entries(PACKS).map(([k,p])=>`<button class="btn" data-act="new" data-k="${k}" style="text-align:left"><b>${p.n}</b><br><span class="sub">${p.d}</span></button>`).join('')}<button class="btn" data-act="career" style="text-align:left"><b>Carrera: recién graduado</b><br><span class="sub">Empieza sin mech propio, busca trabajo y ahorra para independizarte</span></button></div></div>
  <p class="sub">Proyecto de aficionado, no oficial. BattleTech es marca de sus propietarios.</p>`;
}
function topBar(){
  $('#top').style.display='';$('#top').innerHTML=`<div class="brand"><svg class="emb" viewBox="0 0 28 28" aria-hidden="true"><path d="M14 2l10.4 6v12L14 26 3.6 20V8z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M14 8l5.2 3v6L14 20l-5.2-3v-6z" fill="currentColor" opacity=".9"/><path d="M14 2v6M24.4 8l-5.2 3M3.6 8l5.2 3" stroke="currentColor" stroke-width="1.4"/></svg>BATTLETECH</div><div class="meta"><span><small>${TX('Fecha · sistema','Date · system','Datum · System')}</small><b>${dateStr()}</b> ${SYS[S.loc]?esc(SYS[S.loc].n):''}</span><span class="cr"><small>${TX('Créditos','Credits','Credits')}</small><b>${fmt(S.cb)} C</b></span><span><small>${TX('Reputación','Reputation','Ruf')}</small><b>${S.rep}</b></span></div><button class="btn sm" data-act="langcycle" aria-label="Idioma">${LANG.toUpperCase()}</button><button class="btn sm" data-act="theme" aria-label="Tema">◐</button>`;
}
function hubView(){
  ensurePc();HOOK.emit('hub:before');
  setTimeout(()=>{if(S&&S.news&&S.news.length&&!B&&!SB&&!$('#mroot').firstChild)showNews();},30);
  topBar();$('#view').className='';$('#nav').style.display='';
  const act=(TAB==='ta'||TAB==='di'||TAB==='cr')?'mas':TAB==='mrb'?'ct':TAB;
  $('#nav').innerHTML=Object.entries(HEADERS).map(([k,n])=>`<button data-act="tab" data-k="${k}" class="${act===k?'on':''}"><svg class="ni" viewBox="0 0 24 24" aria-hidden="true"><path d="${NAVI[k]||''}"/></svg><span>${n}</span></button>`).join('');
  const v=$('#view');
  if(TAB==='co')v.innerHTML=HOOK.filter('view:company',viewCompany());
  else if(TAB==='mp'){v.innerHTML=viewMap();mapSize();mapDraw();bindMap();}
  else if(TAB==='ct')v.innerHTML=HOOK.filter('view:contracts',viewContracts());
  else if(TAB==='mrb')v.innerHTML=viewMrb();
  else if(TAB==='cr')v.innerHTML=viewChron();
  else if(TAB==='pe')v.innerHTML=viewPeople();
  else if(TAB==='un')v.innerHTML=HOOK.filter('view:unit',viewUnit());
  else if(TAB==='ma')v.innerHTML=HOOK.filter('view:market',viewMarket());
  else if(TAB==='ta')v.innerHTML=viewWorkshop();
  else if(TAB==='di')v.innerHTML=`<h2>Diario</h2><div class="card lg">${S.log.map(l=>`<div>${esc(l)}</div>`).join('')||'<div>Sin entradas.</div>'}</div>`;
  else v.innerHTML=`<h2>Más</h2><div class="card">${LANGH()}</div><div class="tiles"><button class="bk" data-act="tab" data-k="ta"><svg class="bi" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.7 6.3a4 4 0 00-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 005.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/></svg><b>Taller de diseño</b><span>Crea tus propios mechs.</span></button><button class="bk" data-act="tab" data-k="di"><svg class="bi" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h12a2 2 0 012 2v14H7a2 2 0 01-2-2zM5 18a2 2 0 012-2h12"/></svg><b>Diario</b><span>Historial de la compañía.</span></button><button class="bk" data-act="tab" data-k="cr"><svg class="bi" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a8 8 0 100 16a8 8 0 000-16zM12 8v4l3 2"/></svg><b>Crónica</b><span>Historia de la época y noticias.</span></button><button class="bk" data-act="tab" data-k="mrb"><svg class="bi" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM9 12l2 2 4-4"/></svg><b>La Junta (MRB)</b><span>Calificación, fianzas y revisión.</span></button><button class="bk" data-act="credits"><svg class="bi" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a8 8 0 100 16a8 8 0 000-16zM12 11v5M12 8h.01"/></svg><b>Créditos y licencias</b><span>Origen de los datos del mapa.</span></button><button class="bk" data-act="menu"><svg class="bi" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg><b>Menú principal</b><span>Tu progreso se guarda solo.</span></button></div>`;
  HOOK.emit('hub:after');
}
/* sala de control de la nave de descenso: ventana al planeta y consola de mandos */
function bridgeView(){
  const ds=DROPS[S.ds],ks=['tem','des','arc','vol','pan','alt'],bk=BIOFIX[S.loc]||ks[hashS(String(S.loc))%6],pal=(BIOMES[bk]&&BIOMES[bk].pal)||{c:'#4f8a52',wa:'#2f6f99'},rg=GFX.rng(GFX.hashStr('bridge'+S.loc));
  const base=bk==='tem'?'#4f8a52':pal.c,lit=GFX.shade(base,.35),dark=GFX.shade(base,-.55),sea=pal.wa||'#2f6f99';
  let st='';for(let k=0;k<70;k++){const a=.25+rg()*.7;st+=`<circle cx="${(rg()*320).toFixed(1)}" cy="${(rg()*150).toFixed(1)}" r="${(.3+rg()*.9).toFixed(2)}" fill="#dfe9ff" opacity="${a.toFixed(2)}"/>`;}
  let cl='';for(let k=0;k<7;k++)cl+=`<ellipse cx="${(60+rg()*220).toFixed(0)}" cy="${(40+rg()*100).toFixed(0)}" rx="${(18+rg()*34).toFixed(0)}" ry="${(2+rg()*3.5).toFixed(1)}" fill="#fff" opacity="${(.12+rg()*.2).toFixed(2)}"/>`;
  let lands='';for(let k=0;k<6;k++)lands+=`<ellipse cx="${(80+rg()*190).toFixed(0)}" cy="${(50+rg()*90).toFixed(0)}" rx="${(14+rg()*30).toFixed(0)}" ry="${(8+rg()*14).toFixed(0)}" fill="${rg()<.5?GFX.shade(base,-.18):GFX.shade(base,.12)}" opacity=".85"/>`;
  const stn=hasStation(S.loc)?`<g transform="translate(66 30)" opacity=".95"><rect x="-9" y="-1.2" width="18" height="2.4" fill="#aeb8c4"/><rect x="-2" y="-5" width="4" height="10" fill="#d2d8e0"/><rect x="-12" y="-3" width="3" height="6" fill="#4a79b8"/><rect x="9" y="-3" width="3" height="6" fill="#4a79b8"/></g>`:'';
  const own=OWN(S.loc),fn=own&&FAC[own]?FAC[own].n:'Sin dueño';
  const out=S.cityDay===S.day&&!outLive(),act=S.contracts.find(c=>c.id===S.active);
  const ic=(d)=>`<svg class="bi" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  return `<div class="bridge">
  <div class="bwin"><svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Vista del planeta desde el puente">
    <defs><radialGradient id="pg" cx=".3" cy=".28" r=".95"><stop offset="0" stop-color="${lit}"/><stop offset=".55" stop-color="${base}"/><stop offset="1" stop-color="${dark}"/></radialGradient>
    <radialGradient id="pa" cx=".5" cy=".5" r=".5"><stop offset=".9" stop-color="#8fc7ff" stop-opacity=".0"/><stop offset=".97" stop-color="#8fc7ff" stop-opacity=".5"/><stop offset="1" stop-color="#8fc7ff" stop-opacity="0"/></radialGradient>
    <radialGradient id="pt" cx=".18" cy=".2" r=".95"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#02050a" stop-opacity=".8"/></radialGradient>
    <clipPath id="pc"><circle cx="228" cy="132" r="96"/></clipPath></defs>
    <rect width="320" height="150" fill="#04070d"/>${st}
    <circle cx="228" cy="132" r="104" fill="url(#pa)"/>
    <g clip-path="url(#pc)"><circle cx="228" cy="132" r="96" fill="${sea}"/><g class="blands">${lands}</g><circle cx="228" cy="132" r="96" fill="url(#pg)" opacity=".78"/><g class="bclouds">${cl}</g><circle cx="228" cy="132" r="96" fill="url(#pt)"/></g>
    ${stn}
    <circle cx="40" cy="26" r="6" fill="#9a9488"/><circle cx="38" cy="24" r="6" fill="#02050a" opacity=".35"/>
    <path d="M0 150V128l40-10 60 6 40-4 30 6 30 2 20 8v14z" fill="#0c1218"/><path d="M0 150v-14l50-8 70 4 70-2 70 4 60 6v10z" fill="#141c24"/>
  </svg>
  <div class="bro bl"><small>Sistema</small><b>${esc(SYS[S.loc].n)}</b><span>${esc(fn)}</span></div>
  <div class="bro br"><small>Fecha</small><b>${esc(dateStr())}</b></div>
  <div class="bmull"></div></div>
  <div class="bplate"><div><b>${esc(ds.n)}</b> <span class="sub">DropShip · ${ds.t} t · ${fleetBays()} bahías${fleetKeys().length>1?' ('+fleetKeys().length+' naves)':''}${jumpKeys().length?' · JumpShip: '+esc(Object.entries(jumpKeys().reduce((a,k)=>{const n=JUMPS[k].n;a[n]=(a[n]||0)+1;return a;},{})).map(([n,c])=>c>1?n+' ×'+c:n).join(', ')):''}</span></div></div>
  <div class="bcon">
    <button class="bk" data-act="tab" data-k="mp"><i class="led g"></i>${ic(NAVI.mp)}<b>Navegar</b><span>Trazar ruta de salto</span></button>
    <button class="bk" data-act="tab" data-k="ct"><i class="led ${act?'a':'g'}"></i>${ic(NAVI.ct)}<b>Contratos</b><span>${act?`${S.contracts.length} ofertas · contrato activo`:`${S.contracts.length} ofertas · sin contrato activo`}</span></button>
    <button class="bk ${out?'dim':''}" data-act="city"><i class="led ${out?'r':'g'}"></i>${ic('M4 20V9l5-3 5 3v11M14 20V4l6 3v13M8 12h2M8 15h2M17 11h1M17 14h1')}<b>Salir a la ciudad</b><span>${out?'Ya has salido hoy':outLive()?'Seguir por el distrito':'Mapa del distrito: 3 visitas (1 día)'}</span></button>
    ${typeof obTravelOk==='function'&&obTravelOk()?`<button class="bk" data-act="viajar"><i class="led g"></i>${ic('M3 17l6-6 4 4 8-8M15 7h6v6')}<b>${TX('Viajar por el planeta','Travel across the planet','Über den Planeten reisen')}</b><span>${TX('Desde','From','Von')} ${S.site.name} · ${TX('a pie, mech, coche, barco o VTOL','on foot, mech, car, boat or VTOL','zu Fuß, Mech, Auto, Boot oder VTOL')}</span></button>`:''}
    <div class="bk bwait"><i class="led g"></i>${ic('M12 4a8 8 0 100 16a8 8 0 000-16zM12 8v4l3 2')}<b>Esperar</b><span class="bws"><button class="btn sm" data-act="wait" data-n="1">1 día</button><button class="btn sm" data-act="wait" data-n="7" ${weekLocked()?'disabled title="Con menos de 4 mechs o durante un embargo solo puedes avanzar día a día"':''}>1 semana</button></span></div>
  </div></div>`;
}
/* bahía de mechs propios (pestaña Mi unidad) */
function mechBay(){
  const loc=S.mechs.filter(m=>m.sys===S.loc),tot=loc.reduce((a,m)=>a+repairQuote(m).cost,0),dmg=loc.filter(m=>repairQuote(m).work>0).length,ds=DROPS[S.ds];
  return `<h3 class="bayh">Bahía de mechs <small>${S.mechs.length} mechs (${loc.length} aquí) · ${S.warriors.length} pilotos · ${S.techs} técnicos</small></h3>
  ${dmg?`<div class="card"><b>${dmg} mech(s) con daños o sin munición</b><div class="sub">Reparar todo: ${fmt(tot)} C</div><div class="btns"><button class="btn pri" data-act="repall">Reparar todo</button></div></div>`:''}
  ${(()=>{const mc=maintCover();return `<div class="sub ${mc.pct<1?'warn':'ok'}">${TX('Mantenimiento semanal: '+Math.round(mc.have)+' de '+Math.round(mc.need)+' horas-hombre ('+Math.round(mc.pct*100)+' %). '+(mc.pct<1?'Los mechs sin revisión pueden averiarse en combate: contrata más técnicos.':'Todos tus mechs están al día.'),'Weekly maintenance: '+Math.round(mc.have)+' of '+Math.round(mc.need)+' man-hours ('+Math.round(mc.pct*100)+' %). '+(mc.pct<1?'Unserviced mechs can break down in combat: hire more technicians.':'All your mechs are up to date.'),'Wöchentliche Wartung: '+Math.round(mc.have)+' von '+Math.round(mc.need)+' Mannstunden ('+Math.round(mc.pct*100)+' %). '+(mc.pct<1?'Ungewartete Mechs können im Gefecht ausfallen: stell mehr Techniker ein.':'Alle deine Mechs sind auf dem neuesten Stand.'))}</div>`;})()}
  ${S.mechs.map(m=>{const d=MECHS[m.key],here=m.sys===S.loc,q=repairQuote(m),hp=stHp(m.st,m.key);
    const free=S.warriors.slice();
    return `<div class="card mech"><div class="rowh"><div class="who">${mechImg(m.key,60)}<div><h3>${esc(d.n)} <small>${esc(d.v)}</small></h3>${m.nm>0?'<div class="sub warn">'+TX('Sin revisión técnica: '+m.nm+' semana(s)','Not serviced: '+m.nm+' week(s)','Nicht gewartet: '+m.nm+' Woche(n)')+'</div>':''}${m.wreck?'<div class="sub bad"><b>Inutilizado</b> · no puede desplegarse hasta repararlo</div>':''}<div class="sub">${d.t} t · mov ${d.w}/${Math.ceil(d.w*1.5)}${d.j?'/'+d.j:''}${here?'':' · <b class="warn">en '+esc(SYS[m.sys]?SYS[m.sys].n:'?')+'</b>'}</div></div></div><button class="btn sm" data-act="mech" data-id="${m.id}">Detalle</button></div>${bar(hp)}
    ${here?`<label class="l">Piloto <select data-act="assign" data-id="${m.id}"><option value="">— sin piloto —</option>${free.map(w=>`<option value="${w.id}" ${m.pilot===w.id?'selected':''}>${esc(w.name)}${w.pc?' ★':''} (${w.g}/${w.p}${w.w?' · '+w.w+' her.':''})${(()=>{const o=S.mechs.find(x=>x!==m&&x.pilot===w.id);return o?' · en '+esc(MECHS[o.key].n)+' (se intercambian)':'';})()}</option>`).join('')}</select></label>
    ${q.work?`<div class="sub">Reparación: ${fmt(q.cost)} C · ${q.days} d${q.saved?` <span>· el almacén aporta ${fmt(q.saved)} C</span>`:''}</div><div class="btns"><button class="btn sm" data-act="repair" data-id="${m.id}">Reparar</button></div>`:'<div class="sub ok">Operativo</div>'}`:'<div class="sub">Guardado en el hangar; no viaja contigo.</div>'}${here?`<div class="btns"><button class="btn sm dan" data-act="sell" data-id="${m.id}">Vender · ${fmt(d.c*.5*Math.max(.4,hp))} C</button></div>`:''}</div>`;}).join('')||'<div class="card">No tienes mechs. Compra uno en el mercado.</div>'}`;
}
function viewCompany(){
  return `<h2>Sala de control</h2>${bridge3View()}<h3 class="bayh">${TX('Mi unidad','My unit','Meine Einheit')} <small>${S.mechs.length} mechs · ${S.warriors.length} ${TX('pilotos','pilots','Piloten')} · ${S.techs} ${TX('técnicos','technicians','Techniker')}</small></h3>${unitSummary()}${whCard()}`;
}
function reqOk(c){if(c.noreq)return '';const r=reqOf(c.df),m=S.mrb;if(m.exp<r.exp)return `La Junta exige experiencia ${EXPN[r.exp]} o superior`;if(m.rel<r.rel)return `La Junta exige fiabilidad ${relLetter(r.rel)} o mejor`;return '';}
const reqTxt=c=>{const r=reqOf(c.df);return `${EXPN[r.exp]}+ · fiabilidad ${r.rel?relLetter(r.rel)+'+':'sin mínimo'}`;};
function viewContracts(){
  const a=S.contracts.find(c=>c.id===S.active),m=S.mrb;
  let h=`<h2>Contratos</h2><div class="card rowh"><div style="display:flex;align-items:center;gap:10px">${facEmblem('MRB',44)}<div><b>${mrbName()}</b><div class="sub">Calificación oficial: <b>${EXPN[m.exp]}</b> · fiabilidad <b>${relLetter(m.rel)}</b></div></div></div><button class="btn sm" data-act="tab" data-k="mrb">La Junta</button></div>`;
  if(a){const mt=MTYPES.find(t=>t.id===a.types[a.done]),here=S.loc===a.sys,P=here?null:planTrip(S.loc,a.sys);
    h+=`<div class="card ct" style="--fc:${EMBCOL[empFac(a)]||'#9fb2c0'}">${ctHead(a,esc(SYS[a.sys].n))}
    <div class="sub">Misión ${a.done+1} de ${a.types.length}: <b>${mt.n}</b> · ${DIFF[a.df].n}${a.foe==='clan'?' · Enemigo: Clan':''}</div><p>${mt.d}</p>
    <div class="sub">Pago estimado ${fmt(a.est)} C · salvamento ${a.salv}% · transporte pagado ${a.trans}%${a.bond?' · fianza retenida '+fmt(a.bond)+' C':''}</div>
    ${a.cm?`<div class="sub">Apoyo del contratante ${a.sup} % del mantenimiento · compensación de pérdidas ${a.bl} %</div>`:''}
    <div class="sub ${S.day>a.due?'bad':''}">${a.due>S.day?'Plazo: quedan '+(a.due-S.day)+' días':'Plazo vencido'}</div>
    ${here?'<div class="sub ok">Estás en el sistema del contrato.</div>':P?`<div class="sub warn">Estás en ${esc(SYS[S.loc].n)}: viaje de ~${P.days} días y ${fmt(P.cost)} C.</div>`:'<div class="sub bad">Sin ruta de salto hasta el destino.</div>'}
    <div class="btns">${here?'<button class="btn pri" data-act="deploy">Desplegar</button>':`<button class="btn pri" data-act="mgoto" data-s="${a.sys}">Planificar viaje</button>`}<button class="btn dan" data-act="cancelc">Rescindir</button></div></div>`;}
  else h+=S.contracts.map(c=>{const P=c.sys===S.loc?null:planTrip(S.loc,c.sys),why=reqOk(c),bond=bondFor(c);
    return `<div class="card ct" style="--fc:${EMBCOL[empFac(c)]||'#9fb2c0'}">${ctHead(c,`${esc(SYS[c.sys].n)} · ${c.sys===S.loc?'estás aquí':P?Math.round(P.D)+' ly · ~'+P.days+' d de viaje':'sin ruta'}`)}<div class="ct-pay"><b>~${fmt(c.est)} C</b><small>por misión · ${c.types.length} misión(es)</small></div>
    ${c.ctx?`<div class="sub warn">${esc(c.ctx)}</div>`:''}<div class="sub">${c.types.length} misión(es): ${c.types.map(t=>MTYPES.find(x=>x.id===t).n).join(', ')}</div><div class="sub">${c.sys===S.loc?`En tu sistema · plazo ${dueDays(c)} días desde que aceptas`:`Viaje ~${(planTrip(S.loc,c.sys)||{days:'?'}).days} días · plazo ${dueDays(c)} días desde que aceptas`}</div><div class="sub">salvamento ${c.salv}% · transporte pagado ${c.trans}%</div>
    <div class="sub">Requisitos de la Junta: ${reqTxt(c)} · fianza ${fmt(bond)} C</div>${why?`<div class="sub bad">${why}.</div>`:''}
    <div class="btns"><button class="btn pri" data-act="acceptc" data-id="${c.id}" ${why||(c.sys!==S.loc&&!P)?'disabled':''}>Aceptar</button><button class="btn sm" data-act="mgoto" data-s="${c.sys}">Ver en el mapa</button><button class="btn sm" data-act="cneg" data-id="${c.id}" ${c.neg?'disabled':''}>Negociar</button></div></div>`;}).join('')||'<div class="card">No hay ofertas ahora.</div>';
  if(!a)h+=`<div class="btns"><button class="btn" data-act="newc">Buscar nuevas ofertas (${S.loc===HUB()?'sin espera':'3 días'})</button></div>`;
  return h;
}
function viewMrb(){
  const m=S.mrb,L=relLetter(m.rel),ex=expLevel(),hubk=HUB(),here=S.loc===hubk;
  const pending=m.rel<S.rep||m.exp<ex,held=S.contracts.filter(c=>c.id===S.active&&c.bond).reduce((a,c)=>a+c.bond,0);
  return `<h2 style="display:flex;align-items:center;gap:10px">${facEmblem('MRB',40)}La Junta</h2><p class="sub">${mrbName()} · sede en ${esc(SYS[hubk].n)}.</p>
  ${(()=>{const d=dgRating(),p=d.parts;return `<div class="card"><h3>Dragoons Rating</h3><div class="rowh"><div><div style="font:800 44px 'Big Shoulders Display','Arial Narrow',sans-serif;line-height:1;color:var(--brass)">${d.l}</div><div class="sub">${d.pts} puntos · multiplicador de pago ×${d.mul}</div></div><div class="sub" style="text-align:right">salarios de combate ${fmt(salariesMonthly())} C/mes</div></div>
  <div class="sub">Calidad ${p.q} · mando ${p.cmd} · historial ${p.rec} · transporte ${p.tr} · tecnología ${p.tec} · apoyo técnico ${p.sup}. Cada contrato paga salarios × ${d.mul} × (empleador + misión) por los meses que dura. Más técnicos, naves propias y victorias suben el rating.</div></div>`;})()}
  <div class="card"><h3>Calificación oficial</h3><div class="rowh"><div><div style="font:800 44px 'Big Shoulders Display','Arial Narrow',sans-serif;line-height:1;color:var(--brass)">${L}</div><div class="sub">fiabilidad ${m.rel}/100</div></div><div style="text-align:right"><div style="font:800 28px 'Big Shoulders Display','Arial Narrow',sans-serif;line-height:1.1">${EXPN[m.exp]}</div><div class="sub">experiencia</div></div></div>${bar(m.rel/100)}
  <div class="sub">Contratos cumplidos: <b>${m.ok}</b> · incumplidos: <b>${m.bad}</b> · última revisión: ${m.rev?'hace '+(S.day-m.rev)+' días':'al fundarse la compañía'}.</div>
  ${held?`<div class="sub">Fianza retenida ahora: <b>${fmt(held)} C</b>.</div>`:''}
  ${pending?`<div class="sub ok" style="margin-top:6px">Tu rendimiento real es mejor que tu calificación oficial (fiabilidad ${relLetter(S.rep)}, experiencia ${EXPN[ex]}). Una revisión la actualizaría.</div>`:'<div class="sub" style="margin-top:6px">Tu calificación oficial refleja tu rendimiento actual.</div>'}
  <div class="btns">${here?`<button class="btn pri" data-act="mrbrev" ${pending?'':'disabled'}>Solicitar revisión (20.000 C)</button>`:`<button class="btn" data-act="mgoto" data-s="${hubk}">Ir a la sede: ${esc(SYS[hubk].n)}</button>`}</div>
  <div class="sub" style="margin-top:6px">Las mejoras solo se registran con una revisión en la sede. Los incumplimientos se anotan al instante y bajan tu calificación.</div></div>
  <div class="card"><h3>Requisitos por dificultad</h3><table>${DIFF.map((d,i)=>`<tr><td>${d.n}</td><td>${EXPN[REQ[i].exp]}+</td><td>${REQ[i].rel?relLetter(REQ[i].rel)+' o mejor':'sin mínimo'}</td></tr>`).join('')}</table></div>
  <div class="card"><h3>Fianzas</h3><p class="sub">Al aceptar un contrato, la Junta retiene en depósito un porcentaje de su pago total. Se devuelve al completarlo. Si lo rescindes, llegas tarde o fracasas, se pierde (rescindir antes de empezar devuelve la mitad).</p><table>${Object.entries(BONDP).map(([l,p])=>`<tr><td>Fiabilidad ${l}</td><td>${p} %</td></tr>`).join('')}</table></div>
  <div class="card"><h3>Historia</h3><p class="sub">ComStar creó la Junta de Revisión de Mercenarios hacia 2789 y Galatea se convirtió en la «Estrella de los Mercenarios». Cuando Wolf’s Dragoons recibió Outreach en 3030, el comercio se desplazó allí. En 3052 la Junta se disolvió y nació la Comisión de Revisión y Fianza (MRBC), cuyos Acuerdos se firmaron en 3054; su sistema de calificación se conoce como «calificación Dragoon». Los umbrales de este juego son una simplificación.</p>${dkey()<305207?'<p class="sub warn">En tu calendario, la Junta se disolverá en 3052 y nacerá la MRBC.</p>':''}</div>`;
}
function skChips(w,n=4){return Object.keys(SKL).map(k=>[k,skillLevel(w,k)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,l])=>`<span class="chip">${SKL[k][0].split(' (')[0]} ${l}</span>`).join('');}
function viewPeople(){
  const rolesCard=`<div class="card"><h3>Funciones en la compañía</h3><div class="sub">Cada función usa la habilidad de quien la ocupa.</div>${ROLES.map(([r,n,k])=>`<label class="l">${n} <select data-act="role" data-r="${r}" data-chg="1" ${r==='cmd'?'disabled':''}><option value="">—</option>${S.warriors.map(w=>`<option value="${w.id}" ${S.roles&&S.roles[r]===w.id?'selected':''}>${esc(w.name)} (${SKL[k][0].split(' (')[0]} ${skillLevel(w,k)})</option>`).join('')}</select></label>`).join('')}<div class="sub" style="margin-top:6px">Comandante: iniciativa. Negociador: contratos. Médico: cura más rápido. Navegante: menos riesgo en los viajes y mejor tiro en el espacio. Jefe técnico: reparaciones más baratas.</div></div>`;
  return `<h2>Personal</h2>${rolesCard}<div class="card"><div class="rowh"><div><b>Técnicos: ${S.techs}</b><div class="sub">Cada uno repara unos 80 puntos de trabajo al día. Sueldo 1.000 C/mes.</div></div><button class="btn sm" data-act="hirete">Contratar 30.000</button></div></div>
  <h3>Personajes</h3>${S.warriors.map(w=>`<div class="card"><div class="rowh"><div class="who">${avW(w,52)}<div><b>${esc(w.name)}</b> ${w.pc?'<span class="chip" style="background:var(--acc,#c8a24a);color:#111">Protagonista · no envejece</span>'+(w.call?' <span class="sub">«'+esc(w.call)+'»</span>':'')+' ':''}${(S.mechs.find(m=>m.pilot===w.id)?'<span class="chip">'+esc(mechName(S.mechs.find(m=>m.pilot===w.id)))+'</span>':'')}<div class="sub">Artillería ${w.g} · Pilotaje ${w.p} · ${w.w} herida(s) · ${w.xp} XP · Suerte ${w.edge==null?edgeMax(w):w.edge}/${edgeMax(w)}</div></div></div><button class="btn sm" data-act="sheet" data-id="${w.id}">Ficha</button></div><div style="margin-top:6px">${skChips(w)}${(w.tr||[]).map(t=>`<span class="chip">${TRAITS[t].n}</span>`).join('')}</div></div>`).join('')}
  <h3>Reclutas disponibles</h3>${S.recruits.map(w=>{const c=recruitCost(w);return `<div class="card"><div class="rowh"><div class="who">${avW(w,52)}<div><b>${esc(w.name)}</b>${w.disc?' <span class="chip">oferta</span>':''}<div class="sub">Artillería ${w.g} · Pilotaje ${w.p}</div></div></div><div style="display:flex;gap:6px"><button class="btn sm" data-act="sheet" data-id="${w.id}" data-r="1">Ficha</button><button class="btn sm pri" data-act="hire" data-id="${w.id}">${fmt(c)} C</button></div></div><div style="margin-top:6px">${skChips(w)}${(w.tr||[]).map(t=>`<span class="chip">${TRAITS[t].n}</span>`).join('')}</div></div>`;}).join('')||'<div class="sub">Ninguno por ahora.</div>'}`;
}
function viewMarket(){
  return `<h2>Mercado</h2><p class="sub">Los mechs comprados aparecen en ${esc(SYS[S.loc].n)} y los gestionas en <b>Mi unidad</b>. Se renueva cada 30 días. Los usados vienen dañados y más baratos.</p>${S.market.map((e,i)=>{const d=MECHS[e.m.key],hp=stHp(e.m.st,e.m.key);
    return `<div class="card"><div class="rowh"><div><h3>${d.n} <small>${d.v}</small></h3><div class="sub">${d.t} t · mov ${d.w}/${Math.ceil(d.w*1.5)}${d.j?'/'+d.j:''} · ${hp<.98?'usado':'nuevo'}${d.clan?' · Clan':''}</div></div><button class="btn sm" data-act="mkd" data-i="${i}">Ver</button></div>
    <div class="btns"><button class="btn pri sm" data-act="buy" data-i="${i}">Comprar ${fmt(e.price)} C</button></div></div>`;}).join('')}`;
}
let BUILD=null;
function wsum(k){const c={};MECHS[k].wp.forEach(([w])=>c[w]=(c[w]||0)+1);return Object.entries(c).map(([w,n])=>(n>1?n+'× ':'')+WPN[w].n).join(', ');}
function buildView(){
  const b=BUILD,spent=b.picks.reduce((a,k)=>a+MECHS[k].c,0),left=b.cb-spent;
  const keys=Object.keys(MECHS).filter(k=>!MECHS[k].custom&&bcOk(k)&&(BUILD.era==='3050'||!MECHS[k].clan)).sort((x,y)=>(!!MECHS[x].clan-!!MECHS[y].clan)||MECHS[x].t-MECHS[y].t||MECHS[x].c-MECHS[y].c);
  const v=$('#view'),st=v.scrollTop;$('#top').style.display='none';$('#nav').style.display='none';v.className='';
  v.innerHTML=`<div class="stickyt"><div class="rowh"><div><h3>Tu lanza</h3><div class="sub">${b.picks.length}/6 mechs · quedan <b class="${left<300000?'warn':'ok'}">${fmt(left)}</b> C</div></div><button class="btn pri" data-act="bgo" ${b.picks.length?'':'disabled'}>Empezar</button></div>
  ${b.picks.length?`<div class="pk" style="margin-top:8px">${b.picks.map((k,i)=>`<button class="btn sm" data-act="bdrop" data-i="${i}">${MECHS[k].n} ${MECHS[k].v} ✕</button>`).join('')}</div>`:'<div class="sub" style="margin-top:6px">Elige de 1 a 6 mechs. El dinero que sobre será tu fondo inicial para reparaciones y nómina.</div>'}
  ${b.picks.length&&left<300000?'<div class="sub warn">Te quedará poco para reparar tras la primera misión.</div>':''}</div>
  ${keys.map(k=>{const d=MECHS[k],ok=d.c<=left&&b.picks.length<6;return (k===keys.find(x=>MECHS[x].clan)?'<h3 style="margin:16px 0 4px">Tecnología Clan</h3><p class="sub">Más potentes y caros: armas ER y de pulsos, Streak, Ultra, Gauss y disipadores dobles. Las configuraciones Prime, A y B son versiones simplificadas.</p>':'')+`<div class="card"><div class="rowh"><div><h3>${d.n} <small>${d.v}</small></h3><div class="sub">${d.t} t · mov ${d.w}/${Math.ceil(d.w*1.5)}${d.j?'/'+d.j:''} · armadura ${d.af} · ${d.hs}${d.dh?' dobles':''} disipadores</div><div class="sub">${wsum(k)}</div></div><div style="text-align:right"><b>${fmt(d.c)} C</b><div class="sub">valor ${rating(k)}</div></div></div><div class="btns"><button class="btn sm" data-act="bpick" data-k="${k}" ${ok?'':'disabled'}>Añadir a la lanza</button></div></div>`;}).join('')}
  <div class="btns"><button class="btn" data-act="bback">Volver</button></div>`;
  v.scrollTop=st;
}
function show(){if(!S)return menuView();try{migrate();}catch(e){console.error('migrate',e);if(restoreSaveBackup()){S=loadSave();try{migrate();}catch(e2){S=null;return menuView();}}else{S=null;return menuView();}}regCustoms();if(B||SB||(typeof AT!=='undefined'&&AT)||(typeof RC!=='undefined'&&RC))return;hubView();}

