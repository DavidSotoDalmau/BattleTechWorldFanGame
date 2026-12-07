/* ================= pestaña Mi unidad: todo lo que posees, separado del mercado ================= */
delete HEADERS.ma;delete HEADERS.mas;HEADERS.un='Mi unidad';HEADERS.ma='Mercado';HEADERS.mas='Más';
NAVI.un='M4 18h16M6 18V9l6-4l6 4v9M10 18v-5h4v5';
function unitCounts(){S.sup=S.sup||[];S.aero=S.aero||[];const here=S.mechs.filter(m=>m.sys===S.loc).length;
  return {mechs:S.mechs.length,here,veh:S.sup.filter(s=>s.kind!=='inf').length,inf:S.sup.filter(s=>s.kind==='inf').length,aero:S.aero.length,ships:1+(S.fleet||[]).length+jumpKeys().length,hulks:wh().hulks.length};}
function unitSummary(){
  const c=unitCounts(),dmg=S.mechs.filter(m=>m.sys===S.loc&&repairQuote(m).work>0).length;
  return `<div class="card rowh"><div><div class="sub">${c.mechs} mechs · ${c.veh} ${TX('vehículos','vehicles','Fahrzeuge')} · ${c.inf} ${TX('infantería','infantry','Infanterie')} · ${c.aero} ${TX('cazas','fighters','Jäger')} · ${c.ships} ${TX('naves','ships','Schiffe')}${dmg?` · <b class="warn">${dmg} ${TX('por reparar','to repair','zu reparieren')}</b>`:''}</div></div><button class="btn sm pri" data-act="tab" data-k="un">${TX('Gestionar','Manage','Verwalten')}</button></div>`;
}
function viewUnit(){
  const c=unitCounts();
  return `<h2>${TX('Mi unidad','My unit','Meine Einheit')}</h2><p class="sub">${TX('Todo lo que posees. Las compras se hacen en <b>Mercado</b>; aquí asignas pilotos, reparas y vendes.','Everything you own. Purchases are made in <b>Market</b>; here you assign pilots, repair and sell.','Alles, was dir gehört. Gekauft wird auf dem <b>Markt</b>; hier teilst du Piloten zu, reparierst und verkaufst.')}</p>
  <div class="btns"><button class="btn sm" data-act="unjump" data-k="mech">Mechs <span class="sub">${c.mechs}</span></button><button class="btn sm" data-act="unjump" data-k="sup">${TX('Vehículos e infantería','Vehicles and infantry','Fahrzeuge und Infanterie')} <span class="sub">${c.veh+c.inf}</span></button><button class="btn sm" data-act="unjump" data-k="aero">${TX('Aeroespacial','Aerospace','Luft- und Raumfahrt')} <span class="sub">${c.aero}</span></button><button class="btn sm" data-act="unjump" data-k="ship">${TX('Naves','Ships','Schiffe')}</button></div>
  <div id="un-mech">${mechBay()}</div>
  <div id="un-sup"><h3 class="bayh">${TX('Vehículos e infantería','Vehicles and infantry','Fahrzeuge und Infanterie')} <small>${c.veh+c.inf}</small></h3>${supOwn()}</div>
  <div id="un-aero"><h3 class="bayh">${TX('Hangar aeroespacial','Aerospace hangar','Luft- und Raumfahrthangar')} <small>${c.aero}</small></h3>${aeroOwn()}</div>
  <div id="un-ship"><h3 class="bayh">${TX('Naves','Ships','Schiffe')}</h3>${shipCard()}${whCard()}</div>`;
}
ACT.unjump=function(d){const e=$('#un-'+d.k);if(e)e.scrollIntoView({behavior:'smooth',block:'start'});};
