/* ====== EMBLEMAS DE FACCIÓN ======
   facEmblem(código, px): logo oficial aportado por el usuario (LOGOS, 75a-logos.js) en un recuadro cuadrado;
   si la facción no tiene logo (TC, MOC, OA, HL, MH, MERC, IND, CLAN…) cae a un SVG vectorial propio en medallón. */
const EMBL={
  FS:'<circle cx="32" cy="32" r="9" fill="none" stroke="currentColor" stroke-width="3"/><path d="M32 4v13M32 47v13M4 32h13M47 32h13M12 12l9 9M43 43l9 9M52 12l-9 9M21 43l-9 9" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><path d="M32 22l3 10-3 10-3-10z" fill="currentColor"/>',
  DC:'<path d="M32 6c-6 6-14 8-14 18 0 7 5 9 8 12-5-1-9-4-10-9-4 12 2 25 16 30 14-5 20-18 16-30-1 5-5 8-10 9 3-3 8-5 8-12 0-10-8-12-14-18z" fill="currentColor"/><circle cx="27" cy="26" r="2.4" fill="#06101a"/><circle cx="37" cy="26" r="2.4" fill="#06101a"/><path d="M32 30v14" stroke="#06101a" stroke-width="2.4"/>',
  CC:'<path d="M32 4l4 10v30l-4 4-4-4V14z" fill="currentColor"/><path d="M20 38h24M23 46h18" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><path d="M32 48v12" stroke="currentColor" stroke-width="4"/><circle cx="32" cy="60" r="2.2" fill="currentColor"/><path d="M32 16v24" stroke="#06101a" stroke-width="1.6"/>',
  FWL:'<path d="M32 12l5 7 20-8-8 20-9 2-4 15-4-15-9-2-8-20 20 8z" fill="currentColor"/><path d="M32 12l-3 6h6z" fill="#06101a"/><path d="M26 56h12" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>',
  LA:'<path d="M22 56V32l-6-6 3-12 5 4 3-10 6 2 2-6 6 3 1 8 6 4v38z" fill="currentColor"/><path d="M24 44h18" stroke="#06101a" stroke-width="2.6"/><path d="M24 36l4-3M31 34l4-3M38 33l4-2" stroke="#06101a" stroke-width="2"/><path d="M18 56h30" stroke="currentColor" stroke-width="4"/>',
  FC:'<path d="M10 8h44v26c0 12-10 20-22 24C20 54 10 46 10 34z" fill="none" stroke="currentColor" stroke-width="3.2"/><path d="M32 8v48" stroke="currentColor" stroke-width="3"/><circle cx="21" cy="26" r="5" fill="currentColor"/><path d="M21 15v4M21 33v4M10 26h4M28 26h4M13 18l3 3M26 31l3 3M29 18l-3 3M13 34l3-3" stroke="currentColor" stroke-width="2"/><path d="M38 44V30l-2-4 2-4 4 2 2-3 4 2v21z" fill="currentColor"/>',
  FRR:'<path d="M44 12c-8-6-22-2-22 8 0 12 22 8 22 20 0 9-12 14-24 8" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><circle cx="46" cy="13" r="5" fill="currentColor"/><circle cx="47.5" cy="12" r="1.3" fill="#06101a"/><path d="M52 14l6-1M52 14l5 4" stroke="currentColor" stroke-width="1.6"/>',
  TC:'<path d="M10 14c0 12 8 12 14 10l8 6 8-6c6 2 14 2 14-10-6 6-10 4-14 2l-8 6-8-6c-4 2-8 4-14-2z" fill="currentColor"/><path d="M32 30v20" stroke="currentColor" stroke-width="5"/><path d="M24 54h16" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
  MOC:'<path d="M32 6l7 19 19 7-19 7-7 19-7-19-19-7 19-7z" fill="currentColor"/><circle cx="32" cy="32" r="5" fill="#06101a"/>',
  OA:'<circle cx="32" cy="32" r="13" fill="currentColor"/><ellipse cx="32" cy="32" rx="27" ry="8" fill="none" stroke="currentColor" stroke-width="3" transform="rotate(-24 32 32)"/><circle cx="52" cy="14" r="3" fill="currentColor"/>',
  HL:'<circle cx="32" cy="32" r="22" fill="none" stroke="currentColor" stroke-width="3.4"/><path d="M32 10v44M10 32h44M16.5 16.5l31 31M47.5 16.5l-31 31" stroke="currentColor" stroke-width="2.4"/><circle cx="32" cy="32" r="6" fill="currentColor"/>',
  MH:'<path d="M32 6l6 12h14l-11 9 4 14-13-8-13 8 4-14-11-9h14z" fill="currentColor"/><path d="M14 52h36M20 58h24" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  CS:'<circle cx="32" cy="32" r="22" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="32" cy="32" r="14" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M26 28v8M32 24v16M38 28v8" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  MERC:'<path d="M32 6l7 14 15 2-11 11 3 15-14-8-14 8 3-15L10 22l15-2z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M32 20v22M24 32h16" stroke="currentColor" stroke-width="3"/>',
  IND:'<path d="M32 6l22 8v18c0 13-9 21-22 26C19 53 10 45 10 32V14z" fill="none" stroke="currentColor" stroke-width="3.2"/><path d="M22 32l8 8 14-16" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>',
  CLAN:'<path d="M12 44l20-34 20 34-8 0-12-20-12 20z" fill="currentColor"/><path d="M20 54h24" stroke="currentColor" stroke-width="4"/>'};
/* nombre de empleador -> código de facción */
function empFac(c){
  if(c.fc)return c.fc;const e=String(c.emp||'');
  for(const k in EMPN)if(EMPN[k]===e)return k;
  if(/comstar/i.test(e))return 'CS';if(/merc|regimiento|compañ|dragoon/i.test(e))return 'MERC';
  return 'IND';
}
const EMBCOL={LA:'#4f8dff',FS:'#ffd23d',DC:'#ff4a3a',CC:'#3fd16a',FWL:'#b06bff',FC:'#7fc0ff',FRR:'#27c9c0',TC:'#ff9a3c',MOC:'#e9d36a',OA:'#7ad0ff',HL:'#e8e8e8',MH:'#d7a45a',CS:'#e6edf2',MERC:'#4dff9a',IND:'#9fb2c0',CLAN:'#ff7a2a'};
function facEmblem(code,px){
  px=px||56;
  const lg=typeof LOGOS!=='undefined'&&LOGOS[code];
  if(lg)return `<img class="emb emb-img" src="${lg[2]}" width="${px}" height="${px}" alt="${esc(EMPN[code]||(FAC[code]&&FAC[code].n)||code)}" draggable="false">`;const col=EMBCOL[code]||(FAC[code]&&FAC[code].c)||'#9fb2c0',g=EMBL[code]||EMBL.IND;
  return `<svg class="emb" width="${px}" height="${px}" viewBox="-4 -4 72 72" role="img" aria-label="${esc(EMPN[code]||code)}" style="color:${col}">
  <defs><radialGradient id="eg${code}" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="${col}" stop-opacity=".34"/><stop offset="1" stop-color="#04090e" stop-opacity=".95"/></radialGradient></defs>
  <path d="M32 -3l30 12v26c0 14-12 24-30 30C14 59 2 49 2 35V9z" fill="url(#eg${code})" stroke="${col}" stroke-width="2.2"/>
  <path d="M32 2l25 10v22c0 11-9 19-25 25C16 53 7 45 7 34V12z" fill="none" stroke="${col}" stroke-opacity=".35" stroke-width="1"/>
  <g transform="translate(9 8) scale(.72)">${g}</g></svg>`;
}
/* cabecera común de una tarjeta de contrato */
function ctHead(c,sub){
  const f=empFac(c),col=EMBCOL[f]||'#9fb2c0',dots=[0,1,2,3].map(i=>`<i class="${i<=c.df?'on':''}"></i>`).join('');
  return `<div class="ct-head" style="--fc:${col}">${facEmblem(f,64)}<div class="ct-t"><h3>${esc(c.emp)}</h3><div class="sub">${sub}</div></div>
  <div class="ct-r"><span class="ct-df" title="${DIFF[c.df].n}">${dots}</span><small>${DIFF[c.df].n}</small>${c.foe==='clan'?'<span class="chip ct-clan">Clan</span>':''}</div></div>`;
}
