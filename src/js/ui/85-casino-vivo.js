/* ====== CASINO «FORTUNA» EN VIVO: sala 3D con blackjack, ruleta, póker de cinco cartas y tragaperras ====== */
const CS_SUITS=['♠','♥','♦','♣'],CS_RED=[0,1,0,0].map((_,i)=>i===1||i===2);
const CS_WHEEL=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
const CS_REDS=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const csCol=n=>n===0?'g':CS_REDS.has(n)?'r':'b';
/* ---- lógica pura (probada en los tests) ---- */
function csShoe(nd){const d=[];for(let k=0;k<(nd||6);k++)for(let s=0;s<4;s++)for(let r=2;r<=14;r++)d.push({r,s});for(let i=d.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[d[i],d[j]]=[d[j],d[i]];}return d;}
function csBjVal(h){let v=0,a=0;for(const c of h){if(c.r===14){a++;v+=11;}else v+=c.r>10?10:c.r;}while(v>21&&a>0){v-=10;a--;}return {v,soft:a>0};}
const csHiLo=c=>c.r>=10?-1:c.r<=6?1:0;
function csSpin(bias){const w=CS_WHEEL.map((n,i)=>bias&&((i-bias.s+37)%37)<5?4:1),t=w.reduce((a,b)=>a+b,0);let x=Math.random()*t;for(let i=0;i<37;i++){x-=w[i];if(x<0)return CS_WHEEL[i];}return 0;}
function csRulPay(bet,n){const t=bet.t,v=bet.v;if(t==='n')return n===v?36:0;if(n===0)return 0;
  if(t==='red')return csCol(n)==='r'?2:0;if(t==='black')return csCol(n)==='b'?2:0;if(t==='even')return n%2===0?2:0;if(t==='odd')return n%2===1?2:0;if(t==='low')return n<=18?2:0;if(t==='high')return n>=19?2:0;
  if(t==='d1')return n<=12?3:0;if(t==='d2')return n>=13&&n<=24?3:0;if(t==='d3')return n>=25?3:0;return 0;}
function csPkEval(h){const r=h.map(c=>c.r).sort((a,b)=>b-a),cnt={};r.forEach(x=>cnt[x]=(cnt[x]||0)+1);
  const g=Object.entries(cnt).map(([k,v])=>[v,+k]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]),fl=h.every(c=>c.s===h[0].s);let st=new Set(r).size===5&&r[0]-r[4]===4,hi=r[0];if(!st&&new Set(r).size===5&&r[0]===14&&r[1]===5){st=true;hi=5;}
  const ks=g.map(x=>x[1]);let c=0;if(st&&fl)c=8;else if(g[0][0]===4)c=7;else if(g[0][0]===3&&g[1][0]===2)c=6;else if(fl)c=5;else if(st)c=4;else if(g[0][0]===3)c=3;else if(g[0][0]===2&&g[1][0]===2)c=2;else if(g[0][0]===2)c=1;
  return [c,st?hi:0,...ks];}
const csPkCmp=(a,b)=>{for(let i=0;i<Math.max(a.length,b.length);i++){const d=(a[i]||0)-(b[i]||0);if(d)return d;}return 0;};
const CS_SYM=['🍒','🍋','🔔','⭐','7️⃣','💎'],CS_SW=[30,25,18,12,10,5],CS_SP=[8,12,20,40,100,250];
function csReel(){let x=Math.random()*CS_SW.reduce((a,b)=>a+b,0);for(let i=0;i<6;i++){x-=CS_SW[i];if(x<0)return i;}return 0;}
function csSlotPay(r){if(r[0]===r[1]&&r[1]===r[2])return CS_SP[r[0]];const ch=r.filter(x=>x===0).length;return ch===2?1:0;}
function csSlotRTP(){const t=CS_SW.reduce((a,b)=>a+b,0);let e=0;for(let a=0;a<6;a++)for(let b=0;b<6;b++)for(let c=0;c<6;c++)e+=CS_SW[a]*CS_SW[b]*CS_SW[c]/t/t/t*csSlotPay([a,b,c]);return e;}
/* ---- estado y utilidades ---- */
const csD=()=>ES.d&&ES.d.casino?ES.d:null;
const csCard=(c,hide)=>hide?'<span class="pcd back"></span>':`<span class="pcd ${CS_RED[c.s]?'red':''}">${({11:'J',12:'Q',13:'K',14:'A'})[c.r]||c.r}${CS_SUITS[c.s]}</span>`;
const csClamp=D=>{D.bet=Math.max(D.minB,Math.min(D.maxB,D.chips,D.bet));};
function csHead(D,title){const a=es3Actor();return `<h3>${title}</h3><div class="cs-bank">🪙 <b>${mgMoney(D.chips)}</b> <span class="sub">${TX('en fichas','in chips','in Chips')} · ${TX('apuesta','bet limits','Einsatz')} ${fmt(D.minB)}–${fmt(D.maxB)}</span></div>${es3ActorSel()}`;}
function csBetUI(D){csClamp(D);return `<div class="cs-bet"><button class="btn sm" data-act="csbet" data-m="min">min</button><button class="btn sm" data-act="csbet" data-m="half">½</button><b>${mgMoney(D.bet)}</b><button class="btn sm" data-act="csbet" data-m="x2">×2</button><button class="btn sm" data-act="csbet" data-m="max">max</button></div>`;}
function csTime(fn,ms){const D=csD();if(!D)return;const t=setTimeout(()=>{if(ES.on&&csD())fn();},ms);D.to.push(t);}
function csCtx(){const c=houseCtx();return {minB:[500,1000,2000,5000][c.tier],maxB:[20000,50000,100000,250000][c.tier],ctx:c};}
function csOpen(){
  const x=csCtx(),e={id:'casino',op:'casino',rew:0,df:0,cl:'—'};
  ENC={of:e,i:0,ok:0,ko:0,pend:null,used:false,log:[],actor:null};closeModal();
  if(!es3Can('subasta')||!es3Open(e)){ENC=null;return false;}
  const b=document.querySelector('#es3 [data-act="esskip"]');if(b)b.textContent=TX('Salir del casino','Leave the casino','Casino verlassen');return true;
}
function csLeave(kicked){
  const D=csD();if(!D)return;D.to.forEach(clearTimeout);const net=D.chips-D.buy;S.cb+=D.chips;D.chips=0;const L=[];
  L.push(D.buy?TX('Entraste con '+mgMoney(D.buy)+' en fichas y sales con '+mgMoney(D.buy+net)+'.','You came in with '+mgMoney(D.buy)+' in chips and leave with '+mgMoney(D.buy+net)+'.','Du kamst mit '+mgMoney(D.buy)+' in Chips und gehst mit '+mgMoney(D.buy+net)+'.'):TX('No has jugado.','You did not play.','Du hast nicht gespielt.'));
  if(D.buy)L.push(net>=0?TX('Resultado: +'+mgMoney(net)+'.','Result: +'+mgMoney(net)+'.','Ergebnis: +'+mgMoney(net)+'.'):TX('Resultado: −'+mgMoney(-net)+'.','Result: −'+mgMoney(-net)+'.','Ergebnis: −'+mgMoney(-net)+'.'));
  if(kicked){S.rep=clamp(S.rep-1,0,100);L.push(TX('El jefe de sala te ha invitado a salir por contar cartas: tu fama sufre (reputación −1).','The pit boss shows you out for counting cards: your name suffers (reputation −1).','Der Saalchef begleitet dich hinaus, weil du Karten zählst: Ruf −1.'));}
  if(net>0){const a=es3Actor();if(a)a.xp=(a.xp||0)+2;}
  if(D.buy)jlog(TX('Casino «Fortuna»: '+(net>=0?'ganas ':'pierdes ')+mgMoney(Math.abs(net))+'.','Casino “Fortuna”: '+(net>=0?'you win ':'you lose ')+mgMoney(Math.abs(net))+'.','Casino „Fortuna“: '+(net>=0?'Gewinn ':'Verlust ')+mgMoney(Math.abs(net))+'.'));
  es3Close();ENC=null;save();topBar();
  modal(`<h3>${TX('Casino «Fortuna»','Casino “Fortuna”','Casino „Fortuna“')}</h3>${L.map(t=>`<p>${esc(t)}</p>`).join('')}<div class="btns last"><button class="btn pri" data-act="scend">${TX('Volver a la ciudad','Back to the city','Zurück in die Stadt')}</button></div>`,true);
}
/* ---- escena ---- */
ES_SC.casino={
  build(e){
    const sc=ES.sc,M=es3Mat,x=csCtx(),D=ES.d={casino:true,chips:0,buy:0,minB:x.minB,maxB:x.maxB,bet:x.minB*2,ctx:x.ctx,to:[],g:null,hist:[],bias:Math.random()<.2?{s:Math.floor(Math.random()*37)}:null,heat:0,count:false,rc:0,seen:0,spin:null,bj:null,pk:null,sl:null};
    sc.background=new THREE.Color('#0a0508');sc.fog=new THREE.Fog('#0a0508',12,34);sc.add(new THREE.HemisphereLight(0xffd0a0,0x24101a,1.2));
    const carpet=M('#ffffff',{map:br3Tex(256,256,(g,W,H)=>{g.fillStyle='#5a1420';g.fillRect(0,0,W,H);g.strokeStyle='#8a2a3a';g.lineWidth=3;for(let i=0;i<8;i++)for(let j=0;j<8;j++){g.strokeRect(i*32+6,j*32+6,20,20);}g.fillStyle='#c9a24a';for(let i=0;i<8;i++)for(let j=0;j<8;j++)g.fillRect(i*32+14,j*32+14,4,4);}),roughness:1});
    carpet.map.wrapS=carpet.map.wrapT=THREE.RepeatWrapping;carpet.map.repeat.set(5,6);
    const fl=new THREE.Mesh(new THREE.PlaneGeometry(18,22),carpet);fl.rotation.x=-Math.PI/2;fl.position.set(0,0,-5);sc.add(fl);
    const wm=M('#3a1620',{roughness:.7,metalness:.2});es3Add(sc,es3B(18,4.6,.3),wm,0,2.3,-16);es3Add(sc,es3B(18,4.6,.3),wm,0,2.3,6);es3Add(sc,es3B(.3,4.6,22),wm,-9,2.3,-5);es3Add(sc,es3B(.3,4.6,22),wm,9,2.3,-5);
    const ce=new THREE.Mesh(new THREE.PlaneGeometry(18,22),M('#1a0c10',{roughness:.9}));ce.rotation.x=Math.PI/2;ce.position.set(0,4.6,-5);sc.add(ce);
    for(const [lx,lz] of [[-4,-2],[4,-2],[-4,-9],[4,-9],[0,-5.5],[0,1]]){const l=new THREE.PointLight(0xffc27a,2.4,13,1.4);l.position.set(lx,4,lz);sc.add(l);es3Add(sc,new THREE.CylinderGeometry(.5,.7,.15,18),new THREE.MeshBasicMaterial({color:'#ffd9a0'}),lx,4.5,lz);}
    const bn=es3Label(TX('CASINO «FORTUNA» · '+SYS[S.loc].n.toUpperCase(),'CASINO “FORTUNA” · '+SYS[S.loc].n.toUpperCase(),'CASINO „FORTUNA“ · '+SYS[S.loc].n.toUpperCase()),'#ffd23d',7,.85);bn.position.set(0,3.6,-15.8);sc.add(bn);
    const felt=M('#0f6a3a',{roughness:.95}),wood=M('#4a2a18',{roughness:.5,metalness:.1}),gold=M('#c9a24a',{roughness:.3,metalness:.8});
    const stool=(x,z)=>{const sm=M('#2a1a14',{roughness:.6,metalness:.2}),rd=M('#8a1a2a',{roughness:.7});es3Add(sc,new THREE.CylinderGeometry(.24,.24,.09,18),rd,x,.46,z);es3Add(sc,new THREE.CylinderGeometry(.04,.04,.4,8),sm,x,.24,z);es3Add(sc,new THREE.CylinderGeometry(.22,.24,.03,18),sm,x,.02,z);};
    [[-5.1,-3.7],[-4.2,-3.7],[-3.3,-3.7],[3.4,-3.7],[4.3,-3.7],[-1.9,-10.5],[1.9,-10.5],[0,-12.4]].forEach(([x,z])=>stool(x,z));
    /* blackjack */
    if(!es3Set(sc,'blackjack',-4.2,-5.1,0,3.3,'w')){es3Add(sc,es3B(3.0,.9,1.4),wood,-4.2,.45,-5);es3Add(sc,es3B(3.1,.06,1.5),felt,-4.2,.93,-5);es3Add(sc,es3B(3.2,.04,.1),gold,-4.2,.97,-4.2);}
    es3Npc(sc,'#222',-4.2,-6.0,0,{model:'empleada',tint:'#ffffff'});
    [-5.1,-4.2,-3.3].forEach((px,i)=>es3Npc(sc,'#445',px,-3.7,Math.PI,{sit:true,model:['veterano','postora','postorr'][i],anim:'sit',tint:'#ffffff'}));
    es3Hot('bj',TX('Blackjack','Blackjack','Blackjack'),[-4.2,1.1,-5],[3.2,1.6,1.8],[-4.2,-1.6],[-4.2,1.0,-5]);
    /* ruleta */
    const rt=es3Set(sc,'ruleta',4.2,-5,Math.PI,3.7,'w');if(!rt){es3Add(sc,es3B(3.0,.9,1.4),wood,4.2,.45,-5);es3Add(sc,es3B(3.1,.06,1.5),felt,4.2,.93,-5);}
    const wh=new THREE.Group();wh.position.set(rt?5.38:5.2,rt?.95:.98,-5);if(rt)wh.scale.setScalar(.7);const rim=new THREE.Mesh(new THREE.CylinderGeometry(.62,.66,.1,32),M('#2a1a10',{roughness:.4,metalness:.4}));wh.add(rim);
    const disc=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,.06,37),M('#ffffff',{map:br3Tex(256,256,(g,W,H)=>{g.translate(W/2,H/2);for(let i=0;i<37;i++){g.rotate(Math.PI*2/37);g.fillStyle=i===0?'#168a3a':i%2?'#b3202a':'#14141a';g.beginPath();g.moveTo(0,0);g.arc(0,0,W/2,0,Math.PI*2/37);g.fill();}g.setTransform(1,0,0,1,0,0);g.fillStyle='#c9a24a';g.beginPath();g.arc(W/2,H/2,22,0,7);g.fill();}),roughness:.4,metalness:.3}));disc.position.y=.06;wh.add(disc);
    const ball=new THREE.Mesh(new THREE.SphereGeometry(.03,10,10),new THREE.MeshBasicMaterial({color:'#fff'}));ball.position.set(.4,.12,0);wh.add(ball);sc.add(wh);ES.wheel=wh;ES.ball=ball;
    es3Npc(sc,'#222',4.0,-6.0,0,{model:'subastador',tint:'#ffffff'});
    [3.4,4.3].forEach((px,i)=>es3Npc(sc,'#445',px,-3.7,Math.PI,{sit:true,model:['postorp','veterano'][i],anim:'sit',tint:'#ffffff'}));
    es3Hot('rul',TX('Ruleta','Roulette','Roulette'),[4.2,1.1,-5],[3.2,1.6,1.8],[4.2,-1.6],[4.4,1.0,-5]);
    /* póker redondo */
    if(!es3Set(sc,'poker',0,-10.5,0,3.0,'w')){es3Add(sc,new THREE.CylinderGeometry(1.7,1.7,.9,28),wood,0,.45,-10.5);es3Add(sc,new THREE.CylinderGeometry(1.6,1.6,.05,28),felt,0,.93,-10.5);}
    [[-1.9,-10.5,Math.PI/2,'tecnico'],[1.9,-10.5,-Math.PI/2,'postorr'],[0,-12.4,0,'postora']].forEach(([px,pz,ry,m])=>es3Npc(sc,'#445',px,pz,ry,{sit:true,model:m,anim:'sit',tint:'#ffffff'}));
    es3Hot('pok',TX('Póker','Poker','Poker'),[0,1.1,-10.5],[3.6,1.6,3.6],[0,-6.8],[0,1.0,-10.5]);
    /* tragaperras */
    ES.slots=[];for(let i=0;i<4;i++){const z=-1.5-i*2.1;const sl=es3Set(sc,'tragaperras',8.3,z,-Math.PI/2,2.1,'h');if(!sl)es3Add(sc,es3B(.9,2.1,.9),M('#8a1a2a',{roughness:.4,metalness:.5}),8.3,1.05,z);const sm=new THREE.MeshBasicMaterial({color:'#ffd23d'});sm.userData={i};es3Add(sc,es3B(.05,sl?.16:.7,sl?.8:.7),sm,sl?7.68:7.85,sl?2.2:1.5,z);ES.slots.push(sm);if(!sl)es3Add(sc,es3B(.5,.1,.5),gold,7.8,.95,z);}
    es3Hot('slot',TX('Tragaperras','Slot machines','Spielautomaten'),[8.0,1.2,-5],[1.6,2.4,9],[5.4,-4.5],[8.0,1.4,-5]);
    /* caja y seguridad */
    es3Add(sc,es3B(.6,2.4,3.4),M('#3a2a1a',{roughness:.6}),-8.5,1.2,-10.5);es3Add(sc,es3B(.05,1.0,3.0),new THREE.MeshStandardMaterial({color:'#9fd8ff',transparent:true,opacity:.35}),-8.15,1.5,-10.5);es3Npc(sc,'#222',-8.8,-10.5,-Math.PI/2*-1,{model:'inspectora',tint:'#ffffff'});
    es3Hot('cash',TX('Caja de fichas','Chip cage','Chipkasse'),[-8.2,1.3,-10.5],[1.2,2.2,3.4],[-5.6,-10.5],[-8.2,1.4,-10.5]);
    es3Npc(sc,'#222',-1.6,3.2,Math.PI,{model:'guardiad',tint:'#ffffff'});es3Npc(sc,'#222',1.6,3.2,Math.PI,{model:'guardiai',tint:'#ffffff'});es3Npc(sc,'#222',-1.8,-1.2,Math.PI*.5,{model:'tecnico',tint:'#ffffff'});
    ES.roam=[];const wp=[[-1,-1,0],[1,-3,0],[0,-7,0],[-6,-2,0],[6,-1.5,0],[-1.2,-8,0]];
    es3Roamer(es3Npc(sc,'#a55',2.4,-1.5,0,{anim:'stand',model:'civil'}),wp,{delay:2,crouch:0});es3Roamer(es3Npc(sc,'#55a',-2.4,-1.5,0,{anim:'stand',model:'mercader'}),wp,{delay:8,crouch:0});
    for(const id in ES.hs){const h=ES.hs[id];h.my=h.mk.position.y;}
    ES.tick=t=>{if(ES.spin){const s=ES.spin,k=Math.min(1,(performance.now()-s.t0)/s.dur),ease=1-Math.pow(1-k,3);ES.wheel.rotation.y=s.from+(s.to-s.from)*ease;ES.ball.position.set(Math.cos(-t*14)*(.42-.1*ease),.12,Math.sin(-t*14)*(.42-.1*ease));if(k>=1)ES.spin=null;}
      ES.slots.forEach((m,i)=>{m.color.setHSL((t*.6+i*.2)%1,1,.55);});};
  },
  phase(i){ES.ph=0;ENC.i=0;const D=csD();ES.cx=0;ES.cz=3.2;ES.focus=[0,1.3,-8];es3On(['bj','rul','pok','slot','cash']);
    es3Obj(TX('Casino «Fortuna»','Casino “Fortuna”','Casino „Fortuna“'),TX('Pasea por la sala y elige mesa. Cambia dinero por fichas en la caja.','Walk the floor and pick a table. Change money for chips at the cage.','Geh durch den Saal und wähle einen Tisch. Tausche Geld an der Kasse in Chips.'));
    ES_SC.casino.back();},
  back(){const D=csD();D.g='cash0';csRender();},
  refresh(){csRender();},
  hot(id){const D=csD();D.g=id;D.to.forEach(clearTimeout);D.to=[];csRender();}
};
function csRender(){
  const D=csD();if(!D)return;const g=D.g;
  if(g==='bj')return csBjPanel(D);if(g==='rul')return csRulPanel(D);if(g==='pok')return csPkPanel(D);if(g==='slot')return csSlPanel(D);
  const opts=[20000,60000,150000,400000].filter(v=>v<=S.cb);
  es3Panel(`${csHead(D,TX('Caja de fichas','Chip cage','Chipkasse'))}<p class="sub">${TX('Tu cuenta: ','Your funds: ','Dein Konto: ')}<b>${mgMoney(S.cb)}</b>. ${TX('Las fichas que no gastes se devuelven a tu cuenta al salir.','Chips you do not spend go back to your account when you leave.','Nicht verspielte Chips gehen beim Verlassen aufs Konto zurück.')}</p>
  <div class="cs-opts">${opts.length?opts.map(v=>`<button class="btn" data-act="csbuy" data-v="${v}">${TX('Comprar fichas','Buy chips','Chips kaufen')} · ${mgMoney(v)}</button>`).join(''):`<p class="bad">${TX('No tienes fondos para jugar.','You cannot afford to play.','Du kannst dir kein Spiel leisten.')}</p>`}</div>
  <div class="btns last"><button class="btn" data-act="csout">${TX('Cambiar fichas y salir','Cash out and leave','Auszahlen und gehen')}</button></div>`);
}
/* ---- blackjack completo: pedir, plantarse, doblar, dividir (hasta 4 manos), seguro y rendición ---- */
function csBjDeal(D){return D.bj.shoe.length<60?(D.bj.shoe=csShoe(6),D.rc=0,D.seen=0):0;}
function csBjDraw(D){csBjDeal(D);const c=D.bj.shoe.pop();D.rc+=csHiLo(c);D.seen++;return c;}
const csBjCan=(D,b)=>{const h=b.hands[b.cur];if(!h||b.ph!=='play')return {};const two=h.c.length===2,sameV=two&&(h.c[0].r>10?10:h.c[0].r===14?11:h.c[0].r)===(h.c[1].r>10?10:h.c[1].r===14?11:h.c[1].r);
  return {dbl:two&&D.chips>=h.bet&&!h.noHit,spl:two&&sameV&&b.hands.length<4&&D.chips>=h.bet,sur:two&&b.hands.length===1&&!h.fromSplit,hit:!h.noHit};};
function csBjPanel(D){
  const b=D.bj||(D.bj={shoe:csShoe(6),ph:'bet',hands:[],cur:0,d:[],msg:'',ins:0}),a=es3Actor(),lvl=skillLevel(a,'tac');
  const hint=D.count?`<div class="cs-count">${TX('Conteo Hi-Lo','Hi-Lo count','Hi-Lo-Zählung')}: <b>${D.cr==null?'?':(D.cr>0?'+':'')+D.cr.toFixed(1)}</b> <span class="sub">${D.crOk?TX('fiable','reliable','verlässlich'):TX('dudoso','doubtful','zweifelhaft')}</span></div><div class="sub">${TX('Atención del jefe de sala','Pit boss attention','Aufmerksamkeit des Saalchefs')}</div><div class="mg-time"><i style="width:${Math.min(100,D.heat)}%;background:${D.heat>70?'#c2453a':'#d9a53a'}"></i></div>`:'';
  let body='';
  if(b.ph==='bet'){body=`${csBetUI(D)}<div class="btns"><button class="btn pri" data-act="csbj" data-m="deal" ${D.chips<D.minB?'disabled':''}>${TX('Repartir','Deal','Geben')}</button>${lvl>=1?`<button class="btn ${D.count?'on':''}" data-act="csbj" data-m="cnt">${TX('Contar cartas','Count cards','Karten zählen')}: ${D.count?'ON':'OFF'}</button>`:''}</div>${b.msg?`<p class="${b.win?'ok':b.win===false?'bad':''}">${esc(b.msg).replace(/\n/g,'<br>')}</p>`:''}`;}
  else{const open=b.ph==='play'||b.ph==='ins',dv=csBjVal(b.d);
    const hs=b.hands.map((h,i)=>{const v=csBjVal(h.c);return `<div class="cs-hand ${open&&i===b.cur&&b.ph==='play'?'cur':''}"><span class="sub">${b.hands.length>1?TX('Mano ','Hand ','Hand ')+(i+1)+' · ':TX('Tú · ','You · ','Du · ')}${v.v}${v.soft?' (soft)':''} · ${mgMoney(h.bet)}${h.res?' · '+esc(h.res):''}</span><div>${h.c.map(c=>csCard(c)).join('')}</div></div>`;}).join('');
    body=`<div class="cs-hand"><span class="sub">${TX('Crupier','Dealer','Dealer')}${open?'':' · '+dv.v}</span><div>${b.d.map((c,i)=>csCard(c,open&&i===1)).join('')}</div></div>${hs}`;
    if(b.ph==='ins')body+=`<p class="sub">${TX('El crupier enseña un as. ¿Seguro por ','Dealer shows an ace. Insurance for ','Der Dealer zeigt ein Ass. Versicherung für ')+mgMoney(Math.round(b.hands[0].bet/2))}? ${TX('Paga 2:1 si tiene blackjack.','Pays 2:1 if he has blackjack.','Zahlt 2:1, wenn er Blackjack hat.')}</p><div class="btns"><button class="btn pri" data-act="csbj" data-m="ins1" ${D.chips<Math.round(b.hands[0].bet/2)?'disabled':''}>${TX('Asegurar','Insure','Versichern')}</button><button class="btn" data-act="csbj" data-m="ins0">${TX('Sin seguro','No insurance','Keine Versicherung')}</button></div>`;
    else if(b.ph==='play'){const c=csBjCan(D,b);body+=`<div class="btns"><button class="btn pri" data-act="csbj" data-m="hit" ${c.hit?'':'disabled'}>${TX('Pedir','Hit','Karte')}</button><button class="btn" data-act="csbj" data-m="stand">${TX('Plantarse','Stand','Halten')}</button><button class="btn" data-act="csbj" data-m="dbl" ${c.dbl?'':'disabled'}>${TX('Doblar','Double','Verdoppeln')}</button><button class="btn" data-act="csbj" data-m="spl" ${c.spl?'':'disabled'}>${TX('Dividir','Split','Teilen')}</button><button class="btn" data-act="csbj" data-m="sur" ${c.sur?'':'disabled'}>${TX('Rendirse','Surrender','Aufgeben')}</button></div>`;}
    else body+=`<p class="${b.win?'ok':b.win===false?'bad':''}">${esc(b.msg).replace(/\n/g,'<br>')}</p><div class="btns"><button class="btn pri" data-act="csbj" data-m="again">${TX('Otra mano','Next hand','Nächste Hand')}</button></div>`;}
  es3Panel(`${csHead(D,'Blackjack')}<p class="sub">${TX('Blackjack 3:2 · el crupier se planta con 17 · doblar, dividir (hasta 4 manos), seguro 2:1 y rendición (recuperas la mitad).','Blackjack 3:2 · dealer stands on 17 · double, split (up to 4 hands), insurance 2:1 and surrender (half back).','Blackjack 3:2 · Dealer steht bei 17 · Verdoppeln, Teilen (bis 4 Hände), Versicherung 2:1 und Aufgeben (halber Einsatz zurück).')}</p>${body}${hint}<div class="btns last"><button class="btn" data-act="csout" ${b.ph==='play'||b.ph==='ins'?'disabled':''}>${TX('Salir','Leave','Gehen')}</button></div>`);
}
function csBjAct(m){
  const D=csD(),b=D.bj;if(!D||!b)return;
  if(m==='cnt'){D.count=!D.count;if(D.count)csBjCount(D);return csBjPanel(D);}
  if(m==='again'){b.ph='bet';b.msg='';return csBjPanel(D);}
  if(m==='deal'){csClamp(D);if(D.chips<D.bet||D.bet<D.minB)return;D.chips-=D.bet;b.hands=[{c:[csBjDraw(D),csBjDraw(D)],bet:D.bet}];b.d=[csBjDraw(D),csBjDraw(D)];b.cur=0;b.ins=0;b.insFail=0;
    if(D.count){csBjHeat(D,D.bet);if(D.heat>=100)return csLeave(true);}else D.heat=Math.max(0,D.heat-4);
    if(b.d[0].r===14){b.ph='ins';return csBjPanel(D);}
    return csBjPeek(D);}
  if(m==='ins1'||m==='ins0'){if(b.ph!=='ins')return;if(m==='ins1'){const c=Math.round(b.hands[0].bet/2);if(D.chips<c)return;D.chips-=c;b.ins=c;}return csBjPeek(D);}
  if(b.ph!=='play')return;const h=b.hands[b.cur],c=csBjCan(D,b);
  if(m==='hit'&&c.hit){h.c.push(csBjDraw(D));if(csBjVal(h.c).v>=21)return csBjNext(D);return csBjPanel(D);}
  if(m==='stand')return csBjNext(D);
  if(m==='dbl'&&c.dbl){D.chips-=h.bet;h.bet*=2;h.c.push(csBjDraw(D));return csBjNext(D);}
  if(m==='spl'&&c.spl){D.chips-=h.bet;const second={c:[h.c.pop()],bet:h.bet,fromSplit:1},aces=h.c[0].r===14;h.fromSplit=1;h.c.push(csBjDraw(D));second.c.push(csBjDraw(D));b.hands.splice(b.cur+1,0,second);if(aces){h.noHit=1;second.noHit=1;}if(aces||csBjVal(h.c).v===21)return csBjNext(D);return csBjPanel(D);}
  if(m==='sur'&&c.sur){h.sur=1;return csBjEnd(D);}
}
/* el crupier mira la carta tapada si enseña as o diez */
function csBjPeek(D){
  const b=D.bj,up=b.d[0].r,tenish=up>=10,bjD=csBjVal(b.d).v===21&&b.d.length===2;
  if(up===14||tenish){if(bjD){b.dealerBJ=1;return csBjEnd(D);}}
  b.dealerBJ=0;if(b.ins){b.insFail=1;}
  const h=b.hands[0];if(csBjVal(h.c).v===21){h.nat=1;return csBjEnd(D);}
  b.ph='play';return csBjPanel(D);
}
function csBjNext(D){const b=D.bj;b.cur++;while(b.cur<b.hands.length&&(csBjVal(b.hands[b.cur].c).v>=21||b.hands[b.cur].noHit&&b.hands[b.cur].c.length>=2)){b.cur++;}
  if(b.cur>=b.hands.length)return csBjEnd(D);return csBjPanel(D);}
function csBjCount(D){const a=es3Actor(),lvl=skillLevel(a,'tac'),b=D.bj,left=Math.max(1,b.shoe.length/52),tc=D.rc/left,ok=es3Roll('tac',Math.max(-2,1-lvl),a).ok;D.crOk=ok;D.cr=ok?tc:tc+(Math.random()*4-2);}
function csBjHeat(D,bet){csBjCount(D);const tc=D.rc/Math.max(1,D.bj.shoe.length/52);D.heat+=(bet>=D.minB*4&&tc>=2)?24:6;if(Math.random()<.15)D.heat=Math.max(0,D.heat-6);}
function csBjEnd(D){
  const b=D.bj,L=[];let net=0,dealerNeeded=b.hands.some(h=>!h.sur&&!h.nat&&csBjVal(h.c).v<=21);
  if(b.dealerBJ)dealerNeeded=false;else if(dealerNeeded)while(csBjVal(b.d).v<17)b.d.push(csBjDraw(D));
  const dv=csBjVal(b.d).v,dbj=b.dealerBJ||(b.d.length===2&&dv===21);
  if(b.ins){if(dbj){D.chips+=b.ins*3;net+=b.ins*2;L.push(TX('El seguro cobra: +'+mgMoney(b.ins*2)+'.','Insurance pays: +'+mgMoney(b.ins*2)+'.','Versicherung zahlt: +'+mgMoney(b.ins*2)+'.'));}else{net-=b.ins;L.push(TX('Pierdes el seguro ('+mgMoney(b.ins)+').','You lose the insurance ('+mgMoney(b.ins)+').','Versicherung verloren ('+mgMoney(b.ins)+').'));}}
  b.hands.forEach((h,i)=>{const v=csBjVal(h.c).v;let pay=0,t;
    if(h.sur){pay=Math.round(h.bet/2);t=TX('rendida','surrendered','aufgegeben');}
    else if(v>21)t=TX('te pasas','bust','überkauft');
    else if(h.nat&&!dbj){pay=Math.round(h.bet*2.5);t=TX('blackjack 3:2','blackjack 3:2','Blackjack 3:2');}
    else if(dbj){if(h.nat){pay=h.bet;t=TX('empate con su blackjack','push vs his blackjack','Push gegen sein Blackjack');}else t=TX('el crupier tiene blackjack','dealer blackjack','Dealer-Blackjack');}
    else if(dv>21){pay=h.bet*2;t=TX('el crupier se pasa','dealer busts','Dealer überkauft');}
    else if(v>dv){pay=h.bet*2;t=TX('ganas '+v+' a '+dv,'win '+v+' to '+dv,'Sieg '+v+' zu '+dv);}
    else if(v===dv){pay=h.bet;t=TX('empate','push','Unentschieden');}
    else t=TX('pierdes '+v+' a '+dv,'lose '+v+' to '+dv,'Niederlage '+v+' zu '+dv);
    D.chips+=pay;net+=pay-h.bet;h.res=t;L.push((b.hands.length>1?TX('Mano ','Hand ','Hand ')+(i+1)+': ':'')+t+(pay-h.bet>0?' +'+mgMoney(pay-h.bet):pay-h.bet<0?' −'+mgMoney(h.bet-pay):''));});
  b.ph='end';b.win=net>0?true:net<0?false:null;b.msg=L.join('\n');if(D.count)csBjCount(D);csBjPanel(D);
}
/* ---- ruleta ---- */
function csRulPanel(D){
  const sel=D.rb||(D.rb={t:'red',v:7}),T=[['red',TX('Rojo','Red','Rot')],['black',TX('Negro','Black','Schwarz')],['even',TX('Par','Even','Gerade')],['odd',TX('Impar','Odd','Ungerade')],['low','1–18'],['high','19–36'],['d1',TX('1ª docena','1st dozen','1. Dutzend')],['d2',TX('2ª docena','2nd dozen','2. Dutzend')],['d3',TX('3ª docena','3rd dozen','3. Dutzend')],['n',TX('Pleno','Straight up','Plein')]];
  const a=es3Actor(),hist=D.hist.slice(-14).reverse();
  es3Panel(`${csHead(D,TX('Ruleta europea','European roulette','Europäisches Roulette'))}<p class="sub">${TX('Un solo cero. Pagos: simples 1:1, docenas 2:1, pleno 35:1.','Single zero. Pays 1:1 even-money, dozens 2:1, straight 35:1.','Eine Null. Zahlt 1:1, Dutzende 2:1, Plein 35:1.')}</p>
  <div class="cs-opts">${T.map(([k,n])=>`<button class="btn sm ${sel.t===k?'on':''}" data-act="csrt" data-t="${k}">${n}</button>`).join('')}</div>
  ${sel.t==='n'?`<label class="l">${TX('Número','Number','Zahl')} <select data-act="csrn" data-chg="1">${CS_WHEEL.slice().sort((x,y)=>x-y).map(n=>`<option ${n===sel.v?'selected':''}>${n}</option>`).join('')}</select></label>`:''}
  ${csBetUI(D)}<div class="btns"><button class="btn pri" data-act="csspin" ${D.spin||D.rbusy||D.chips<D.minB?'disabled':''}>${TX('Girar','Spin','Drehen')}</button><button class="btn" data-act="csobs">${TX('Observar la rueda','Study the wheel','Rad beobachten')} · ${SKL.apr[0]} ${Math.round(rpgCheck(a,'apr',0).p*100)} %</button></div>
  ${D.obs?`<p class="sub">${esc(D.obs)}</p>`:''}${D.rmsg?`<p class="${D.rwin?'ok':'bad'}">${esc(D.rmsg)}</p>`:''}
  <div class="cs-hist">${hist.map(n=>`<span class="rn ${csCol(n)}">${n}</span>`).join('')}</div><div class="btns last"><button class="btn" data-act="csout">${TX('Salir','Leave','Gehen')}</button></div>`);
}
function csRulSpin(){
  const D=csD(),sel=D.rb;csClamp(D);if(D.rbusy||D.chips<D.bet||D.bet<D.minB)return;D.rbusy=true;D.chips-=D.bet;const bet=D.bet,n=csSpin(D.bias),idx=CS_WHEEL.indexOf(n);
  ES.spin={t0:performance.now(),dur:2600,from:ES.wheel.rotation.y,to:ES.wheel.rotation.y+Math.PI*2*5+idx/37*Math.PI*2};D.rmsg=TX('La bola gira…','The ball spins…','Die Kugel rollt…');csRulPanel(D);
  csTime(()=>{D.rbusy=false;D.hist.push(n);const m=csRulPay({t:sel.t,v:sel.v},n),pay=bet*m;D.chips+=pay;D.rwin=pay>0;
    D.rmsg=TX('Sale el '+n+' ('+(csCol(n)==='r'?'rojo':csCol(n)==='b'?'negro':'verde')+'). ','It lands on '+n+'. ','Es fällt die '+n+'. ')+(pay>0?TX('Ganas '+mgMoney(pay-bet)+'.','You win '+mgMoney(pay-bet)+'.','Gewinn '+mgMoney(pay-bet)+'.'):TX('Pierdes la apuesta.','You lose the bet.','Einsatz verloren.'));csRulPanel(D);},2750);
}
function csRulObserve(){
  const D=csD(),a=es3Actor();if(D.hist.length<10){D.obs=TX('Necesitas ver al menos 10 tiradas para notar algo.','You need to see at least 10 spins to notice anything.','Du brauchst mindestens 10 Spins, um etwas zu bemerken.');return csRulPanel(D);}
  const ok=es3Roll('apr',0,a).ok,sec=(i,l)=>l.map(k=>CS_WHEEL[(i+k)%37]).join(', ');let t;
  if(D.bias&&ok)t=TX('Hay un sector que sale demasiado: '+sec(D.bias.s,[0,1,2,3,4])+'. La rueda está inclinada.','One sector comes up too often: '+sec(D.bias.s,[0,1,2,3,4])+'. The wheel is tilted.','Ein Sektor kommt zu oft: '+sec(D.bias.s,[0,1,2,3,4])+'. Das Rad ist schief.');
  else if(!D.bias&&!ok&&Math.random()<.3){const s=Math.floor(Math.random()*37);t=TX('Te parece ver un sector caliente: '+sec(s,[0,1,2,3,4])+'… (¿o es azar?)','You think you see a hot sector: '+sec(s,[0,1,2,3,4])+'… (or is it chance?)','Du glaubst einen heißen Sektor zu sehen: '+sec(s,[0,1,2,3,4])+'… (oder Zufall?)');}
  else t=TX('No notas nada raro en la rueda.','You notice nothing odd about the wheel.','Du bemerkst nichts Ungewöhnliches am Rad.');
  D.obs=t;csRulPanel(D);
}
/* ---- póker de cinco cartas ---- */
const CS_RIV=[['Tío Bao','😏'],['Madame Voss','🧐'],['Okonkwo','😶']];
function csPkPanel(D){
  const p=D.pk,a=es3Actor();let body;
  if(!p||p.ph==='end'||p.ph==='fold'){body=`${csBetUI(D)}<p class="sub">${TX('La apuesta es el ante de cada mano. Habrá dos rondas de apuestas (×2 y ×3 del ante).','The bet is each hand’s ante. Two betting rounds follow (×2 and ×3 of the ante).','Der Einsatz ist das Ante. Es folgen zwei Wettrunden (×2 und ×3 des Antes).')}</p>
    ${p?`<p class="${p.win?'ok':p.win===false?'bad':''}">${esc(p.msg)}</p><div class="cs-hand"><span class="sub">${TX('Tu mano','Your hand','Deine Hand')}</span><div>${p.you.map(c=>csCard(c)).join('')}</div></div>${p.riv.map((r,i)=>`<div class="cs-hand"><span class="sub">${CS_RIV[i][0]}${p.out[i]?' ('+TX('se retiró','folded','gepasst')+')':''}</span><div>${r.map(c=>csCard(c,p.out[i]&&!p.show)).join('')}</div></div>`).join('')}`:''}
    <div class="btns"><button class="btn pri" data-act="cspk" data-m="deal" ${D.chips<D.bet*6?'disabled':''}>${TX('Repartir','Deal','Geben')}</button></div>${D.chips<D.bet*6?`<p class="sub">${TX('Necesitas fichas para cubrir las apuestas (6× el ante).','You need chips to cover the bets (6× the ante).','Du brauchst Chips für die Wetten (6× Ante).')}</p>`:''}`;}
  else{const bet=p.ph==='bet1'||p.ph==='bet2',draw=p.ph==='draw';
    body=`<div class="cs-pot">${TX('Bote','Pot','Pot')}: <b>${mgMoney(p.pot)}</b></div>${p.tells.map(t=>`<div class="sub">${esc(t)}</div>`).join('')}<div class="cs-hand"><span class="sub">${TX('Tu mano','Your hand','Deine Hand')}</span><div>${p.you.map((c,i)=>`<span class="pk-c ${p.hold[i]===false?'dis':''}" ${draw?`data-act="cspk" data-m="tg" data-i="${i}"`:''}>${csCard(c)}</span>`).join('')}</div></div>`+
    (draw?`<p class="sub">${TX('Toca las cartas que quieras descartar y confirma.','Tap the cards you want to discard, then confirm.','Tippe die abzulegenden Karten an und bestätige.')}</p><div class="btns"><button class="btn pri" data-act="cspk" data-m="draw">${TX('Cambiar cartas','Draw','Karten tauschen')}</button></div>`:
    `<div class="btns"><button class="btn pri" data-act="cspk" data-m="bet" ${D.chips<p.u*(p.ph==='bet1'?2:3)?'disabled':''}>${TX('Apostar','Bet','Setzen')} ${mgMoney(p.u*(p.ph==='bet1'?2:3))}</button><button class="btn" data-act="cspk" data-m="chk">${TX('Pasar','Check','Passen')}</button><button class="btn" data-act="cspk" data-m="fold">${TX('Retirarse','Fold','Aussteigen')}</button></div>`);}
  es3Panel(`${csHead(D,TX('Póker · cartas cerradas','Five-card draw poker','Five-Card-Draw-Poker'))}${body}<div class="btns last"><button class="btn" data-act="csout">${TX('Salir','Leave','Gehen')}</button></div>`);
}
function csPkStrong(h,i){const e=csPkEval(h);return e[0]>=1&&(e[0]>=2||e[2]>=10);}
function csPkRivBet(p,round){let n=0;p.riv.forEach((h,i)=>{if(p.out[i])return;const e=csPkEval(h),str=e[0]*4+(e[2]||2)/4,bluff=p.bl[i];const call=str>=(round===1?3.6:4.4)||Math.random()<bluff*.7;if(call){p.pot+=p.u*(round===1?2:3);n++;}else p.out[i]=true;});return n;}
function csPkAct(m,d){
  const D=csD();if(!D)return;let p=D.pk;
  if(m==='deal'){csClamp(D);p=D.pk={u:D.bet,ph:'bet1',deck:csShoe(1),pot:0,you:[],riv:[[],[],[]],out:[false,false,false],bl:CS_RIV.map(()=>Math.random()<.5?.55:.15),hold:[],tells:[]};
    if(D.chips<p.u*6)return csPkPanel(D);D.chips-=p.u;p.pot=p.u*4;for(let i=0;i<5;i++){p.you.push(p.deck.pop());p.riv.forEach(h=>h.push(p.deck.pop()));}
    const a=es3Actor(),ok=es3Roll('cal',0,a).ok;p.tells=p.riv.map((h,i)=>{const strong=csPkStrong(h),said=ok?strong:Math.random()<.5;return CS_RIV[i][1]+' '+CS_RIV[i][0]+': '+(said?TX('parece tranquilo, con mano sólida','looks calm, solid hand','wirkt ruhig, solide Hand'):TX('se frota la nuca, quizá farolea','rubs his neck, maybe bluffing','reibt sich den Nacken, blufft vielleicht'))+(ok?'':' ?');});return csPkPanel(D);}
  if(!p)return;
  if(m==='tg'&&p.ph==='draw'){p.hold[+d.i]=p.hold[+d.i]===false?true:false;return csPkPanel(D);}
  if(m==='fold'){p.ph='fold';p.msg=TX('Te retiras y pierdes lo apostado.','You fold and lose what you put in.','Du passt und verlierst deinen Einsatz.');p.win=false;p.show=false;return csPkPanel(D);}
  if(m==='chk'||m==='bet'){const round=p.ph==='bet1'?1:2;if(m==='bet'){const c=p.u*(round===1?2:3);if(D.chips<c)return;D.chips-=c;p.pot+=c;csPkRivBet(p,round);}else if(round===1)p.riv.forEach((h,i)=>{});
    if(round===1){p.ph='draw';p.hold=p.you.map(()=>true);}else return csPkShow(D);return csPkPanel(D);}
  if(m==='draw'){p.you=p.you.map((c,i)=>p.hold[i]===false?p.deck.pop():c);
    p.riv=p.riv.map((h,i)=>{if(p.out[i])return h;const e=csPkEval(h);if(e[0]>=4)return h;const cnt={};h.forEach(c=>cnt[c.r]=(cnt[c.r]||0)+1);return h.map(c=>cnt[c.r]>1||(e[0]===0&&c.r>=13)?c:p.deck.pop());});
    p.ph='bet2';p.hold=[];return csPkPanel(D);}
}
function csPkShow(D){
  const p=D.pk;let best=csPkEval(p.you),w=-1,tie=false;p.riv.forEach((h,i)=>{if(p.out[i])return;const e=csPkEval(h),c=csPkCmp(e,best);if(c>0){best=e;w=i;tie=false;}});
  const rake=Math.round(p.pot*.05);p.show=true;
  if(w<0){const pay=p.pot-rake;D.chips+=pay;p.win=true;p.msg=TX('Ganas el bote con '+csPkName(csPkEval(p.you)[0])+': +'+mgMoney(pay)+' (la casa se queda '+mgMoney(rake)+').','You win the pot with '+csPkName(csPkEval(p.you)[0])+': +'+mgMoney(pay)+' (house rake '+mgMoney(rake)+').','Du gewinnst den Pot mit '+csPkName(csPkEval(p.you)[0])+': +'+mgMoney(pay)+' (Rake '+mgMoney(rake)+').');}
  else{p.win=false;p.msg=TX(CS_RIV[w][0]+' gana con '+csPkName(best[0])+'.',CS_RIV[w][0]+' wins with '+csPkName(best[0])+'.',CS_RIV[w][0]+' gewinnt mit '+csPkName(best[0])+'.');}
  p.ph='end';csPkPanel(D);
}
const csPkName=c=>[TX('carta alta','high card','Höchste Karte'),TX('pareja','a pair','ein Paar'),TX('doble pareja','two pair','zwei Paare'),TX('trío','three of a kind','Drilling'),TX('escalera','a straight','Straße'),TX('color','a flush','Flush'),TX('full','a full house','Full House'),TX('póker','four of a kind','Vierling'),TX('escalera de color','a straight flush','Straight Flush')][c];
/* ---- tragaperras ---- */
function csSlPanel(D){
  const s=D.sl;
  es3Panel(`${csHead(D,TX('Tragaperras','Slot machine','Spielautomat'))}<div class="cs-reels">${(s?s.r:[0,0,0]).map(i=>`<span class="reel">${CS_SYM[i]}</span>`).join('')}</div>${csBetUI(D)}<div class="btns"><button class="btn pri" data-act="cssl" ${D.slbusy||D.chips<D.minB?'disabled':''}>${TX('Tirar de la palanca','Pull the lever','Hebel ziehen')}</button></div>
  ${s&&s.msg?`<p class="${s.win?'ok':'bad'}">${esc(s.msg)}</p>`:''}<p class="sub">${TX('Tres iguales pagan: 🍒×8 🍋×12 🔔×20 ⭐×40 7️⃣×100 💎×250; dos 🍒 devuelven la apuesta. Retorno teórico ~'+Math.round(csSlotRTP()*100)+' %.','Three of a kind: 🍒×8 🍋×12 🔔×20 ⭐×40 7️⃣×100 💎×250; two 🍒 return the bet. Theoretical return ~'+Math.round(csSlotRTP()*100)+' %.','Drei gleiche zahlen: 🍒×8 🍋×12 🔔×20 ⭐×40 7️⃣×100 💎×250; zwei 🍒 geben den Einsatz zurück. Theoretische Auszahlung ~'+Math.round(csSlotRTP()*100)+' %.')}</p><div class="btns last"><button class="btn" data-act="csout">${TX('Salir','Leave','Gehen')}</button></div>`);
}
function csSlPull(){
  const D=csD();csClamp(D);if(D.slbusy||D.chips<D.bet||D.bet<D.minB)return;D.slbusy=true;D.chips-=D.bet;const bet=D.bet,r=[csReel(),csReel(),csReel()];D.sl={r:[0,1,2].map(()=>Math.floor(Math.random()*6)),msg:''};
  let k=0;const iv=setInterval(()=>{if(!ES.on||!csD()){clearInterval(iv);return;}D.sl.r=[Math.floor(Math.random()*6),Math.floor(Math.random()*6),Math.floor(Math.random()*6)];csSlPanel(D);if(++k>=7){clearInterval(iv);D.slbusy=false;const m=csSlotPay(r),pay=bet*m;D.chips+=pay;D.sl={r,win:m>1,msg:m>1?TX('¡Premio! Ganas '+mgMoney(pay-bet)+'.','Jackpot! You win '+mgMoney(pay-bet)+'.','Treffer! Gewinn '+mgMoney(pay-bet)+'.'):m===1?TX('Recuperas la apuesta.','Bet returned.','Einsatz zurück.'):TX('Nada esta vez.','Nothing this time.','Diesmal nichts.')};csSlPanel(D);}},110);D.to.push(iv);
}
Object.assign(ACT,{
  csbuy(d){const D=csD(),v=+d.v;if(!D||v>S.cb)return;S.cb-=v;D.chips+=v;D.buy+=v;D.bet=Math.max(D.minB,Math.min(D.maxB,D.bet));save();topBar();csRender();},
  csout(){csLeave(false);},
  csbet(d){const D=csD();if(!D)return;const m=d.m;D.bet=m==='min'?D.minB:m==='half'?Math.round(D.bet/2/500)*500:m==='x2'?D.bet*2:D.maxB;csClamp(D);csRender();},
  csbj(d){csBjAct(d.m);},csrt(d){const D=csD();D.rb=D.rb||{t:'red',v:7};D.rb.t=d.t;csRulPanel(D);},csrn(d,el){const D=csD();D.rb.v=+el.value;},csspin(){csRulSpin();},csobs(){csRulObserve();},
  cspk(d){csPkAct(d.m,d);},cssl(){csSlPull();}
});
