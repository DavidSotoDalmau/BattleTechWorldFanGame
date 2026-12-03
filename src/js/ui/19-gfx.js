/* ================= GFX: texturas procedurales, fondos espaciales y retratos ================= */
/* Todo se dibuja por código (sin imágenes externas): las texturas se pre-renderizan una vez en lienzos ocultos
   y los retratos son SVG generados a partir de una semilla (el nombre), así que cada persona siempre tiene la misma cara. */
const GFX=(()=>{
  const hashStr=s=>{let h=2166136261>>>0;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};
  const rng=seed=>{let a=seed>>>0||1;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};};
  const hex2=c=>{c=String(c).trim();if(c[0]==='#'){if(c.length===4)c='#'+c[1]+c[1]+c[2]+c[2]+c[3]+c[3];return [parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)];}
    const m=c.match(/\d+/g);return m?[+m[0],+m[1],+m[2]]:[128,128,128];};
  const shade=(c,k)=>{const [r,g,b]=hex2(c),f=k<0?0:255,t=Math.abs(k);return `rgb(${Math.round(r+(f-r)*t)},${Math.round(g+(f-g)*t)},${Math.round(b+(f-b)*t)})`;};
  const rgba=(c,a)=>{const [r,g,b]=hex2(c);return `rgba(${r},${g},${b},${a})`;};
  const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);return c;};
  const RES=3;               // resolución de las losetas respecto al tamaño de hexágono (cabe un zoom de 3×)
  const tiles=new Map();
  let thT=0,thV=null;
  const theme=()=>{const n=performance.now();if(thV&&n-thT<300)return thV;thT=n;const cs=getComputedStyle(document.documentElement),g=n2=>cs.getPropertyValue(n2).trim();return (thV={c:g('--tclear'),lw:g('--tlw'),hw:g('--thw'),ro:g('--trough'),wa:g('--twater'),hex:g('--hex')});};
  const hexPath=(c,x,y,s)=>{c.beginPath();for(let i=0;i<6;i++){const a=Math.PI/3*i;c[i?'lineTo':'moveTo'](x+s*Math.cos(a),y+s*Math.sin(a));}c.closePath();};
  const speck=(c,R,w,h,col,n,amin,amax,rmax)=>{for(let i=0;i<n;i++){c.globalAlpha=amin+R()*(amax-amin);c.fillStyle=col;c.beginPath();c.arc(R()*w,R()*h,.4+R()*rmax,0,7);c.fill();}c.globalAlpha=1;};
  function canopy(c,x,y,r,col,R){
    c.fillStyle='rgba(0,0,0,.28)';c.beginPath();c.ellipse(x+r*.25,y+r*.35,r*1.02,r*.82,0,0,7);c.fill();
    const g=c.createRadialGradient(x-r*.35,y-r*.4,r*.1,x,y,r);g.addColorStop(0,shade(col,.38));g.addColorStop(.55,col);g.addColorStop(1,shade(col,-.4));
    c.fillStyle=g;c.beginPath();for(let i=0;i<9;i++){const a=i/9*6.283,rr=r*(.86+R()*.2);c[i?'lineTo':'moveTo'](x+Math.cos(a)*rr,y+Math.sin(a)*rr);}c.closePath();c.fill();
    c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=r*.07;c.stroke();
    c.fillStyle='rgba(255,255,255,.1)';for(let i=0;i<4;i++){c.beginPath();c.arc(x+(R()-.6)*r*.9,y+(R()-.6)*r*.9,r*.12,0,7);c.fill();}
  }
  const PAINT={
    c(c,w,h,s,T,R){ // terreno despejado: césped moteado con matas
      c.fillStyle=T.c;c.fillRect(0,0,w,h);const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(255,255,255,.07)');g.addColorStop(1,'rgba(0,0,0,.1)');c.fillStyle=g;c.fillRect(0,0,w,h);
      speck(c,R,w,h,shade(T.c,.28),160,.05,.16,s*.03);speck(c,R,w,h,shade(T.c,-.3),160,.06,.18,s*.03);
      c.lineCap='round';for(let i=0;i<22;i++){const x=R()*w,y=R()*h,L=s*(.06+R()*.07);c.strokeStyle=R()<.5?shade(T.c,.3):shade(T.c,-.32);c.globalAlpha=.35+R()*.3;c.lineWidth=s*.012;
        for(let k=-1;k<=1;k++){c.beginPath();c.moveTo(x+k*s*.02,y);c.lineTo(x+k*s*.04,y-L);c.stroke();}}
      c.globalAlpha=.55;for(let i=0;i<3;i++){if(R()<.5)continue;c.fillStyle=R()<.5?'#f2e6a6':'#ecd9e8';c.beginPath();c.arc(R()*w,R()*h,s*.012,0,7);c.fill();}c.globalAlpha=1;},
    lw(c,w,h,s,T,R){PAINT.c(c,w,h,s,{...T,c:T.lw},R);const n=3;for(let i=0;i<n;i++){const a=i/n*6.283+R()*.8;canopy(c,w/2+Math.cos(a)*s*.34,h/2+Math.sin(a)*s*.28,s*(.2+R()*.06),shade(T.lw,.12),R);}},
    hw(c,w,h,s,T,R){c.fillStyle=shade(T.hw,-.15);c.fillRect(0,0,w,h);speck(c,R,w,h,'#000',120,.05,.2,s*.03);const n=7;for(let i=0;i<n;i++){const a=i/n*6.283+R()*.6,d=i?s*(.42+R()*.1):0;canopy(c,w/2+Math.cos(a)*d,h/2+Math.sin(a)*d*.82,s*(.25+R()*.07),i%2?T.hw:shade(T.hw,.1),R);}},
    ro(c,w,h,s,T,R){ // terreno accidentado: tierra con rocas
      c.fillStyle=T.ro;c.fillRect(0,0,w,h);speck(c,R,w,h,shade(T.ro,.3),180,.06,.2,s*.025);speck(c,R,w,h,shade(T.ro,-.35),180,.08,.22,s*.025);
      c.strokeStyle='rgba(0,0,0,.22)';c.lineWidth=s*.01;for(let i=0;i<3;i++){c.beginPath();let x=R()*w,y=R()*h;c.moveTo(x,y);for(let k=0;k<4;k++){x+=(R()-.5)*s*.2;y+=(R()-.5)*s*.2;c.lineTo(x,y);}c.stroke();}
      const n=5;for(let i=0;i<n;i++){const x=w/2+(R()-.5)*s*1.1,y=h/2+(R()-.5)*s*.8,r=s*(.07+R()*.09);
        c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.ellipse(x+r*.3,y+r*.45,r*1.1,r*.6,0,0,7);c.fill();
        const gr=c.createLinearGradient(x-r,y-r,x+r,y+r);gr.addColorStop(0,shade(T.ro,.5));gr.addColorStop(1,shade(T.ro,-.3));c.fillStyle=gr;
        c.beginPath();const k=6+((R()*3)|0);for(let j=0;j<k;j++){const a=j/k*6.283,rr=r*(.7+R()*.4);c[j?'lineTo':'moveTo'](x+Math.cos(a)*rr,y+Math.sin(a)*rr*.85);}c.closePath();c.fill();c.strokeStyle='rgba(0,0,0,.4)';c.lineWidth=s*.012;c.stroke();}},
    wa(c,w,h,s,T,R){
      const g=c.createLinearGradient(0,0,w*.4,h);g.addColorStop(0,shade(T.wa,.18));g.addColorStop(1,shade(T.wa,-.28));c.fillStyle=g;c.fillRect(0,0,w,h);
      c.lineCap='round';for(let i=0;i<5;i++){const y=h*(.15+i*.17)+R()*s*.03,x0=R()*s*.3,L=s*(.5+R()*.4);c.strokeStyle='rgba(255,255,255,'+(.12+R()*.16)+')';c.lineWidth=s*.016;c.beginPath();c.moveTo(x0,y);
        for(let k=1;k<=4;k++)c.quadraticCurveTo(x0+L*(k-.5)/4,y+(k%2?-1:1)*s*.035,x0+L*k/4,y);c.stroke();}
      c.fillStyle='rgba(255,255,255,.55)';for(let i=0;i<4;i++){const x=R()*w,y=R()*h,r=s*(.012+R()*.012);c.beginPath();c.moveTo(x-r*3,y);c.lineTo(x,y-r);c.lineTo(x+r*3,y);c.lineTo(x,y+r);c.closePath();c.fill();}
      speck(c,R,w,h,'#06202e',90,.04,.14,s*.03);},
    rd(c,w,h,s,T,R){c.fillStyle='#4e535b';c.fillRect(0,0,w,h);speck(c,R,w,h,'#9aa0a8',260,.04,.16,s*.014);speck(c,R,w,h,'#15181c',260,.06,.2,s*.014);
      c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=s*.008;for(let i=0;i<2;i++){c.beginPath();let x=R()*w,y=R()*h;c.moveTo(x,y);for(let k=0;k<5;k++){x+=(R()-.5)*s*.25;y+=(R()-.5)*s*.25;c.lineTo(x,y);}c.stroke();}
      c.fillStyle='rgba(0,0,0,.14)';c.beginPath();c.ellipse(w*(.3+R()*.4),h*(.3+R()*.4),s*.12,s*.05,R()*3,0,7);c.fill();},
    dp(c,w,h,s,T,R){ // terreno blando: dunas, ventisca o ceniza
      c.fillStyle=T.c;c.fillRect(0,0,w,h);const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'rgba(255,255,255,.14)');g.addColorStop(1,'rgba(0,0,0,.16)');c.fillStyle=g;c.fillRect(0,0,w,h);
      c.lineCap='round';for(let i=0;i<7;i++){const y=h*(.08+i*.13)+R()*s*.04,x0=-s*.1+R()*s*.3,L=s*(1+R()*.6);
        c.strokeStyle='rgba(0,0,0,.18)';c.lineWidth=s*.03;c.beginPath();c.moveTo(x0,y);c.bezierCurveTo(x0+L*.3,y-s*.1,x0+L*.6,y+s*.1,x0+L,y-s*.02);c.stroke();
        c.strokeStyle='rgba(255,255,255,.22)';c.lineWidth=s*.014;c.beginPath();c.moveTo(x0,y-s*.03);c.bezierCurveTo(x0+L*.3,y-s*.13,x0+L*.6,y+s*.07,x0+L,y-s*.05);c.stroke();}
      speck(c,R,w,h,shade(T.c,.3),120,.05,.14,s*.02);},
    hl(c,w,h,s,T,R){ // colina: curvas de nivel y luz desde arriba-izquierda
      PAINT.c(c,w,h,s,{...T,c:shade(T.c,.1)},R);
      for(let i=3;i>=1;i--){const rr=s*(.2+i*.2);c.strokeStyle='rgba(0,0,0,'+(.1+.05*i)+')';c.lineWidth=s*.02;c.beginPath();c.ellipse(w/2+s*.03*i,h/2+s*.03*i,rr*1.05,rr*.78,-.25,0,7);c.stroke();
        c.strokeStyle='rgba(255,255,255,.14)';c.lineWidth=s*.012;c.beginPath();c.ellipse(w/2,h/2,rr*1.05,rr*.78,-.25,Math.PI*.9,Math.PI*1.6);c.stroke();}
      const g=c.createRadialGradient(w*.4,h*.38,0,w/2,h/2,s*.9);g.addColorStop(0,'rgba(255,255,255,.22)');g.addColorStop(1,'rgba(0,0,0,.2)');c.fillStyle=g;c.fillRect(0,0,w,h);},
    mt(c,w,h,s,T,R){ // montaña: cumbres con cara iluminada y cara en sombra
      c.fillStyle=shade(T.ro,-.35);c.fillRect(0,0,w,h);speck(c,R,w,h,'#000',160,.06,.2,s*.03);
      const snow=T.c.charAt(1)==='d'||T.c==='#d4e0e6'||T.c==='#e0eaf0',peaks=[[.5,.12,.5],[.28,.42,.32],[.74,.46,.34]];
      for(const [fx,fy,fs] of peaks){const x=w*fx,y=h*fy,b=s*fs*1.5,H=s*fs*1.7;
        c.fillStyle=shade(T.ro,.22);c.beginPath();c.moveTo(x,y);c.lineTo(x-b,y+H);c.lineTo(x+b*.1,y+H);c.closePath();c.fill();
        c.fillStyle=shade(T.ro,-.45);c.beginPath();c.moveTo(x,y);c.lineTo(x+b*.1,y+H);c.lineTo(x+b,y+H*.92);c.closePath();c.fill();
        c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=s*.012;c.beginPath();c.moveTo(x-b,y+H);c.lineTo(x,y);c.lineTo(x+b,y+H*.92);c.stroke();
        if(snow||fy<.2){c.fillStyle='rgba(245,250,255,.9)';c.beginPath();c.moveTo(x,y);c.lineTo(x-b*.3,y+H*.3);c.lineTo(x-b*.1,y+H*.24);c.lineTo(x+b*.05,y+H*.34);c.lineTo(x+b*.32,y+H*.28);c.closePath();c.fill();}}},
    la(c,w,h,s,T,R){ // lava: costra oscura con grietas incandescentes
      const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,s);g.addColorStop(0,'#7a2a0c');g.addColorStop(1,'#2a0f08');c.fillStyle=g;c.fillRect(0,0,w,h);
      speck(c,R,w,h,'#000',140,.1,.3,s*.04);
      c.lineCap='round';c.lineJoin='round';
      for(const [lw,col,al] of [[.1,'rgba(255,90,0,.35)',1],[.05,'#ff7a1a',1],[.02,'#ffe28a',1]]){c.strokeStyle=col;c.lineWidth=s*lw;c.globalAlpha=al;
        const r2=rng(hashStr('lava'+Math.round(R()*1e6)));c.beginPath();
        for(let i=0;i<4;i++){let x=R()*w,y=R()*h;c.moveTo(x,y);for(let k=0;k<5;k++){x+=(R()-.5)*s*.5;y+=(R()-.5)*s*.4;c.lineTo(x,y);}}c.stroke();}
      c.globalAlpha=1;},
    ic(c,w,h,s,T,R){ // hielo
      const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#d8f0fa');g.addColorStop(1,'#8fc4de');c.fillStyle=g;c.fillRect(0,0,w,h);
      c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=s*.014;c.lineCap='round';
      for(let i=0;i<5;i++){let x=R()*w,y=R()*h;c.beginPath();c.moveTo(x,y);for(let k=0;k<4;k++){x+=(R()-.5)*s*.5;y+=(R()-.5)*s*.4;c.lineTo(x,y);}c.stroke();}
      c.strokeStyle='rgba(40,90,130,.25)';c.lineWidth=s*.01;for(let i=0;i<3;i++){let x=R()*w,y=R()*h;c.beginPath();c.moveTo(x,y);for(let k=0;k<3;k++){x+=(R()-.5)*s*.4;y+=(R()-.5)*s*.4;c.lineTo(x,y);}c.stroke();}
      c.fillStyle='rgba(255,255,255,.55)';c.beginPath();c.ellipse(w*.35,h*.3,s*.25,s*.07,-.5,0,7);c.fill();},
    sw(c,w,h,s,T,R){ // pantano: barro, charcas y cañas
      c.fillStyle=shade(T.c,-.15);c.fillRect(0,0,w,h);speck(c,R,w,h,'#000',120,.05,.2,s*.03);
      for(let i=0;i<3;i++){const x=w*(.2+R()*.6),y=h*(.2+R()*.6),r=s*(.14+R()*.1);c.fillStyle='rgba(30,70,60,.7)';c.beginPath();c.ellipse(x,y,r*1.4,r*.8,R()*3,0,7);c.fill();c.fillStyle='rgba(180,220,200,.25)';c.beginPath();c.ellipse(x-r*.3,y-r*.2,r*.5,r*.2,0,0,7);c.fill();}
      c.strokeStyle=shade(T.lw,.2);c.lineWidth=s*.016;c.lineCap='round';for(let i=0;i<14;i++){const x=R()*w,y=R()*h,L=s*(.08+R()*.08);c.beginPath();c.moveTo(x,y);c.lineTo(x+(R()-.5)*s*.06,y-L);c.stroke();}},
    ru(c,w,h,s,T,R){c.fillStyle='#645d52';c.fillRect(0,0,w,h);speck(c,R,w,h,'#d0c4aa',160,.05,.18,s*.02);speck(c,R,w,h,'#161412',200,.08,.24,s*.02);
      for(let i=0;i<6;i++){const x=R()*w,y=R()*h,r=s*(.03+R()*.05);c.fillStyle=R()<.5?'#3a352e':'#8b8272';c.beginPath();c.moveTo(x-r,y+r*.6);c.lineTo(x-r*.2,y-r);c.lineTo(x+r,y+r*.4);c.closePath();c.fill();}},
    bd(c,w,h,s,T,R){ // solar de edificio: hormigón con juntas
      c.fillStyle='#69707a';c.fillRect(0,0,w,h);speck(c,R,w,h,'#c8ced6',200,.04,.14,s*.016);speck(c,R,w,h,'#101418',200,.06,.2,s*.016);
      c.strokeStyle='rgba(0,0,0,.28)';c.lineWidth=s*.012;c.beginPath();c.moveTo(w/2,0);c.lineTo(w/2,h);c.moveTo(0,h/2);c.lineTo(w,h/2);c.stroke();}
  };
  function tile(t,variant,SZ,bio){
    const pal=bio&&typeof BIOMES!=='undefined'&&BIOMES[bio]&&BIOMES[bio].pal,T=pal?{...theme(),...pal}:theme(),key=t+'|'+variant+'|'+SZ+'|'+T.c+T.lw+T.hw+T.ro+T.wa;let e=tiles.get(key);if(e)return e;
    const s=SZ*RES,w=2*s,h=Math.sqrt(3)*s,cv=mk(w,h),c=cv.getContext('2d');if(!c)return null;
    const R=rng(hashStr(t+variant));c.save();hexPath(c,w/2,h/2,s);c.clip();
    (PAINT[t]||PAINT.c)(c,w,h,s,T,R);
    // bisel: luz arriba-izquierda, sombra abajo-derecha
    c.restore();c.save();hexPath(c,w/2,h/2,s-s*.02);c.clip();c.lineWidth=s*.07;
    for(let i=0;i<6;i++){const a=Math.PI/3*i,b=Math.PI/3*(i+1),mid=(a+b)/2,lit=Math.sin(mid+Math.PI*.75)<0;c.strokeStyle=lit?'rgba(255,255,255,.2)':'rgba(0,0,0,.3)';c.beginPath();c.moveTo(w/2+s*Math.cos(a),h/2+s*Math.sin(a));c.lineTo(w/2+s*Math.cos(b),h/2+s*Math.sin(b));c.stroke();}
    c.restore();hexPath(c,w/2,h/2,s*.985);c.strokeStyle=rgba(T.hex,.85);c.lineWidth=s*.022;c.stroke();
    tiles.set(key,cv);return cv;
  }
  const TT={hl:'hl',mt:'mt',la:'la',ic:'ic',sw:'sw',dp:'dp',c:'c',lw:'lw',hw:'hw',ro:'ro',wa:'wa',rd:'rd',ru:'ru',bl:'bd',bm:'bd',bh:'bd',bx:'bd'};
  /* dibuja la loseta de un terreno en el hexágono centrado en (X,Y) */
  function terrain(cx,t,X,Y,x,y,SZ,bio){
    const k=TT[t]||'c',v=((x*7+y*13+(x^y))&3),cv=tile(k,v,SZ,bio);
    if(!cv)return false;const w=2*SZ,h=Math.sqrt(3)*SZ;cx.drawImage(cv,X-SZ,Y-h/2,w,h);return true;
  }
  /* ---------- espacio ---------- */
  function spaceBG(cx,o,atm){
    const W=o.cw,H=o.ch,dpr=o.dpr||1,key=W+'x'+H+'x'+dpr+(atm?'a':'s');
    if(!o.bg||o.bgk!==key){const c=mk(W*dpr,H*dpr),g=c.getContext('2d');if(!g)return;g.scale(dpr,dpr);const R=rng(atm?77:31);
      if(atm){const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#16212a');gr.addColorStop(.55,'#1d2b27');gr.addColorStop(1,'#2a2f22');g.fillStyle=gr;g.fillRect(0,0,W,H);
        for(let i=0;i<9;i++){const x=R()*W,y=R()*H*.8,r=40+R()*90,rg=g.createRadialGradient(x,y,0,x,y,r);rg.addColorStop(0,'rgba(210,225,220,.08)');rg.addColorStop(1,'rgba(210,225,220,0)');g.fillStyle=rg;g.beginPath();g.ellipse(x,y,r*1.6,r*.55,0,0,7);g.fill();}}
      else{g.fillStyle='#070d13';g.fillRect(0,0,W,H);
        const neb=[[.25,.3,.55,'74,60,140'],[.75,.7,.6,'30,110,130'],[.6,.2,.4,'140,60,90'],[.15,.8,.45,'40,70,150']];
        for(const [fx,fy,fr,rgb] of neb){const x=fx*W,y=fy*H,r=fr*Math.max(W,H),rg=g.createRadialGradient(x,y,0,x,y,r);rg.addColorStop(0,`rgba(${rgb},.20)`);rg.addColorStop(.5,`rgba(${rgb},.07)`);rg.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=rg;g.fillRect(0,0,W,H);}
        g.globalAlpha=.5;for(let i=0;i<220;i++){const x=R()*W,y=R()*H,a=.04+R()*.08;g.fillStyle=`rgba(200,215,255,${a})`;g.fillRect(x,y,1+R()*2,1);}g.globalAlpha=1;}
      const vg=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.55)');g.fillStyle=vg;g.fillRect(0,0,W,H);
      o.bg=c;o.bgk=key;}
    cx.setTransform(1,0,0,1,0,0);cx.drawImage(o.bg,0,0);cx.setTransform(dpr,0,0,dpr,0,0);
    if(!atm&&o.stars){for(const [a,b,c] of o.stars){const d=.02+c*.06,x=(((a*W+o.v.x*d)%W)+W)%W,y=(((b*H+o.v.y*d)%H)+H)%H;cx.fillStyle=`rgba(210,225,240,${.25+c*.6})`;cx.fillRect(x,y,c>.85?2:1,c>.85?2:1);}}
  }
  /* rejilla holográfica del espacio: cada celda con un velo de luz y marcas en los vértices; se cachea en coordenadas del mundo */
  const grids=new Map();
  function spaceGrid(cx,W,H,SZS,toPx,fromOff,atm){
    const key=W+'x'+H+'x'+SZS+(atm?'a':'s'),RS=1.5;let e=grids.get(key);
    if(!e){const mw=(1.5*(W-1)+2)*SZS,mh=Math.sqrt(3)*(H+.5)*SZS,pad=SZS*2,c=mk((mw+pad*2)*RS,(mh+pad*2)*RS),g=c.getContext('2d');
      if(!g)return;g.scale(RS,RS);g.translate(pad,pad);const R=rng(5),col=atm?'150,185,130':'120,165,195';
      for(let x=0;x<W;x++)for(let y=0;y<H;y++){const h=fromOff(x,y),[px,py]=toPx(h.q,h.r),X=px*SZS,Y=py*SZS;
        if(atm){const z=hashStr('z'+(x>>1)+','+(y>>1))%100,kind=z<14?'lw':z<22?'ro':z<26?'hw':z<31?'wa':'c';
          g.drawImage(tile(kind,(x*3+y)&3,SZS),X-SZS,Y-Math.sqrt(3)/2*SZS,2*SZS,Math.sqrt(3)*SZS);hexPath(g,X,Y,SZS-.5);g.fillStyle='rgba(6,14,18,.34)';g.fill();}
        else{hexPath(g,X,Y,SZS-.5);const rg=g.createRadialGradient(X,Y,0,X,Y,SZS);rg.addColorStop(0,`rgba(${col},${.035+R()*.02})`);rg.addColorStop(1,`rgba(${col},.0)`);g.fillStyle=rg;g.fill();}
        hexPath(g,X,Y,SZS-.5);
        g.strokeStyle=`rgba(${col},.2)`;g.lineWidth=1;g.stroke();
        g.fillStyle=`rgba(${col},.55)`;for(let i=0;i<6;i+=3){const a=Math.PI/3*i;g.fillRect(X+Math.cos(a)*SZS-1,Y+Math.sin(a)*SZS-1,2,2);}
        g.fillStyle=`rgba(${col},.25)`;g.fillRect(X-1,Y-1,2,2);}
      e={c,pad,RS};grids.set(key,e);}
    cx.drawImage(e.c,-e.pad,-e.pad,e.c.width/e.RS,e.c.height/e.RS);
  }
  /* ---------- ciudad de las incursiones (casillas cuadradas) ---------- */
  const sq=new Map();
  function cityTile(t,bk,cs){
    const key=t+'|'+bk+'|'+cs;let e=sq.get(key);if(e)return e;
    const S2=Math.max(8,Math.round(cs*2)),cv=mk(S2,S2),c=cv.getContext('2d');if(!c)return null;const R=rng(hashStr(key)),s=S2;
    const roofs=['#5b646e','#6d645a','#4f5b6b','#63585a'];
    const base={0:'#3a4047',3:'#3a4047',1:roofs[bk%4],2:'#3f6b45',4:'#566069',5:'#7a6a35',6:'#2f5a8a',7:'#6a4a86'}[t]||'#3a4047';
    c.fillStyle=base;c.fillRect(0,0,s,s);
    speck(c,R,s,s,'#fff',s*1.2,.03,.12,s*.015);speck(c,R,s,s,'#000',s*1.2,.05,.16,s*.015);
    if(t===0||t===3){c.strokeStyle='rgba(255,255,255,.08)';c.lineWidth=s*.03;c.setLineDash([s*.12,s*.1]);c.beginPath();c.moveTo(0,s/2);c.lineTo(s,s/2);c.stroke();c.setLineDash([]);}
    if(t===1){c.fillStyle='rgba(0,0,0,.28)';c.fillRect(0,0,s,s);c.fillStyle=base;c.fillRect(s*.08,s*.08,s*.84,s*.84);
      const g=c.createLinearGradient(0,0,s,s);g.addColorStop(0,'rgba(255,255,255,.14)');g.addColorStop(1,'rgba(0,0,0,.18)');c.fillStyle=g;c.fillRect(s*.08,s*.08,s*.84,s*.84);
      c.fillStyle='rgba(0,0,0,.3)';const bx=s*(.2+R()*.3),by=s*(.2+R()*.3);c.fillRect(bx,by,s*.22,s*.16);c.fillStyle='rgba(255,255,255,.16)';c.fillRect(bx,by,s*.22,s*.03);
      c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=s*.02;c.strokeRect(s*.08,s*.08,s*.84,s*.84);}
    if(t===2){for(let i=0;i<2;i++)canopy(c,s*(.3+i*.4),s*(.35+R()*.3),s*(.16+R()*.05),'#3b7a4c',R);}
    if(t===4){c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=s*.02;c.strokeRect(s*.04,s*.04,s*.92,s*.92);c.beginPath();c.moveTo(s/2,s*.04);c.lineTo(s/2,s*.96);c.moveTo(s*.04,s/2);c.lineTo(s*.96,s/2);c.stroke();}
    if(t===5||t===6||t===7){c.strokeStyle='rgba(255,255,255,.14)';c.lineWidth=s*.04;for(let i=-2;i<=2;i++){c.beginPath();c.moveTo(i*s*.3,s);c.lineTo(i*s*.3+s,0);c.stroke();}}
    if(t===3){c.strokeStyle='#d0782f';c.lineWidth=s*.06;c.beginPath();c.moveTo(s*.1,s*.1);c.lineTo(s*.9,s*.9);c.moveTo(s*.9,s*.1);c.lineTo(s*.1,s*.9);c.stroke();}
    c.strokeStyle='rgba(0,0,0,.22)';c.lineWidth=1;c.strokeRect(.5,.5,s-1,s-1);
    sq.set(key,cv);return cv;
  }
  /* ---------- retratos ---------- */
  const SKIN=['#f1c9a5','#e0ac82','#c68a5e','#a56c45','#7d4e32','#5a3622'];
  const HAIR=['#16110e','#2b1d14','#4a3020','#7a5230','#b78a4c','#d8c08a','#8e8e92','#c9c9cc','#6a2a22','#27407a'];
  const EYE=['#2f5a7a','#3d6e48','#5a3a22','#2a2a2e','#6a7a86','#7a5a2a'];
  const JACK=['#2f4a66','#4a5a3a','#5a3a3a','#3d3d48','#6a5a2e','#2e5a5a','#5a3d66'];
  function avatar(seed,o){
    o=o||{};const R=rng(hashStr(seed)),pick=a=>a[(R()*a.length)|0],sz=o.sz||52;
    const skin=pick(SKIN),hair=pick(HAIR),eye=pick(EYE),jk=o.col||pick(JACK),fem=R()<.45,hs=(R()*7)|0,helm=o.helm??R()<.4,beard=!fem&&R()<.3,glasses=R()<.15,scar=R()<.12,patch=R()<.05,hw=fem?.9:1,age=R();
    const bg1=pick(['#22374a','#2a3b30','#3a2f3f','#33332a','#243a3d']),bg2=shade(bg1,-.45),id='g'+hashStr(seed+sz).toString(36);
    const skinD=shade(skin,-.18),skinL=shade(skin,.12),hairD=shade(hair,-.3);
    let s=`<svg class="av" width="${sz}" height="${sz}" viewBox="0 0 64 64" role="img" aria-label="${esc(o.alt||'Retrato')}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/></linearGradient><clipPath id="${id}c"><rect width="64" height="64" rx="7"/></clipPath></defs><g clip-path="url(#${id}c)"><rect width="64" height="64" fill="url(#${id})"/>`;
    // patrón hexagonal de fondo
    s+=`<g fill="none" stroke="rgba(255,255,255,.07)" stroke-width=".8">`;for(let i=0;i<4;i++)for(let j=0;j<4;j++){const x=i*17+(j%2?8:0)-2,y=j*14.7-2;s+=`<path d="M${x+8},${y}l8,4.6v9.2l-8,4.6l-8,-4.6v-9.2z"/>`;}s+=`</g>`;
    s+=`<g transform="translate(32,47) scale(1.2) translate(-32,-47)">`;
    // hombros y uniforme
    s+=`<path d="M4,64C5,50 16,45 32,45s27,5 28,19z" fill="${jk}"/>`;
    s+=`<path d="M23,45.5L32,56l9,-10.5l-3,-1.5l-6,7l-6,-7z" fill="${shade(jk,-.3)}"/><path d="M26,45l6,8l6,-8" fill="none" stroke="${shade(jk,.3)}" stroke-width="1.2"/>`;
    if(o.pc){s+=`<path d="M10,58l7,-3m-7,6l8,-3" stroke="#d2b25f" stroke-width="1.6" stroke-linecap="round"/>`;}
    else{s+=`<rect x="45" y="52" width="9" height="2.2" fill="${shade(jk,.4)}" opacity=".8"/><rect x="45" y="55.5" width="6" height="2.2" fill="${shade(jk,.4)}" opacity=".5"/>`;}
    // cuello
    s+=`<path d="M26.5,38v8.5c1.8,2 9.2,2 11,0V38z" fill="${skinD}"/>`;
    // pelo trasero
    const back=hs===2||hs===3?`<path d="M${fem?15:17},${hs===2?52:40}C13,22 20,12 32,12s19,10 15,28c1,6 .5,10 0,12l-8,-1V30H25v21l-8,1c-1,-3 -1,-8 -.5,-12z" fill="${hairD}"/>`:'';
    s+=back;
    // cabeza
    const jw=(fem?9.4:10.6)*hw,fy=fem?27:26.5;
    s+=`<ellipse cx="${32-jw-1.2}" cy="30" rx="2.2" ry="3.6" fill="${skinD}"/><ellipse cx="${32+jw+1.2}" cy="30" rx="2.2" ry="3.6" fill="${skinD}"/>`;
    s+=`<path d="M${32-jw},22C${32-jw},13 ${32+jw},13 ${32+jw},22v8c0,8 -5,12 -${jw},12s-${jw},-4 -${jw},-12z" fill="${skin}"/>`;
    s+=`<path d="M${32-jw},30c0,8 5,12 ${jw},12v-3c-4,-1 -${jw*.6},-5 -${jw*.8},-10z" fill="${skinL}" opacity=".35"/>`;
    // barba / sombra
    if(beard)s+=`<path d="M${32-jw},31c0,9 4.5,13 ${jw},13s${jw},-4 ${jw},-13c-2,5 -5,7 -${jw},7s-${jw-2},-2 -${jw},-7z" fill="${hairD}" opacity=".95"/><path d="M28,36.6c2,1 6,1 8,0" stroke="${skin}" stroke-width="1.4" fill="none" opacity=".6"/>`;
    else if(!fem&&R()<.5)s+=`<path d="M${32-jw},32c0,8 4.5,11 ${jw},11s${jw},-3 ${jw},-11c-2,5 -5,6 -${jw},6s-${jw-2},-1 -${jw},-6z" fill="${hairD}" opacity=".28"/>`;
    // ojos y cejas
    const ey=29.2,ex=4.2;
    for(const sg of [-1,1]){const x=32+sg*ex;
      s+=`<ellipse cx="${x}" cy="${ey}" rx="2.1" ry="${fem?1.55:1.3}" fill="#f5f2ea"/><circle cx="${x}" cy="${ey}" r="1.05" fill="${eye}"/><circle cx="${x}" cy="${ey}" r=".5" fill="#0c0c0c"/>`;
      if(fem)s+=`<path d="M${x-2.2},${ey-.4}q2.2,-1.8 4.4,0" stroke="#111" stroke-width=".7" fill="none"/>`;
      s+=`<path d="M${x-2.6},${ey-3.2+(age>.7?.4:0)}q2.6,${sg*-.9-1.2} 5.2,${sg*.6+.2}" stroke="${hairD}" stroke-width="${fem?.9:1.4}" fill="none" stroke-linecap="round"/>`;}
    if(patch)s+=`<ellipse cx="${32+ex}" cy="${ey}" rx="2.8" ry="2.4" fill="#15171a"/><path d="M${32+ex-3},${ey-2.4}L${32+jw},${24}M${32+ex+3},${ey+1.8}L${32+jw},${33}" stroke="#15171a" stroke-width=".7"/>`;
    if(glasses)s+=`<g fill="rgba(160,200,230,.18)" stroke="#20252b" stroke-width=".9"><rect x="${32-ex-3.2}" y="${ey-2.5}" width="6.4" height="5" rx="1.6"/><rect x="${32+ex-3.2}" y="${ey-2.5}" width="6.4" height="5" rx="1.6"/><path d="M${32-ex+3.2},${ey}h${2*ex-6.4}" fill="none"/></g>`;
    // nariz y boca
    s+=`<path d="M32,31.6c-.8,2.4 -1.6,3.6 -2.2,4.2c1.4,.8 3,.8 4.4,0c-.6,-.6 -1.4,-1.8 -2.2,-4.2z" fill="${skinD}" opacity=".55"/>`;
    const mood=(R()*3)|0,my=39.2;
    s+=mood===0?`<path d="M28.6,${my}q3.4,1.8 6.8,0" stroke="${fem?'#a24a52':skinD}" stroke-width="${fem?1.5:1.1}" fill="none" stroke-linecap="round"/>`:mood===1?`<path d="M29,${my}h6" stroke="${fem?'#a24a52':skinD}" stroke-width="${fem?1.5:1.1}" stroke-linecap="round"/>`:`<path d="M28.8,${my+.4}q3.2,-1.2 6.4,-.2" stroke="${fem?'#a24a52':skinD}" stroke-width="${fem?1.5:1.1}" fill="none" stroke-linecap="round"/>`;
    if(scar)s+=`<path d="M${32-jw*.55},22.5l4,9" stroke="#b86a5a" stroke-width="1" stroke-linecap="round"/><path d="M${32-jw*.55-1.4},26.5l3,.6M${32-jw*.55+.4},29.6l-3,.8" stroke="#b86a5a" stroke-width=".5"/>`;
    // pelo delantero
    const topY=14.2;
    const hairF=[
      `<path d="M${32-jw-1},24C${32-jw-1},12 ${32+jw+1},12 ${32+jw+1},24c-2,-5 -6,-7.4 -${jw+1},-7.4s-${jw-2},2 -${jw+1},7.4z" fill="${hair}"/>`,                                   // corto
      `<path d="M${32-jw-.6},23C${32-jw},13 ${32+jw},13 ${32+jw+.6},23c-.6,-3 -2,-4.6 -4,-5.4c-4,1.6 -9,1.6 -${jw*1.6+1},1.2c-1.4,1.2 -2.4,2.6 -${jw*.6+.6},4.2z" fill="${hair}"/>`, // pelo de lado
      `<path d="M${32-jw-1.5},31C${32-jw-3},12 ${32+jw+3},12 ${32+jw+1.5},31c-1,-5 -2,-9 -3.6,-11c-5,2.4 -10,2.2 -${jw*2-1},-.6c-1.6,3 -2.6,7 -2.4,11.6z" fill="${hair}"/>`,        // largo
      `<path d="M${32-jw-1.5},30C${32-jw-3},12 ${32+jw+3},12 ${32+jw+1.5},30c-1,-6 -1.4,-9 -3.4,-11c-4,2.4 -9.6,2.4 -${jw*2-1},-.4c-1.6,2.4 -2.6,6.4 -2.6,11.4z" fill="${hair}"/><circle cx="${32+jw+3}" cy="24" r="3" fill="${hair}"/>`, // coleta
      `<path d="M${32-jw*.35},21L${32-jw*.2},9.4h${jw*.4}l${jw*.55},11.6l-${jw*.55},-3z" fill="${hair}"/><path d="M${32-jw},24c0,-2 1,-3 2,-3.4c0,2 -1,3 -2,3.4zM${32+jw},24c0,-2 -1,-3 -2,-3.4c0,2 1,3 2,3.4z" fill="${hairD}"/>`, // cresta
      `<path d="M${32-jw},23.5C${32-jw},14.5 ${32+jw},14.5 ${32+jw},23.5c-1.4,-2.6 -3.6,-3.6 -${jw},-3.6s-${jw-2.2},1 -${jw},3.6z" fill="${hair}" opacity=".9"/>`,    // rapado
      `<g fill="${hair}"><circle cx="${32-jw}" cy="22" r="3.4"/><circle cx="${32-jw*.5}" cy="17.5" r="3.8"/><circle cx="32" cy="16" r="4"/><circle cx="${32+jw*.5}" cy="17.5" r="3.8"/><circle cx="${32+jw}" cy="22" r="3.4"/></g>` // rizos
    ];
    if(!helm)s+=hairF[hs];
    // neurocasco: casquete con visera y placas sensoras
    if(helm){const hc=o.hc||pick(['#4a5560','#5a4a3a','#3a4a58','#555','#6a3a3a']);
      s+=`<path d="M${32-jw-1.6},27C${32-jw-2},9.4 ${32+jw+2},9.4 ${32+jw+1.6},27l-2.4,.4C${32+jw-1},19.4 ${32-jw+1},19.4 ${32-jw+2.4},27.4z" fill="${hc}"/><path d="M${32-jw-1.6},27C${32-jw-2},9.4 ${32+jw+2},9.4 ${32+jw+1.6},27" fill="none" stroke="${shade(hc,.35)}" stroke-width=".8"/><rect x="${32-jw-3.2}" y="25" width="3.6" height="8" rx="1.4" fill="${shade(hc,-.2)}"/><rect x="${32+jw-.4}" y="25" width="3.6" height="8" rx="1.4" fill="${shade(hc,-.2)}"/><circle cx="${32-jw-1.4}" cy="29" r="1" fill="#6df0ff"/><circle cx="${32+jw+1.4}" cy="29" r="1" fill="#6df0ff"/><path d="M${32-jw*.5},13.4l${jw},0" stroke="#d2b25f" stroke-width="1.1"/>`;}
    else if(R()<.2)s+=`<path d="M${32-jw-1.4},22.4C${32-jw},13 ${32+jw},13 ${32+jw+1.4},22.4l-2,-.6c-3,-4 -${jw*1.3},-5 -${jw*2-1},0z" fill="${shade(jk,-.1)}"/><path d="M${32-jw-1},22.6h${jw*2+2}" stroke="${shade(jk,.4)}" stroke-width=".8"/>`;
    // heridas: parche
    if(o.w>0)s+=`<g transform="rotate(-14 ${32+jw*.4} 20)"><rect x="${32+jw*.4-3}" y="${helm?30:18.4}" width="6" height="2.8" rx=".8" fill="#e9dfc7"/><path d="M${32+jw*.4},${helm?30:18.4}v2.8" stroke="#b9ab8a" stroke-width=".5"/></g>`;
    s+=`</g></g><rect x=".6" y=".6" width="62.8" height="62.8" rx="6.6" fill="none" stroke="${o.pc?'#d2b25f':'rgba(255,255,255,.22)'}" stroke-width="${o.pc?1.6:1}"/></svg>`;
    return s;
  }
  const empty=(sz)=>`<svg class="av" width="${sz||52}" height="${sz||52}" viewBox="0 0 64 64" role="img" aria-label=""><rect width="64" height="64" rx="7" fill="#26323d"/><circle cx="32" cy="26" r="9" fill="#3a4854"/><path d="M12,64c1,-12 9,-16 20,-16s19,4 20,16z" fill="#3a4854"/><rect x=".6" y=".6" width="62.8" height="62.8" rx="6.6" fill="none" stroke="rgba(255,255,255,.18)"/></svg>`;
  /* naves del combate espacial: casco orientado según el rumbo, con llama de motor y torretas en los buques de guerra */
  const SHS={MRC:.7,LEO:.9,UNI:1.05,OVL:1.25,FOX:1.4,LOL:1.55,WHW:1.5,AVA:1.8,AEG:1.9},WAR=new Set(['FOX','LOL','WHW','AVA','AEG']);
  function ship(cx,X,Y,f,col,cls,S,thrust){
    const k=(SHS[cls]||1)*1.25,L=S*.8*k,Wd=S*.32*k,war=WAR.has(cls);
    cx.save();cx.translate(X,Y);cx.rotate((-90+60*f)*Math.PI/180);
    const fl=cx.createLinearGradient(-L*.9,0,-L*1.5,0);fl.addColorStop(0,'rgba(140,230,255,.8)');fl.addColorStop(1,'rgba(140,230,255,0)');
    cx.fillStyle=fl;cx.beginPath();cx.moveTo(-L*.85,-Wd*.45);cx.lineTo(-L*(1.15+(thrust?.35:0)),0);cx.lineTo(-L*.85,Wd*.45);cx.fill();
    const hull=cx.createLinearGradient(0,-Wd,0,Wd);hull.addColorStop(0,shade(col,.35));hull.addColorStop(.5,col);hull.addColorStop(1,shade(col,-.5));
    cx.beginPath();
    if(war){cx.moveTo(L,0);cx.lineTo(L*.6,Wd*.5);cx.lineTo(L*.1,Wd*.62);cx.lineTo(-L*.25,Wd*.95);cx.lineTo(-L*.9,Wd*.7);cx.lineTo(-L*.9,-Wd*.7);cx.lineTo(-L*.25,-Wd*.95);cx.lineTo(L*.1,-Wd*.62);cx.lineTo(L*.6,-Wd*.5);}
    else{cx.moveTo(L*.85,0);cx.quadraticCurveTo(L*.5,Wd*1.05,-L*.1,Wd*1.05);cx.lineTo(-L*.7,Wd*.8);cx.lineTo(-L*.7,-Wd*.8);cx.lineTo(-L*.1,-Wd*1.05);cx.quadraticCurveTo(L*.5,-Wd*1.05,L*.85,0);}
    cx.closePath();cx.fillStyle=hull;cx.fill();cx.strokeStyle='rgba(0,0,0,.65)';cx.lineWidth=1.2;cx.stroke();
    cx.strokeStyle='rgba(255,255,255,.28)';cx.lineWidth=.8;cx.beginPath();cx.moveTo(L*.7,0);cx.lineTo(-L*.7,0);cx.stroke();
    if(war){cx.fillStyle='rgba(0,0,0,.45)';for(const x of [.45,.1,-.25,-.55]){cx.beginPath();cx.arc(L*x,0,Wd*.2,0,7);cx.fill();}cx.fillStyle='rgba(255,255,255,.55)';cx.fillRect(L*.15,-Wd*.12,L*.14,Wd*.24);}
    else{cx.fillStyle='rgba(180,230,255,.7)';cx.fillRect(L*.25,-Wd*.12,L*.2,Wd*.24);}
    cx.restore();
  }
  /* caza aeroespacial (ala delta) y vehículo terrestre visto desde arriba */
  function fighter(cx,X,Y,f,col,S,thrust){
    const L=S*1.05,Wd=S*.78;cx.save();cx.translate(X,Y);cx.rotate((-90+60*f)*Math.PI/180);
    const fl=cx.createLinearGradient(-L*.5,0,-L*1.2,0);fl.addColorStop(0,'rgba(140,230,255,.85)');fl.addColorStop(1,'rgba(140,230,255,0)');
    cx.fillStyle=fl;cx.beginPath();cx.moveTo(-L*.45,-Wd*.16);cx.lineTo(-L*(.8+(thrust?.4:.1)),0);cx.lineTo(-L*.45,Wd*.16);cx.fill();
    const g=cx.createLinearGradient(0,-Wd,0,Wd);g.addColorStop(0,shade(col,.4));g.addColorStop(.5,col);g.addColorStop(1,shade(col,-.5));
    cx.beginPath();cx.moveTo(L,0);cx.lineTo(L*.1,Wd*.22);cx.lineTo(-L*.55,Wd);cx.lineTo(-L*.4,Wd*.2);cx.lineTo(-L*.6,0);cx.lineTo(-L*.4,-Wd*.2);cx.lineTo(-L*.55,-Wd);cx.lineTo(L*.1,-Wd*.22);cx.closePath();
    cx.fillStyle=g;cx.fill();cx.strokeStyle='rgba(0,0,0,.7)';cx.lineWidth=1.1;cx.stroke();
    cx.fillStyle='rgba(190,235,255,.85)';cx.beginPath();cx.ellipse(L*.3,0,L*.2,Wd*.1,0,0,7);cx.fill();
    cx.strokeStyle='rgba(255,255,255,.25)';cx.lineWidth=.8;cx.beginPath();cx.moveTo(L*.8,0);cx.lineTo(-L*.4,0);cx.stroke();cx.restore();
  }
  function tank(cx,X,Y,col,S,aa){
    const w=S*1.05,h=S*.72;cx.save();cx.translate(X,Y);
    cx.fillStyle='rgba(0,0,0,.35)';cx.fillRect(-w/2+2,-h/2+3,w,h);
    cx.fillStyle='#20242a';cx.fillRect(-w/2,-h/2-3,w,5);cx.fillRect(-w/2,h/2-2,w,5);
    const g=cx.createLinearGradient(0,-h/2,0,h/2);g.addColorStop(0,shade(col,.3));g.addColorStop(1,shade(col,-.45));cx.fillStyle=g;cx.fillRect(-w/2,-h/2,w,h);cx.strokeStyle='rgba(0,0,0,.6)';cx.lineWidth=1;cx.strokeRect(-w/2,-h/2,w,h);
    if(aa){cx.strokeStyle='#e4e8e2';cx.lineWidth=1.5;cx.beginPath();cx.arc(0,0,h*.35,0,7);cx.moveTo(0,0);cx.lineTo(w*.28,-h*.4);cx.stroke();}
    else{cx.fillStyle=shade(col,-.15);cx.beginPath();cx.arc(-w*.05,0,h*.3,0,7);cx.fill();cx.stroke();cx.fillStyle='#1c2026';cx.fillRect(0,-1.6,w*.55,3.2);}
    cx.restore();
  }
  return {hashStr,rng,shade,rgba,tile,terrain,spaceBG,spaceGrid,cityTile,avatar,empty,ship,fighter,tank};
})();
/* retrato de un guerrero o piloto (objeto con name, pc, w) */
const avW=(w,sz)=>w?GFX.avatar((w.name||'')+(w.call||''),{sz:sz||48,pc:!!w.pc,w:w.w||0,alt:w.name}):GFX.empty(sz||48);
