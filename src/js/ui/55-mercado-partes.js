/* ================= almacén: venta selectiva y mercado de repuestos ================= */
/* un id de pieza es 'arm' | 'isp' | 'loc' | 'ieq' | 'wep:CLAVE' | 'cmp:CLAVE' */
const PMBASE_FIX={arm:120,isp:500,loc:50000,ieq:3000};
const pmBase=id=>{const [t,k]=id.split(':');return PMBASE_FIX[t]!=null?PMBASE_FIX[t]:t==='wep'?WPN[k].c/WPN[k].sl:t==='cmp'?(CRITC[k]||0):0;};
const pmName=id=>{const [t,k]=id.split(':');return t==='arm'?TX('Blindaje (pts)','Armor (pts)','Panzerung (Pkt.)'):t==='isp'?TX('Estructura interna (pts)','Internal structure (pts)','Interne Struktur (Pkt.)'):t==='loc'?TX('Sección de chasis','Chassis section','Chassis-Sektion'):t==='ieq'?TX('Equipo de infantería','Infantry gear','Infanterieausrüstung'):t==='wep'?WPN[k].n:CMPN[k];};
const pmHave=id=>{const w=wh(),[t,k]=id.split(':');return t==='wep'?(w.wep[k]||0):t==='cmp'?(w.cmp[k]||0):(w[t]||0);};
function pmSet(id,n){const w=wh(),[t,k]=id.split(':');n=Math.max(0,Math.round(n));if(t==='wep'){if(n)w.wep[k]=n;else delete w.wep[k];}else if(t==='cmp'){if(n)w.cmp[k]=n;else delete w.cmp[k];}else w[t]=n;}
function pmList(){const w=wh(),o=[];for(const t of ['arm','isp','loc','ieq'])if(w[t])o.push(t);for(const k of Object.keys(w.wep))if(w.wep[k])o.push('wep:'+k);for(const k of Object.keys(w.cmp))if(w.cmp[k])o.push('cmp:'+k);return o;}
const PMSELL=40;
const pmAcceptFrac=p=>p<=PMSELL?1:clamp(1-(p-PMSELL)/50,0,1);
/* venta: hasta el 40 % del valor se vende todo; más caro, solo una parte y un intento por día y pieza */
function pmSell(id,q,p){
  const have=pmHave(id);q=clamp(Math.floor(+q||0),0,have);p=clamp(Math.round(+p||0),20,150);
  if(!q)return toast(TX('Indica una cantidad.','Enter a quantity.','Menge angeben.'));
  S.pmlock=S.pmlock||{};
  if(p>PMSELL&&S.pmlock[id]===S.day)return toast(TX('Los compradores de esta pieza ya pasaron hoy. Vuelve mañana o baja el precio.','Buyers for this item already came by today. Come back tomorrow or lower the price.','Die Käufer für dieses Teil waren heute schon da. Komm morgen wieder oder senke den Preis.'));
  const exp=q*pmAcceptFrac(p);let n=Math.floor(exp);if(Math.random()<exp-n)n++;if(p>PMSELL)S.pmlock[id]=S.day;
  if(!n){toast(TX('Nadie paga ese precio hoy.','Nobody pays that price today.','Zu diesem Preis kauft heute niemand.'));return;}
  const unit=Math.round(pmBase(id)*p/100),tot=n*unit;pmSet(id,have-n);S.cb+=tot;
  jlog(TX(`Vendes ${n} × ${pmName(id)} a ${fmt(unit)} C (${p} % del valor): ${fmt(tot)} C.`,`You sell ${n} × ${pmName(id)} at ${fmt(unit)} C (${p} % of value): ${fmt(tot)} C.`,`Du verkaufst ${n} × ${pmName(id)} für ${fmt(unit)} C (${p} % des Werts): ${fmt(tot)} C.`));
  save();topBar();whModal();
}
const pmSellTable=()=>{const L=pmList();
  return `<table>${L.map((id,i)=>{const n=pmHave(id),b=pmBase(id);
    return `<tr><td>${esc(pmName(id))}<div class="sub">${fmt(b)} C/${TX('ud.','ea.','Stk.')}</div></td><td>${fmt(n)}</td><td><input type="number" id="wsq${i}" value="${n}" min="1" max="${n}" style="width:62px"></td><td><input type="number" id="wsp${i}" value="${PMSELL}" min="20" max="150" step="5" style="width:52px"> %</td><td><button class="btn sm" data-act="whsel" data-i="${i}" data-id="${id}">${TX('Vender','Sell','Verkaufen')}</button></td></tr>`;}).join('')}</table>
  <div class="sub">${TX('Elige cuántas y a qué % de su valor. Hasta el 40 % se vende todo al instante; más caro, solo parte, y un intento por día y pieza.','Choose how many and at what % of value. Up to 40 % sells everything at once; higher sells only part, one try per day and item.','Wähle Menge und % des Werts. Bis 40 % wird alles sofort verkauft; teurer nur ein Teil, ein Versuch pro Tag und Teil.')}</div>`;};
/* mercado de repuestos: existencias por sistema, renovadas cada mes */
let _clanW=null;
function pmClanW(){if(_clanW)return _clanW;const cl=new Set(),is=new Set();for(const m of Object.values(MECHS))for(const [k] of m.wp)(m.clan?cl:is).add(k);_clanW=new Set([...cl].filter(k=>!is.has(k)));return _clanW;}
function pmGen(ym){
  const it=[],add=(id,n,lo,hi,mul)=>{if(n>0)it.push({id,n,p:Math.round(pmBase(id)*(lo+Math.random()*(hi-lo))*(mul||1)/10)*10||1});};
  add('arm',120+rnd(300),1.15,1.4);add('isp',40+rnd(120),1.15,1.4);add('loc',rnd(3),1.3,1.6);if(Math.random()<.5)add('ieq',10+rnd(30),1.15,1.4);
  const cw=pmClanW(),pool=Object.keys(WPN).filter(k=>WPN[k].c>0&&WPN[k].sl&&!cw.has(k)&&WPN[k].dmg!=null).sort(()=>Math.random()-.5).slice(0,7);
  pool.forEach(k=>add('wep:'+k,WPN[k].sl>=4?1+rnd(2):1+rnd(4),1.2,1.5));
  if(ym>=305101)[...cw].filter(k=>WPN[k].c>0&&WPN[k].sl).sort(()=>Math.random()-.5).slice(0,2).forEach(k=>{if(Math.random()<.35)add('wep:'+k,1,1.2,1.5,2.5);});
  Object.keys(CMPN).sort(()=>Math.random()-.5).slice(0,2).forEach(k=>add('cmp:'+k,1,1.3,1.6));
  return {ym,items:it};
}
function pmStock(){const ym=dkey();S.pmk=S.pmk||{};if(!S.pmk[S.loc]||S.pmk[S.loc].ym!==ym)S.pmk[S.loc]=pmGen(ym);return S.pmk[S.loc];}
function pmBuy(i,q){
  const st=pmStock(),e=st.items[i];if(!e)return;q=clamp(Math.floor(+q||1),1,e.n);
  if(e.p*q>S.cb){q=Math.floor(S.cb/e.p);if(q<1)return toast(TX('Fondos insuficientes.','Insufficient funds.','Nicht genug Geld.'));}
  const have=pmHave(e.id);let n=q;
  while(n>0){pmSet(e.id,have+n);if(whUsed()<=whCap()+1e-9)break;n--;}
  if(n<=0){pmSet(e.id,have);return toast(TX('No cabe en el almacén. Vende piezas o amplía con más naves de descenso.','It does not fit in the warehouse. Sell parts or add more DropShips.','Passt nicht ins Lager. Verkaufe Teile oder hole mehr Landungsschiffe.'));}
  const cost=n*e.p;S.cb-=cost;e.n-=n;if(e.n<=0)st.items.splice(i,1);
  jlog(TX(`Compras ${n} × ${pmName(e.id)} por ${fmt(cost)} C.`,`You buy ${n} × ${pmName(e.id)} for ${fmt(cost)} C.`,`Du kaufst ${n} × ${pmName(e.id)} für ${fmt(cost)} C.`)+(n<q?TX(' (solo cabían '+n+')',' (only '+n+' fit)',' (nur '+n+' passten)'):''));
  save();topBar();hubView();
}
function pmSection(){
  const st=pmStock(),rows=st.items.map((e,i)=>`<tr><td>${esc(pmName(e.id))}</td><td>${fmt(e.n)}</td><td>${fmt(e.p)} C <span class="sub">(${Math.round(e.p/pmBase(e.id)*100)} %)</span></td><td><input type="number" id="pmq${i}" value="1" min="1" max="${e.n}" style="width:56px"></td><td><button class="btn sm" data-act="pmbuy" data-i="${i}">${TX('Comprar','Buy','Kaufen')}</button></td></tr>`).join('');
  return `<h3 style="margin-top:14px">${TX('Mercado de repuestos','Spare parts market','Ersatzteilmarkt')}</h3><div class="sub">${TX('Existencias de '+esc(SYS[S.loc].n)+', renovadas cada mes. Espacio en el almacén: '+whUsedN()+'/'+whCap()+'. Las piezas compradas rebajan reparaciones y fabricación.','Stock at '+esc(SYS[S.loc].n)+', renewed monthly. Warehouse space: '+whUsedN()+'/'+whCap()+'. Parts you buy cut repair and build costs.','Bestand in '+esc(SYS[S.loc].n)+', monatlich erneuert. Lagerplatz: '+whUsedN()+'/'+whCap()+'. Gekaufte Teile senken Reparatur- und Baukosten.')}</div>
  ${rows?`<div class="card"><table>${rows}</table></div>`:`<div class="card sub">${TX('Sin existencias este mes.','Out of stock this month.','Diesen Monat ausverkauft.')}</div>`}
  <div class="btns"><button class="btn sm" data-act="wh">${TX('Abrir almacén y vender piezas','Open warehouse and sell parts','Lager öffnen und Teile verkaufen')}</button></div>`;
}
Object.assign(ACT,{
  whsel(d){const i=+d.i,id=pmList()[i];if(id!==d.id)return whModal();pmSell(id,($('#wsq'+i)||{}).value,($('#wsp'+i)||{}).value);},
  pmbuy(d){pmBuy(+d.i,($('#pmq'+d.i)||{}).value);}
});
HOOK.on('view:market',h=>h+pmSection());
