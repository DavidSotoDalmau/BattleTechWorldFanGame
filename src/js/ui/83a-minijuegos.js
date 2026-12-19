/* ====== MINIJUEGOS DE ENCARGO ======
   Lógica pura (probable sin pantalla) + pequeños renderizadores DOM. Cada minijuego devuelve una puntuación 0…1;
   la habilidad del agente da ventaja (más tiempo, pistas, margen) y, si el resultado queda cerca, su tirada puede remachar el éxito. */
const mgRng=seed=>GFX.rng(seed);
const mgMoney=n=>fmt(Math.round(n))+' C';

/* ---------- SUBASTA: lógica ---------- */
const AUC_RIV=[['Madame Voss',.88,.85],['Capitán Okonkwo',.78,.65],['Tío Bao',.7,.95],['Hannelore',.92,.5]];
function aucInit(T,start,cap,o){
  o=o||{};const rnd=o.rnd||Math.random,inc=Math.max(500,Math.round(T*.08/500)*500);
  const st={T,start,cap,price:start,inc,leader:null,t:0,done:false,won:false,paid:0,rnd,log:[],hold:o.hold||0,hag:false,bl:false,rd:false,
    rivals:AUC_RIV.slice(0,o.n||4).map(([n,f,a],i)=>({id:i,n,val:Math.round(T*f*(.8+rnd()*.4)/100)*100,aggr:a,out:false,at:0,ph:0}))};
  aucSched(st);return st;
}
const aucNext=st=>st.leader==null?st.price:st.price+st.inc;
function aucSched(st){for(const r of st.rivals)if(!r.out&&st.leader!==r.id)r.at=300+st.rnd()*1100;}
function aucBid(st,who){
  if(st.done)return false;const nx=aucNext(st);if(who==='you'&&(nx>st.cap||st.leader==='you'))return false;
  st.price=nx;st.leader=who;st.t=0;aucSched(st);const nm=who==='you'?'Tú':st.rivals[who].n;st.log.unshift(nm+' · '+mgMoney(nx));return nm;
}
/* devuelve null o {who:id} si un rival puja; marca el martillo al terminar */
function aucTick(st,dt){
  if(st.done)return null;st.t+=dt;let bid=null;
  for(const r of st.rivals){
    if(r.out||st.leader===r.id||r.at<=0||st.t<r.at)continue;
    const nx=aucNext(st);
    if(nx>r.val){r.out=true;r.at=0;continue;}
    const eager=r.val>=nx*1.08?1:.55;
    if(st.rnd()<r.aggr*eager){aucBid(st,r.id);bid=r.id;break;}
    r.at=st.t+500+st.rnd()*900;
  }
  if(!bid&&st.t>=3900*(1+st.hold)){st.done=true;st.won=st.leader==='you';st.paid=st.won?st.price:0;}
  return bid;
}
/* etapa del martillo 0…3 */
const aucStage=st=>st.leader==null?0:Math.min(3,Math.floor(st.t/(1300*(1+st.hold))));
/* regatear: resta un 10 % al precio actual (nunca por debajo de la salida) */
function aucHaggle(st,ok){if(st.hag||st.done)return 0;st.hag=true;if(!ok)return -1;const np=Math.max(st.start,Math.round(st.price*.9/100)*100);const d=st.price-np;st.price=np;return d;}
/* farol: con éxito, los rivales cuyo límite queda cerca del precio abandonan; si falla, se animan */
function aucBluff(st,ok){if(st.bl||st.done)return 0;st.bl=true;let n=0;for(const r of st.rivals){if(r.out)continue;if(ok){if(r.val<st.price*1.3&&st.rnd()<.75){r.out=true;n++;}}else r.aggr=Math.min(1,r.aggr+.12);}return ok?n:-1;}
/* leer a los postores: estimación de su límite (con éxito, ±8 %; si falla, engañosa) */
function aucRead(st,ok){if(st.rd||st.done)return null;st.rd=true;return st.rivals.map(r=>({n:r.n,v:Math.round(r.val*(ok?.92+st.rnd()*.16:(st.rnd()<.5?.62:1.4))/500)*500,out:r.out}));}
/* resultado: 1 = ganga (≤ valor real), .6 = pagas de más, 0 = perdido */
const aucScore=st=>!st.won?0:st.paid<=st.T?1:st.paid<=st.T*1.15?.6:.25;

/* ---------- DOM de minijuegos: contenedor ---------- */
let MGX=null;
function mgStop(){if(MGX){if(MGX.off)MGX.off();clearInterval(MGX.iv);if(MGX.raf)cancelAnimationFrame(MGX.raf);(MGX.to||[]).forEach(clearTimeout);MGX=null;}}
function mgHost(){return document.getElementById('es3mg');}
function mgEnd(done,res){mgStop();const h=mgHost();if(h){h.innerHTML='';h.classList.remove('on','dock');}done(res);}

/* ---------- PAPELES: encuentra las diferencias entre manifiesto y licencia ---------- */
const MG_DOC=[[L3('Nº de lote','Lot no.','Losnr.'),()=>'L-'+(1000+Math.floor(Math.random()*8999))],[L3('Peso','Weight','Gewicht'),()=>(2000+Math.floor(Math.random()*6000)).toLocaleString('es-ES')+' kg'],[L3('Destino','Destination','Ziel'),()=>pick(['Puerto Halcyon','Estación Vega','Muelle 9','Base Delmar','Hangar Corvus'])],[L3('Serie','Serial','Serie'),()=>'GX-'+(1000+Math.floor(Math.random()*8999))],[L3('Fecha','Date','Datum'),()=>(1+Math.floor(Math.random()*27))+'/'+(1+Math.floor(Math.random()*12))+'/3028'],[L3('Firma','Signature','Unterschrift'),()=>pick(['M. Trujillo','H. Ibarra','S. Kowalczyk','R. Adeyemi'])],[L3('Tipo','Type','Typ'),()=>pick(['Repuestos militares','Chatarra certificada','Material de taller'])],[L3('Sello','Seal','Siegel'),()=>'DEPOT-'+(1+Math.floor(Math.random()*9))]];
function mgSpotData(n,rnd){
  const a=MG_DOC.map(([k,f])=>[LT(k),f()]),b=a.map(x=>x.slice()),idx=[...a.keys()].sort(()=>rnd()-.5).slice(0,n);
  for(const i of idx){let v;do{v=MG_DOC[i][1]();}while(v===a[i][1]);b[i][1]=v;}
  return {a,b,bad:new Set(idx)};
}
function mgSpot(p,done){
  const h=mgHost();h.classList.add('on');const d=mgSpotData(p.n||3,Math.random);let left=(p.time||28)*1000,found=new Set(),over=false,hint=p.hint||0;
  const hs=[...d.bad];
  h.innerHTML=`<div class="mgb"><h3>${esc(p.title||TX('Revisar los papeles','Check the papers','Papiere prüfen'))}</h3><p class="sub">${esc(p.intro||TX('Compara el manifiesto con la licencia y señala en la licencia las líneas que no coinciden.','Compare the manifest with the license and mark the lines on the license that do not match.','Vergleiche Frachtbrief und Lizenz und markiere die abweichenden Zeilen der Lizenz.'))}</p>
  <div class="mg-time"><i id="mgt"></i></div><div class="mg-docs"><div class="mg-doc"><b>${TX('Manifiesto','Manifest','Frachtbrief')}</b>${d.a.map(([k,v])=>`<div class="ln"><span>${k}</span><em>${esc(v)}</em></div>`).join('')}</div>
  <div class="mg-doc"><b>${TX('Licencia','License','Lizenz')}</b>${d.b.map(([k,v],i)=>`<button class="ln" data-act="mgpick" data-i="${i}"><span>${k}</span><em>${esc(v)}</em></button>`).join('')}</div></div><div class="sub" id="mgs"></div></div>`;
  const upd=()=>{const el=document.getElementById('mgs');if(el)el.textContent=`${found.size}/${d.bad.size} ${TX('diferencias halladas','differences found','Unterschiede gefunden')}`;};upd();
  const t0=left,fin=()=>{if(over)return;over=true;mgEnd(done,{score:found.size/d.bad.size,found:found.size,n:d.bad.size});};
  if(hint>0)for(let k=0;k<Math.min(hint,hs.length);k++){const b=h.querySelector(`.mg-doc button[data-i="${hs[k]}"]`);if(b)b.classList.add('hint');}
  MGX={iv:setInterval(()=>{left-=100;const t=document.getElementById('mgt');if(t)t.style.width=Math.max(0,left/t0*100)+'%';if(left<=0)fin();},100),
    pick(i){if(over)return;const b=h.querySelector(`.mg-doc button[data-i="${i}"]`);if(!b||found.has(i)||b.classList.contains('bad'))return;
      if(d.bad.has(i)){found.add(i);b.classList.add('ok');upd();if(found.size===d.bad.size)setTimeout(fin,500);}else{b.classList.add('bad');left-=3000;}}};
}

/* ---------- SELLO: para el cursor dentro de la zona verde tres veces ---------- */
function mgStamp(p,done){
  const h=mgHost();h.classList.add('on');const rounds=p.rounds||3,w=Math.min(.5,.17+(p.margin||0)*.035),sp=p.speed||1.7;let n=0,hits=0,over=false,zone=.2+Math.random()*.6,res=[];
  h.innerHTML=`<div class="mgb"><h3>${esc(p.title||TX('Sellar los papeles','Stamp the papers','Papiere stempeln'))}</h3><p class="sub">${esc(p.intro||TX('Pulsa «Sellar» cuando el cursor esté en la zona verde. Tres sellos sin que el inspector lo note.','Press “Stamp” when the cursor is in the green zone. Three stamps without the inspector noticing.','Drücke „Stempeln“, wenn der Cursor in der grünen Zone ist. Drei Stempel, ohne dass der Inspektor es merkt.'))}</p>
  <div class="mg-bar"><i class="z" id="mgz"></i><i class="c" id="mgc"></i></div><div class="mg-pips" id="mgp"></div><div class="btns"><button class="btn pri" data-act="mgstamp">${p.btn||TX('Sellar','Stamp','Stempeln')}</button></div></div>`;
  const z=document.getElementById('mgz'),c=document.getElementById('mgc'),pips=document.getElementById('mgp');
  const setZ=()=>{z.style.left=(zone-w/2)*100+'%';z.style.width=w*100+'%';};setZ();
  const t0=performance.now();let x=.5;
  const loop=()=>{if(over)return;x=.5+.5*Math.sin((performance.now()-t0)/1000*sp*Math.PI*(1+n*.18));c.style.left=x*100+'%';MGX.raf=requestAnimationFrame(loop);};
  MGX={iv:0,raf:requestAnimationFrame(loop),stamp(){if(over)return;const ok=Math.abs(x-zone)<=w/2;if(ok)hits++;res.push(ok);n++;
    pips.innerHTML=res.map(r=>`<b class="${r?'ok':'bad'}">${r?'✔':'✘'}</b>`).join('');
    if(n>=rounds){over=true;setTimeout(()=>mgEnd(done,{score:hits/rounds,hits,n:rounds}),600);}else{zone=.2+Math.random()*.6;setZ();}}};
}

/* ---------- SUBASTA: interfaz ---------- */
function mgAuction(p,done){
  const h=mgHost();h.classList.add('on');h.classList.toggle('dock',!!p.dock);const st=p.st;let over=false,msg=TX('Se abre la puja.','Bidding opens.','Die Versteigerung beginnt.');
  const sk=p.sk||{};
  h.innerHTML=`<div class="mgb auc"><h3>${esc(p.title)}</h3><div class="auc-top"><div class="auc-price"><small>${TX('Puja actual','Current bid','Aktuelles Gebot')}</small><b id="ap"></b><span id="al"></span></div><div class="auc-ham" id="ah"><i></i><i></i><i></i></div></div>
  <div class="auc-riv" id="ar"></div><div class="auc-msg" id="am"></div><div class="btns"><button class="btn pri" id="abid" data-act="aucbid"></button><button class="btn" id="ahag" data-act="auchag">${TX('Regatear','Haggle','Feilschen')}</button><button class="btn" id="abl" data-act="aucbl">${TX('Farol','Bluff','Bluff')}</button><button class="btn" id="ard" data-act="aucrd">${TX('Leer a los postores','Read the bidders','Bieter lesen')}</button><button class="btn dan" data-act="aucquit">${TX('Retirarme','Withdraw','Zurückziehen')}</button></div><div class="auc-log" id="alg"></div></div>`;
  const $=id=>document.getElementById(id);
  const paint=()=>{if(!$('ap'))return;const lead=st.leader==null?TX('sin pujas','no bids','keine Gebote'):st.leader==='you'?TX('Vas ganando','You lead','Du führst'):st.rivals[st.leader].n;
    $('ap').textContent=mgMoney(st.price);$('al').textContent=lead;$('al').className=st.leader==='you'?'ok':'';
    const sg=aucStage(st);[...$('ah').children].forEach((e,i)=>e.className=i<sg?'on':'');
    const nx=aucNext(st),can=!st.done&&st.leader!=='you'&&nx<=st.cap;
    $('abid').disabled=!can;$('abid').textContent=TX('Pujar ','Bid ','Bieten ')+mgMoney(nx)+(nx>st.cap?' ('+TX('sobre tu límite','over your limit','über deinem Limit')+')':'');
    $('ahag').disabled=st.hag||st.done;$('abl').disabled=st.bl||st.done;$('ard').disabled=st.rd||st.done;
    $('ar').innerHTML=st.rivals.map(r=>`<span class="rv ${r.out?'out':''} ${st.leader===r.id?'lead':''}">${esc(r.n)}${r.hint?` <em>~${mgMoney(r.hint)}</em>`:''}</span>`).join('');
    $('am').textContent=msg;$('alg').innerHTML=st.log.slice(0,4).map(l=>`<div>${esc(l)}</div>`).join('');};
  const fin=()=>{if(over)return;over=true;msg=st.won?TX('¡Adjudicado a tu paleta por '+mgMoney(st.paid)+'!','Sold to your paddle for '+mgMoney(st.paid)+'!','Zuschlag an dich für '+mgMoney(st.paid)+'!'):st.leader==null?TX('Lote desierto.','Lot unsold.','Los nicht verkauft.'):TX('Adjudicado a '+(st.leader==='you'?'ti':st.rivals[st.leader].n)+' por '+mgMoney(st.price)+'.','Sold to '+st.rivals[st.leader].n+' for '+mgMoney(st.price)+'.','Zuschlag an '+st.rivals[st.leader].n+'.');paint();
    setTimeout(()=>mgEnd(done,{score:aucScore(st),won:st.won,paid:st.paid,st}),1400);};
  MGX={iv:setInterval(()=>{if(over)return;const b=aucTick(st,100);if(b!=null){msg=st.rivals[b].n+TX(' levanta la paleta.',' raises the paddle.',' hebt die Paddel.');if(p.onBid)p.onBid(b);}
      else{const sg=aucStage(st);if(st.leader!=null&&sg>0&&sg<4)msg=[ '',TX('¡A la una…','Going once…','Zum Ersten…'),TX('¡A las dos…','Going twice…','Zum Zweiten…'),TX('¡Y a las tres…','Sold…','Und zum Dritten…')][sg];}
      if(st.done)fin();else paint();},100),
    bid(){const r=aucBid(st,'you');if(r){msg=TX('Levantas tu paleta.','You raise your paddle.','Du hebst die Paddel.');if(p.onBid)p.onBid('you');paint();}},
    hag(){const ok=p.roll('neg').ok,d=aucHaggle(st,ok);msg=d>0?TX('El subastador accede: rebaja de '+mgMoney(d)+'.','The auctioneer agrees: '+mgMoney(d)+' off.','Der Auktionator willigt ein: '+mgMoney(d)+' Nachlass.'):TX('El subastador te ignora.','The auctioneer ignores you.','Der Auktionator ignoriert dich.');paint();},
    bl(){const ok=p.roll('act').ok,n=aucBluff(st,ok);msg=n>0?TX('Tu cara de póker funciona: '+n+' postor(es) se retiran.','Your poker face works: '+n+' bidder(s) fold.','Dein Pokerface wirkt: '+n+' Bieter steigen aus.'):n===0?TX('Nadie se inmuta.','Nobody flinches.','Niemand reagiert.'):TX('Te ven venir: los postores se envalentonan.','They see through you: the bidders get bolder.','Sie durchschauen dich: die Bieter werden mutiger.');paint();},
    rd(){const ok=p.roll('act').ok,r=aucRead(st,ok);if(r)r.forEach((x,i)=>st.rivals[i].hint=x.v);msg=TX('Estudias a los postores: anotas su límite aproximado.','You study the bidders: you note their rough limit.','Du studierst die Bieter: ungefähre Grenze notiert.');paint();},
    quit(){st.cap=0;st.leader=st.leader==='you'?null:st.leader;st.won=false;st.done=true;fin();}};
  paint();
}
Object.assign(ACT,{mgpick(d){MGX&&MGX.pick&&MGX.pick(+d.i);},mgstamp(){MGX&&MGX.stamp&&MGX.stamp();},aucbid(){MGX&&MGX.bid&&MGX.bid();},auchag(){MGX&&MGX.hag&&MGX.hag();},aucbl(){MGX&&MGX.bl&&MGX.bl();},aucrd(){MGX&&MGX.rd&&MGX.rd();},aucquit(){MGX&&MGX.quit&&MGX.quit();}});

/* ---------- CORTAFUEGOS: repite la secuencia de nodos ---------- */
function mgSimon(p,done){
  const h=mgHost();h.classList.add('on');const n=Math.max(3,p.len||5),seq=Array.from({length:n},()=>Math.floor(Math.random()*4)),cols=['#4dff9a','#3cd8ff','#ffb23d','#ff5a42'];let pos=0,busy=true,over=false,showing=false,rep=p.replay||0;
  h.innerHTML=`<div class="mgb"><h3>${esc(p.title||'Cortafuegos')}</h3><p class="sub">${esc(p.intro||TX('Memoriza la secuencia de nodos y repítela.','Memorize the node sequence and repeat it.','Merke dir die Knotenfolge und wiederhole sie.'))}</p><div class="mg-sim">${cols.map((c,i)=>`<button data-act="mgsim" data-i="${i}" style="--c:${c}"></button>`).join('')}</div><div class="sub" id="mgs"></div><div class="btns"><button class="btn" id="mgrp" data-act="mgreplay" ${rep?'':'disabled'}>${TX('Ver otra vez','Replay','Nochmal')} (${rep})</button></div></div>`;
  const bs=()=>[...h.querySelectorAll('.mg-sim button')],$=id=>document.getElementById(id),to=[];
  const fl=(i,ms)=>{const b=bs()[i];if(!b)return;b.classList.add('lit');to.push(setTimeout(()=>b.classList.remove('lit'),ms||380));};
  const show=()=>{busy=true;showing=true;pos=0;$('mgs').textContent=TX('Observa…','Watch…','Beobachte…');seq.forEach((v,k)=>to.push(setTimeout(()=>fl(v),500+k*(p.gap||620))));to.push(setTimeout(()=>{busy=false;showing=false;$('mgs').textContent=TX('Tu turno: ','Your turn: ','Du bist dran: ')+n;},500+n*(p.gap||620)+150));};
  const fin=ok=>{if(over)return;over=true;busy=true;mgEnd(done,{score:ok?1:pos/n,pos,n});};
  MGX={iv:0,to,sim(i){if(busy||over)return;fl(i,200);if(seq[pos]===i){pos++;$('mgs').textContent=pos+'/'+n;if(pos>=n)to.push(setTimeout(()=>fin(true),350));}else{$('mgs').textContent=TX('¡Alarma!','Alarm!','Alarm!');to.push(setTimeout(()=>fin(false),500));}},
    replay(){if(rep<=0||showing)return;rep--;$('mgrp').textContent=TX('Ver otra vez','Replay','Nochmal')+' ('+rep+')';if(!rep)$('mgrp').disabled=true;show();}};
  show();
}
/* ---------- CIFRADO: adivina el código de 4 colores ---------- */
function mgCode(p,done){
  const h=mgHost();h.classList.add('on');const cols=['#4dff9a','#3cd8ff','#ffb23d','#ff5a42','#c97bff','#f0f0f0'],sec=Array.from({length:4},()=>Math.floor(Math.random()*6));let tries=p.tries||8,cur=[],hist=[],best=0,over=false;
  h.innerHTML=`<div class="mgb"><h3>${esc(p.title||'Descifrar')}</h3><p class="sub">${esc(p.intro||TX('Adivina el código de 4 colores. ● = color y posición correctos, ○ = color correcto en otro sitio.','Guess the 4-color code. ● = right color and place, ○ = right color elsewhere.','Errate den 4-Farben-Code. ● = Farbe und Platz richtig, ○ = Farbe richtig, Platz falsch.'))}</p><div id="mgh" class="mg-hist"></div><div class="mg-pal">${cols.map((c,i)=>`<button data-act="mgcode" data-i="${i}" style="--c:${c}"></button>`).join('')}</div><div id="mgr" class="mg-row"></div><div class="btns"><button class="btn pri" data-act="mgtry">${TX('Probar','Try','Testen')}</button><button class="btn" data-act="mgclr">${TX('Borrar','Clear','Löschen')}</button><span class="sub" id="mgs"></span></div></div>`;
  const $=id=>document.getElementById(id),paintCur=()=>{$('mgr').innerHTML=[0,1,2,3].map(i=>`<i style="--c:${cur[i]!=null?cols[cur[i]]:'transparent'}"></i>`).join('');$('mgs').textContent=TX('Intentos: ','Tries: ','Versuche: ')+tries;};
  const fin=ok=>{if(over)return;over=true;setTimeout(()=>mgEnd(done,{score:ok?1:best>=3?.62:best>=2?.3:0,best,solved:ok}),700);};
  MGX={iv:0,add(i){if(over||cur.length>=4)return;cur.push(i);paintCur();},clr(){cur=[];paintCur();},
    try(){if(over||cur.length<4)return;let ex=0,pr=0;const s2=sec.slice(),c2=cur.slice();for(let i=0;i<4;i++)if(c2[i]===s2[i]){ex++;s2[i]=c2[i]=-1;}for(let i=0;i<4;i++){if(c2[i]<0)continue;const j=s2.indexOf(c2[i]);if(j>=0){pr++;s2[j]=-2;}}
      best=Math.max(best,ex);tries--;hist.push([cur.slice(),ex,pr]);$('mgh').innerHTML=hist.map(([c,e,q])=>`<div class="mg-row">${c.map(x=>`<i style="--c:${cols[x]}"></i>`).join('')}<span class="fb">${'●'.repeat(e)}${'○'.repeat(q)}</span></div>`).join('');cur=[];paintCur();
      if(ex===4){$('mgs').textContent=TX('¡Descifrado!','Decrypted!','Entschlüsselt!');fin(true);}else if(tries<=0){$('mgs').textContent=TX('Cifrado intacto.','Encryption intact.','Verschlüsselung intakt.');fin(false);}}};
  paintCur();
}
/* ---------- REGISTROS: borra las líneas con tu identificador ---------- */
function mgLogs(p,done){
  const h=mgHost();h.classList.add('on');const n=p.n||4,me='USR-'+(1000+Math.floor(Math.random()*8999)),tot=12,idx=new Set();while(idx.size<n)idx.add(Math.floor(Math.random()*tot));
  const lines=Array.from({length:tot},(_,i)=>{const t=String(1+Math.floor(Math.random()*5)).padStart(2,'0')+':'+String(Math.floor(Math.random()*60)).padStart(2,'0'),u=idx.has(i)?me:'USR-'+(1000+Math.floor(Math.random()*8999)),a=pick(['acceso /srv/datos','lectura /etc/red','login consola','copia /backup','consulta nómina']);return `${t}  ${u}  ${a}`;});
  let left=(p.time||22)*1000,found=new Set(),over=false;const t0=left;
  h.innerHTML=`<div class="mgb"><h3>${esc(p.title||'Borrar los registros')}</h3><p class="sub">${TX('Tu identificador es','Your ID is','Deine Kennung ist')} <b>${me}</b>. ${TX('Borra todas las líneas que lo contienen.','Delete every line that contains it.','Lösche alle Zeilen, die sie enthalten.')}</p><div class="mg-time"><i id="mgt"></i></div><div class="mg-log">${lines.map((l,i)=>`<button data-act="mglog" data-i="${i}">${esc(l)}</button>`).join('')}</div><div class="sub" id="mgs"></div></div>`;
  const upd=()=>{const e=document.getElementById('mgs');if(e)e.textContent=found.size+'/'+n;};upd();
  const fin=()=>{if(over)return;over=true;mgEnd(done,{score:found.size/n,found:found.size,n});};
  MGX={iv:setInterval(()=>{left-=100;const t=document.getElementById('mgt');if(t)t.style.width=Math.max(0,left/t0*100)+'%';if(left<=0)fin();},100),
    pick(i){if(over)return;const b=h.querySelector(`.mg-log button[data-i="${i}"]`);if(!b||b.classList.contains('ok')||b.classList.contains('bad'))return;if(idx.has(i)){found.add(i);b.classList.add('ok');upd();if(found.size===n)setTimeout(fin,500);}else{b.classList.add('bad');left-=3000;}}};
}
/* ---------- SIGILO: cruza la planta sin que los guardias te vean ---------- */
function mgStealth(p,done){
  const h=mgHost();h.classList.add('on');const W=7,H=5,lives=p.lives||2,ex=[W-1,2];let me=[0,2],alerts=0,over=false,steps=0;
  const gs=[{x:2+Math.floor(Math.random()*3),y:1,d:1},{x:2+Math.floor(Math.random()*3),y:3,d:-1}];
  h.innerHTML=`<div class="mgb"><h3>${esc(p.title||'Salir sin ser visto')}</h3><p class="sub">${esc(p.intro||TX('Llega a la salida (🚪). Los guardias patrullan: las casillas rojas están vigiladas. Cada paso tuyo es un paso suyo.','Reach the exit (🚪). Guards patrol: red cells are watched. Every step of yours is one of theirs.','Erreiche den Ausgang (🚪). Wachen patrouillieren: rote Felder sind einsehbar. Jeder deiner Schritte ist einer von ihnen.'))}</p><div class="mg-grid" id="mgg"></div><div class="sub" id="mgs"></div><div class="btns"><button class="btn" data-act="mgwait">${TX('Esperar','Wait','Warten')}</button></div></div>`;
  const seen=(x,y)=>gs.some(g=>g.y===y&&Math.abs(g.x-x)<=2&&((x-g.x)*g.d>=0||x===g.x));
  const draw=()=>{const g=document.getElementById('mgg');if(!g)return;let o='';for(let y=0;y<H;y++)for(let x=0;x<W;x++){const gd=gs.find(q=>q.x===x&&q.y===y),isMe=me[0]===x&&me[1]===y,ad=Math.abs(me[0]-x)+Math.abs(me[1]-y)===1;
      o+=`<button class="${seen(x,y)?'vis':''} ${ad?'adj':''}" data-act="mgmove" data-x="${x}" data-y="${y}">${isMe?'🕴':gd?'👁':x===ex[0]&&y===ex[1]?'🚪':''}</button>`;}g.innerHTML=o;g.style.gridTemplateColumns=`repeat(${W},1fr)`;
    const s=document.getElementById('mgs');if(s)s.textContent=TX('Alertas: ','Alerts: ','Alarme: ')+alerts+'/'+lives;};
  const fin=ok=>{if(over)return;over=true;mgEnd(done,{score:ok?Math.max(.4,1-alerts*.3):0,alerts,steps});};
  const step=()=>{steps++;for(const g of gs){if(g.x+g.d<0||g.x+g.d>=W)g.d*=-1;g.x+=g.d;}if(seen(me[0],me[1]))alerts++;draw();
    if(me[0]===ex[0]&&me[1]===ex[1])setTimeout(()=>fin(true),300);else if(alerts>lives)setTimeout(()=>fin(false),400);};
  MGX={iv:0,move(x,y){if(over)return;if(Math.abs(me[0]-x)+Math.abs(me[1]-y)!==1)return;me=[x,y];step();},wait(){if(!over)step();}};
  draw();
}
Object.assign(ACT,{mgsim(d){MGX&&MGX.sim&&MGX.sim(+d.i);},mgreplay(){MGX&&MGX.replay&&MGX.replay();},mgcode(d){MGX&&MGX.add&&MGX.add(+d.i);},mgtry(){MGX&&MGX.try&&MGX.try();},mgclr(){MGX&&MGX.clr&&MGX.clr();},mglog(d){MGX&&MGX.pick&&MGX.pick(+d.i);},mgmove(d){MGX&&MGX.move&&MGX.move(+d.x,+d.y);},mgwait(){MGX&&MGX.wait&&MGX.wait();}});

/* ---------- PRUEBAS: ordena los hechos por hora ---------- */
const MG_EV=[['Se corta el suministro eléctrico','The power supply is cut','Die Stromversorgung wird gekappt'],['El último turno sale de la nave','The last shift leaves the bay','Die letzte Schicht verlässt die Halle'],['Alguien fuerza la puerta lateral','Someone forces the side door','Jemand bricht die Seitentür auf'],['Se desactiva la cámara 3','Camera 3 is switched off','Kamera 3 wird abgeschaltet'],['Una carretilla cruza hacia el depósito','A forklift heads for the fuel store','Ein Stapler fährt zum Tanklager'],['Estalla el primer acumulador','The first accumulator blows','Der erste Akku explodiert'],['Salta la alarma de incendios','The fire alarm goes off','Der Feueralarm löst aus'],['Una figura huye por el muelle','A figure flees along the dock','Eine Gestalt flieht über den Kai']];
function mgOrder(p,done){
  const h=mgHost();h.classList.add('on');const EV=p.ev||MG_EV,n=Math.min(6,p.n||5,EV.length),pickd=(p.seq?[...EV.keys()]:[...EV.keys()].sort(()=>Math.random()-.5)).slice(0,n);
  let t=1*60+Math.floor(Math.random()*40);const evs=pickd.map((k,i)=>{t+=3+Math.floor(Math.random()*9);return {k,t,i};});
  const shuf=[...evs].sort(()=>Math.random()-.5);let nxt=0,left=(p.time||26)*1000,over=false;const t0=left,fm=s=>'02:'+String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
  h.innerHTML=`<div class="mgb"><h3>${esc(p.title||'Reconstruir los hechos')}</h3><p class="sub">${p.sub?esc(p.sub):TX('Ordena las pruebas por hora, de la más temprana a la más tardía.','Order the evidence by time, earliest to latest.','Ordne die Spuren nach Uhrzeit, von früh nach spät.')}</p><div class="mg-time"><i id="mgt"></i></div><div class="mg-ev">${shuf.map(e=>`<button data-act="mgord" data-i="${e.i}">${p.seq?'':'<b>'+fm(e.t)+'</b> '}${esc(LT(L3(...EV[e.k])))}</button>`).join('')}</div><div class="sub" id="mgs"></div></div>`;
  const fin=()=>{if(over)return;over=true;mgEnd(done,{score:nxt/n,n:nxt,of:n});};
  if((p.hint||0)>0){const b=h.querySelector('.mg-ev button[data-i="0"]');if(b)b.classList.add('hint');}
  MGX={iv:setInterval(()=>{left-=100;const t=document.getElementById('mgt');if(t)t.style.width=Math.max(0,left/t0*100)+'%';if(left<=0)fin();},100),
    pick(i){if(over)return;const b=h.querySelector(`.mg-ev button[data-i="${i}"]`);if(!b||b.classList.contains('ok'))return;if(i===nxt){nxt++;b.classList.add('ok');b.classList.remove('hint');document.getElementById('mgs').textContent=nxt+'/'+n;if(nxt>=n)setTimeout(fin,450);}else{b.classList.add('bad');setTimeout(()=>b.classList.remove('bad'),400);left-=3000;}}};
}
/* ---------- PISTAS: encuentra lo que no encaja en cada fila ---------- */
const MG_ODD=[['🔧','🔨','🪛','🍎'],['📋','📄','📝','🧪'],['👢','👢','👢','👟'],['🔩','⚙️','🔩','🧁'],['⛽','🛢️','⛽','🚬'],['🧤','🧤','🧤','👛'],['🔦','🔦','🔦','🕯️'],['🧰','🧰','🧰','🎒']];
function mgOdd(p,done){
  const h=mgHost();h.classList.add('on');const rows=(p.rows||MG_ODD).slice().sort(()=>Math.random()-.5).slice(0,5).map(r=>{const odd=Math.floor(Math.random()*4),it=r.slice(0,3);it.splice(odd,0,r[3]);return {it,odd,done:false};});
  let left=(p.time||22)*1000,found=0,over=false;const t0=left;
  h.innerHTML=`<div class="mgb"><h3>${esc(p.title||'Lo que no encaja')}</h3><p class="sub">${p.sub?esc(p.sub):TX('En cada fila hay un objeto que no pertenece a la escena. Señálalo.','Each row has one object that does not belong at the scene. Point it out.','In jeder Reihe gehört ein Gegenstand nicht zum Tatort. Zeige ihn.')}</p><div class="mg-time"><i id="mgt"></i></div>${rows.map((r,ri)=>`<div class="mg-odd">${r.it.map((e,k)=>`<button data-act="mgodd" data-r="${ri}" data-k="${k}">${e}</button>`).join('')}</div>`).join('')}<div class="sub" id="mgs"></div></div>`;
  const fin=()=>{if(over)return;over=true;mgEnd(done,{score:found/rows.length,found,n:rows.length});};
  MGX={iv:setInterval(()=>{left-=100;const t=document.getElementById('mgt');if(t)t.style.width=Math.max(0,left/t0*100)+'%';if(left<=0)fin();},100),
    odd(r,k){if(over)return;const row=rows[r];if(row.done)return;row.done=true;const bs=h.querySelectorAll(`.mg-odd:nth-of-type(${r+1}) button`);
      if(k===row.odd){found++;bs[k].classList.add('ok');}else{bs[k].classList.add('bad');bs[row.odd].classList.add('ok');left-=2000;}document.getElementById('mgs').textContent=found+'/'+rows.length;if(rows.every(x=>x.done))setTimeout(fin,600);}};
}
/* ---------- INTERROGATORIO: lee al sujeto y elige el tono ---------- */
function mgTalk(p,done){
  const h=mgHost();h.classList.add('on');const target=p.target||4,maxF=p.fails||3,S=p.states,T=p.tones;let prog=0,fails=0,cur=0,over=false,hint=p.hint||0;const hs=hint>0?1:0;
  h.innerHTML=`<div class="mgb"><h3>${esc(p.title||'Interrogatorio')}</h3><p class="sub">${esc(p.intro||'')}</p><div class="mg-tk"><div class="face" id="tkf"></div><div><div class="tkst" id="tkx"></div><div class="mg-time"><i id="tkp" style="width:0"></i></div><div class="sub" id="mgs"></div></div></div><div class="btns" id="tkb">${T.map((t,i)=>`<button class="btn" data-act="mgtone" data-i="${i}">${esc(t)}</button>`).join('')}</div></div>`;
  const $=id=>document.getElementById(id),nextS=()=>{cur=Math.floor(Math.random()*S.length);$('tkf').textContent=S[cur].e;$('tkx').textContent=S[cur].t;if(hint>0){hint--;const b=h.querySelectorAll('#tkb button')[cur];if(b)b.classList.add('hint');}else h.querySelectorAll('#tkb button').forEach(b=>b.classList.remove('hint'));$('mgs').textContent=TX('Fallos: ','Misses: ','Fehler: ')+fails+'/'+maxF;};
  const fin=()=>{if(over)return;over=true;mgEnd(done,{score:prog/target,prog,target});};
  MGX={iv:0,tone(i){if(over)return;h.querySelectorAll('#tkb button').forEach(b=>b.classList.remove('hint'));if(i===cur){prog++;$('tkf').textContent='😮';}else{fails++;$('tkf').textContent='😠';}$('tkp').style.width=prog/target*100+'%';
    if(prog>=target||fails>=maxF){$('mgs').textContent=prog>=target?TX('Cede.','He gives in.','Er knickt ein.'):TX('Se cierra en banda.','He clams up.','Er blockt ab.');setTimeout(fin,700);}else setTimeout(nextS,450);}};
  nextS();
}
/* ---------- DUELO: contraataque por direcciones o desenfunde rápido ---------- */
function mgDuel(p,done){
  const h=mgHost();h.classList.add('on');let over=false,hits=0,r=0;const N=p.rounds||5,melee=p.mode!=='draw',win=Math.max(420,(melee?820:560)-(p.lvl||0)*35);const to=[];
  h.innerHTML=`<div class="mgb"><h3>${esc(p.title||'Duelo')}</h3><p class="sub">${esc(p.intro||'')}</p><div class="mg-duel" id="dl"><div id="dlm" class="dlm"></div></div><div class="btns" id="dlb">${melee?['⬅','⬆','➡'].map((a,i)=>`<button class="btn" data-act="mgduel" data-i="${i}">${a}</button>`).join(''):`<button class="btn pri" data-act="mgduel" data-i="0">${TX('¡Disparar!','Fire!','Feuer!')}</button>`}</div><div class="sub" id="mgs"></div></div>`;
  const $=id=>document.getElementById(id);let ready=false,t1=0,want=0,tmo=0;
  const result=ok=>{if(ok)hits++;r++;$('mgs').textContent=hits+'/'+r;ready=false;clearTimeout(tmo);if(r>=N)to.push(setTimeout(()=>{if(!over){over=true;mgEnd(done,{score:hits/N,hits,n:N});}},650));else to.push(setTimeout(round,700));};
  const round=()=>{if(over)return;$('dlm').textContent=melee?TX('Se prepara…','He prepares…','Er holt aus…'):TX('Quietos… esperad…','Steady… wait…','Ruhig… warten…');ready=false;
    to.push(setTimeout(()=>{if(over)return;ready=true;t1=performance.now();want=Math.floor(Math.random()*3);$('dlm').textContent=melee?['⬅','⬆','➡'][want]+'  '+TX('¡ataca!','attacks!','greift an!'):TX('¡YA!','NOW!','JETZT!');tmo=setTimeout(()=>{if(ready)result(false);},win+(melee?200:0));},(melee?700:1000)+Math.random()*1500));};
  MGX={iv:0,to,duel(i){if(over)return;if(!ready){if(!melee&&r<N&&$('dlm').textContent.startsWith(TX('Quietos','Steady','Ruhig'))){result(false);$('dlm').textContent=TX('¡Demasiado pronto!','Too early!','Zu früh!');}return;}
    const dt=performance.now()-t1;if(melee)result(i===want);else result(dt<=win);}};
  round();
}
Object.assign(ACT,{mgord(d){MGX&&MGX.pick&&MGX.pick(+d.i);},mgodd(d){MGX&&MGX.odd&&MGX.odd(+d.r,+d.k);},mgtone(d){MGX&&MGX.tone&&MGX.tone(+d.i);},mgduel(d){MGX&&MGX.duel&&MGX.duel(+d.i);}});
