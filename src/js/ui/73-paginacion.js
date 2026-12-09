/* ================= paginación de listas largas (Mi unidad, Personal, Mercado) ================= */
/* Tras pintar la pestaña, cualquier tramo de más de 10 tarjetas (o filas de pilotos) seguidas se reparte en páginas de 10. */
const PGN={},PGN_N=10;
const pgnIs=e=>e.nodeType===1&&(e.classList.contains('card')||(e.getAttribute('style')||'')==='margin-left:18px'||/^border-top:1px solid rgba\(128,128,128/.test(e.getAttribute('style')||'')||(e.classList.contains('rowh')&&/padding:2px 0 2px 22px/.test(e.getAttribute('style')||'')));
function pgnBar(key,pg,pages,total){const d=document.createElement('div');d.className='btns pgn';d.dataset.pk=key;
  d.innerHTML=`<button class="btn sm" data-act="pgn" data-pk="${key}" data-pn="${pg-1}" ${pg?'':'disabled'}>‹</button><span class="sub">${pg*PGN_N+1}–${Math.min(total,(pg+1)*PGN_N)} / ${total} · ${TX('pág.','page','Seite')} ${pg+1}/${pages}</span><button class="btn sm" data-act="pgn" data-pk="${key}" data-pn="${pg+1}" ${pg<pages-1?'':'disabled'}>›</button>`;return d;}
function pgnApply(root){
  if(!root||typeof TAB==='undefined'||!['un','pe','ma'].includes(TAB))return;
  let n=0;
  const walk=el=>{
    const kids=Array.from(el.children);let i=0;
    const hdr=k=>k.classList&&k.classList.contains('rowh')&&k.querySelector(':scope > div > button[data-act="mbfold"]');
    const hs=kids.map((k,x)=>hdr(k)?x:-1).filter(x=>x>=0);
    if(hs.length>PGN_N){                         // modelos plegables: cada modelo = su cabecera + sus tarjetas
      const units=hs.map((a,u)=>kids.slice(a,u+1<hs.length?hs[u+1]:kids.length)),key=TAB+'|u'+(n++),pages=Math.ceil(units.length/PGN_N),pg=clamp(PGN[key]||0,0,pages-1);PGN[key]=pg;
      units.forEach((g,u)=>{if(u<pg*PGN_N||u>=(pg+1)*PGN_N)g.forEach(c=>c.style.display='none');});
      const first=units[0][0],last=units[units.length-1][units[units.length-1].length-1];
      first.before(pgnBar(key,pg,pages,units.length));last.after(pgnBar(key,pg,pages,units.length));
      for(const g of units.slice(pg*PGN_N,(pg+1)*PGN_N))g.forEach(c=>{if(c.children&&c.children.length)walk(c);});
      return;
    }
    while(i<kids.length){
      if(!pgnIs(kids[i])){walk(kids[i]);i++;continue;}
      let j=i;while(j<kids.length&&pgnIs(kids[j]))j++;
      const run=kids.slice(i,j);
      if(run.length>PGN_N){
        const key=TAB+'|'+(n++),pages=Math.ceil(run.length/PGN_N),pg=clamp(PGN[key]||0,0,pages-1);PGN[key]=pg;
        run.forEach((c,x)=>{if(x<pg*PGN_N||x>=(pg+1)*PGN_N)c.style.display='none';else c.querySelectorAll&&0;});
        run[0].before(pgnBar(key,pg,pages,run.length));run[run.length-1].after(pgnBar(key,pg,pages,run.length));
      }
      run.forEach(c=>{if(c.children&&c.children.length&&!c.classList.contains('card'))walk(c);});
      i=j;
    }
  };
  walk(root);
}
HOOK.on('hub:after',()=>{try{pgnApply($('#view'));}catch(e){console.error('pgn',e);}});
ACT.pgn=function(d){PGN[d.pk]=Math.max(0,+d.pn||0);hubView();const e=document.querySelector('.pgn[data-pk="'+d.pk+'"]');if(e)e.scrollIntoView({block:'nearest'});};
