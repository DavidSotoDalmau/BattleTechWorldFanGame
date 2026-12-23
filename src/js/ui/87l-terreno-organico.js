/* ====== Ciudad continua: el distrito deja de ser un tablero de hexágonos ======
   La lógica (distritos, edificios clave, lugares de interés) sigue naciendo de las celdas de cityGen, pero el MUNDO que ves y pisas se
   genera aparte, en metros: red de calles según la topología (reticular, radial, ladera, lineal, mixta), río con puentes, relieve con
   colinas, parques, plaza, manzanas de edificios que dan a la calle, y un raster (transitable + altura + distancia a calzada) que usan
   caminar, coches y colocación de mobiliario. */
const CFO={SW:3,RS:2,AV:6.2,ST:4.3};
function cfoHash(s){let h=2166136261;String(s).split('').forEach(c=>{h=Math.imul(h^c.charCodeAt(0),16777619);});return (h>>>0)/4294967296;}
function cfoRng(s){let a=Math.floor(cfoHash(s)*4294967295)>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function cfoNoise(x,z,s){return Math.sin(x*.21*s+Math.sin(z*.17*s)*1.7)*.5+Math.sin(z*.19*s-x*.13*s+1.3)*.35+Math.sin((x+z)*.37*s)*.15;}
const cfoSm=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
/* ---------- raster ---------- */
function cfoBlur(a,w,h,r){if(r<1)return a;const t=new Float32Array(a.length),o=new Float32Array(a.length),n=2*r+1;
  for(let y=0;y<h;y++){let s=0;const b=y*w;for(let x=-r;x<=r;x++)s+=a[b+Math.min(w-1,Math.max(0,x))];for(let x=0;x<w;x++){t[b+x]=s/n;s+=a[b+Math.min(w-1,x+r+1)]-a[b+Math.max(0,x-r)];}}
  for(let x=0;x<w;x++){let s=0;for(let y=-r;y<=r;y++)s+=t[Math.min(h-1,Math.max(0,y))*w+x];for(let y=0;y<h;y++){o[y*w+x]=s/n;s+=t[Math.min(h-1,y+r+1)*w+x]-t[Math.max(0,y-r)*w+x];}}return o;}
function cfoEDT(bin,w,h){/* distancia (px) hasta el pixel activo más cercano (Felzenszwalb) */
  const INF=1e20,N=Math.max(w,h),f=new Float32Array(N),d=new Float32Array(N),v=new Int32Array(N),z=new Float32Array(N+1),g=new Float32Array(w*h);
  for(let i=0;i<w*h;i++)g[i]=bin[i]?0:INF;
  const pass=(n,get,set)=>{for(let i=0;i<n;i++)f[i]=get(i);let k=0;v[0]=0;z[0]=-INF;z[1]=INF;
    for(let q=1;q<n;q++){let s;for(;;){const p=v[k];s=((f[q]+q*q)-(f[p]+p*p))/(2*q-2*p);if(s<=z[k]){k--;if(k<0){k=0;break;}}else break;}k++;v[k]=q;z[k]=s;z[k+1]=INF;}
    k=0;for(let q=0;q<n;q++){while(z[k+1]<q)k++;const p=v[k];d[q]=(q-p)*(q-p)+f[p];}for(let i=0;i<n;i++)set(i,d[i]);};
  for(let x=0;x<w;x++)pass(h,i=>g[i*w+x],(i,val)=>{g[i*w+x]=val;});
  for(let y=0;y<h;y++)pass(w,i=>g[y*w+i],(i,val)=>{g[y*w+i]=val;});
  for(let i=0;i<w*h;i++)g[i]=Math.sqrt(g[i]);return g;}
/* ---------- 1. red de calles ---------- */
function cfoPlanar(segs){
  const n=segs.length,cuts=segs.map(()=>[0,1]),cr=(a,b,c,d)=>a*d-b*c;
  for(let i=0;i<n;i++){const A=segs[i],rx=A.b[0]-A.a[0],rz=A.b[1]-A.a[1];
    for(let j=i+1;j<n;j++){const B=segs[j],sx=B.b[0]-B.a[0],sz=B.b[1]-B.a[1],den=cr(rx,rz,sx,sz);if(Math.abs(den)<1e-6)continue;
      const qx=B.a[0]-A.a[0],qz=B.a[1]-A.a[1],t=cr(qx,qz,sx,sz)/den,u=cr(qx,qz,rx,rz)/den;
      if(t>.0005&&t<.9995&&u>-.0005&&u<1.0005)cuts[i].push(t);if(u>.0005&&u<.9995&&t>-.0005&&t<1.0005)cuts[j].push(u);}}
  /* T casi-tocadas: un extremo a menos de 3 m de otra calle la parte ahí */
  for(let i=0;i<n;i++)for(const e of [segs[i].a,segs[i].b])for(let j=0;j<n;j++){if(i===j)continue;const B=segs[j],sx=B.b[0]-B.a[0],sz=B.b[1]-B.a[1],L2=sx*sx+sz*sz,u=((e[0]-B.a[0])*sx+(e[1]-B.a[1])*sz)/L2;
    if(u>.02&&u<.98){const px=B.a[0]+sx*u,pz=B.a[1]+sz*u;if(Math.hypot(e[0]-px,e[1]-pz)<3)cuts[j].push(u);}}
  const V=[],grid={},vid=(x,z)=>{const gx=Math.floor(x/3),gz=Math.floor(z/3);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=grid[(gx+i)+','+(gz+j)];if(l)for(const k of l)if(Math.hypot(V[k].x-x,V[k].z-z)<3)return k;}
    V.push({x,z});const k=V.length-1;(grid[gx+','+gz]||(grid[gx+','+gz]=[])).push(k);return k;};
  const E=new Map();
  segs.forEach((s,i)=>{const c=[...new Set(cuts[i].map(t=>Math.round(t*1e4)/1e4))].sort((a,b)=>a-b);let prev=null;
    c.forEach(t=>{const k=vid(s.a[0]+(s.b[0]-s.a[0])*t,s.a[1]+(s.b[1]-s.a[1])*t);if(prev!==null&&prev!==k){const key=Math.min(prev,k)+'_'+Math.max(prev,k),L=Math.hypot(V[prev].x-V[k].x,V[prev].z-V[k].z);
      if(L>2.5){const e=E.get(key);if(!e)E.set(key,{a:Math.min(prev,k),b:Math.max(prev,k),hw:s.hw});else e.hw=Math.max(e.hw,s.hw);}}prev=k;});});
  return {V,E:[...E.values()]};}
function cfoDistSeg(x,z,a,b){const sx=b[0]-a[0],sz=b[1]-a[1],L2=sx*sx+sz*sz||1,t=Math.max(0,Math.min(1,((x-a[0])*sx+(z-a[1])*sz)/L2));return Math.hypot(x-(a[0]+sx*t),z-(a[1]+sz*t));}
function cfoGen(m){
  const K=CFK,id=m.id,R=cfoRng(id+'|org'),ref=(typeof CITY_REF!=='undefined'&&CITY_REF[id])||{},o={};
  const BG=(m.topo==='radial'||m.topo==='organic')?2.1:2.3,Wx=Math.max(230,m.C*13.5*1.3)*BG,Wz=Math.max(200,m.R*15.6*1.3)*BG,cx=Wx/2+40,cz=Wz/2+40,AV=CFO.AV,ST=CFO.ST,topo=m.topo||'grid';
  Object.assign(o,{Wx,Wz,cx,cz,topo});
  const inside=(x,z,k)=>{k=k||1;return Math.pow(Math.abs(x-cx)/(Wx/2*k),3)+Math.pow(Math.abs(z-cz)/(Wz/2*k),3)<=1;};
  o.inside=inside;
  const segs=[],Rm=Math.min(Wx,Wz)/2;
  const bridgeC=[];let pushWet=(a,b,hw)=>segs.push({a,b,hw});
  const addSeg=(a,b,hw)=>{let t0=null,t1=null;const N=Math.max(2,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/3));
    for(let i=0;i<=N;i++){const t=i/N,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;if(inside(x,z)){if(t0===null)t0=t;t1=t;}}
    if(t0===null||t1-t0<.002)return;pushWet([a[0]+(b[0]-a[0])*t0,a[1]+(b[1]-a[1])*t0],[a[0]+(b[0]-a[0])*t1,a[1]+(b[1]-a[1])*t1],hw);};
  const poly=(pts,hw,closed)=>{for(let i=0;i<pts.length-(closed?0:1);i++)addSeg(pts[i],pts[(i+1)%pts.length],hw);};
  /* río */
  const hasR=!!m.river;let river=null,HW=0,rsd=1;
  if(hasR){HW=11+R()*4;rsd=R()<.5?-1:1;const xr=ref.river==='center'?cx+(R()-.5)*30:ref.river==='east'?cx+Wx*.3:cx+rsd*Wx*(.2+R()*.12),ph=R()*6.28,ph2=R()*6.28;
    river=[];for(let z=-60;z<=Wz+140;z+=8)river.push([xr+12*Math.sin(z*.026+ph)+6*Math.sin(z*.066+ph2),z]);}
  o.river=river;o.HW=HW;
  const rdist=(x,z)=>{if(!river)return 1e9;let d=1e9;for(let i=0;i<river.length-1;i++)d=Math.min(d,cfoDistSeg(x,z,river[i],river[i+1]));return d;};o.rdist=rdist;
  if(river)pushWet=(a,b,hw)=>{const len=Math.hypot(b[0]-a[0],b[1]-a[1]),N=Math.max(2,Math.ceil(len/2)),P=i=>[a[0]+(b[0]-a[0])*i/N,a[1]+(b[1]-a[1])*i/N],wet=[];let nw=0;
      for(let i=0;i<=N;i++){const p=P(i),w2=rdist(p[0],p[1])<HW+2;wet.push(w2);if(w2)nw++;}
      if(!nw){segs.push({a,b,hw});return;}if(nw>N*.6)return;
      let i=0;while(i<=N){let j=i;while(j+1<=N&&wet[j+1]===wet[i])j++;
        if(!wet[i]){if(j>i)segs.push({a:P(i),b:P(j),hw});}
        else if(i>0&&j<N){bridgeC.push({a:P(i-1),b:P(j+1),hw});}
        i=j+1;}};
  /* constructores de trama */
  const L=Math.hypot(Wx,Wz);
  const grid=(th,spU,spV,per,px0,pz0)=>{const cs=Math.cos(th),sn=Math.sin(th),W=(u,v)=>[px0+u*cs-v*sn,pz0+u*sn+v*cs];
    for(let i=-9;i<=9;i++){const u=i*spU+(R()-.5)*4,hw=(((i%per)+per)%per===0)?AV:ST;addSeg(W(u,-L),W(u,L),hw);}
    for(let i=-9;i<=9;i++){const v=i*spV+(R()-.5)*4,hw=(((i%per)+per)%per===0)?AV:ST;addSeg(W(-L,v),W(L,v),hw);}};
  const rings=(c0,radii,wob,gap)=>{radii.forEach((rr,k)=>{const N=44,ph=R()*6.28,gp=gap?R()*6.28:0,pts=[];
      for(let i=0;i<=N;i++){const a=i/N*6.2832,r=rr*(1+wob*Math.sin(3*a+ph)+wob*.6*Math.sin(5*a+ph*2));pts.push([c0[0]+Math.cos(a)*r*(Wx/Wz>1?1.12:1),c0[1]+Math.sin(a)*r*.95]);}
      const hw=k===1?AV:ST;if(!gap)poly(pts,hw,false);else{let cur=[];for(let i=0;i<=N;i++){const a=i/N*6.2832,d=((a-gp+9.42)%6.2832)-3.14;if(Math.abs(d)<.22&&k%2===0){if(cur.length>1)poly(cur,hw,false);cur=[];}else cur.push(pts[i]);}if(cur.length>1)poly(cur,hw,false);}});};
  const spokes=(c0,nS,r0,r1,wobAmp,hw,off)=>{for(let k=0;k<nS;k++){const a=(k+(off||0)+(R()-.5)*.28)*6.2832/nS,pts=[],per=1.5+R()*2,ph=R()*6.28,Lr=r1-r0;
      for(let s=0;s<=Lr;s+=9){const r=r0+s,w=wobAmp*Math.sin(s/Lr*per*6.28+ph)*Math.min(1,s/30),aa=a+w/Math.max(r,30);pts.push([c0[0]+Math.cos(aa)*r*(Wx/Wz>1?1.12:1),c0[1]+Math.sin(aa)*r*.95]);}
      poly(pts,hw,false);}};
  let peak=[cx,cz],A=4,sigma=.55,tilt=(R()-.5)*3;
  if(topo==='grid'){grid((ref.topo==='grid'?0:(R()-.5)*.5),66+R()*8,58+R()*8,3,cx,cz);A=ref.name&&/Solaris/.test(ref.name)?9:6;}
  else if(topo==='radial'){const Rr=Rm*1.0;rings([cx,cz],[Rr*.26,Rr*.5,Rr*.74,Rr*.96],.03,false);spokes([cx,cz],8,10,Rr*1.12,5,AV,0);spokes([cx,cz],8,Rr*.5,Rr*1.12,4,ST,.5);A=18;sigma=.5;}
  else if(topo==='organic'){const sg=hasR?-rsd:(R()<.5?-1:1);peak=[cx+sg*Wx*.14,cz-Wz*.1];A=32;sigma=.4;
    rings(peak,[Rm*.22,Rm*.45,Rm*.68,Rm*.9],.07,true);spokes(peak,6,8,Rm*1.0,9,ST,0);spokes(peak,5,Rm*.45,Rm*1.0,7,ST,.5);
    {const gs=segs.length;grid((R()-.5)*.4,62,54,3,cx-sg*Wx*.28,cz+Wz*.2);const keep=segs.slice(gs).filter(q=>{const mx=(q.a[0]+q.b[0])/2,mz=(q.a[1]+q.b[1])/2;return Math.hypot((mx-peak[0])/1.1,mz-peak[1])>Rm*.98;});segs.length=gs;keep.forEach(q=>segs.push(q));}}
  else if(topo==='linear'){const th=(R()-.5)*.5,cs=Math.cos(th),sn=Math.sin(th),W=(u,v)=>[cx+u*cs-v*sn,cz+u*sn+v*cs];addSeg(W(-L,0),W(L,0),AV);
    [-1,1,-2,2].forEach(k=>addSeg(W(-L,k*50+(R()-.5)*6),W(L,k*50+(R()-.5)*6),Math.abs(k)===1?AV*.8:ST));
    for(let i=-6;i<=6;i++)addSeg(W(i*58+(R()-.5)*8,-L),W(i*58+(R()-.5)*8,L),ST);A=9;}
  else{const th=(R()-.5)*.5;grid(th,66,58,3,cx,cz);[th+.66,th-.66].forEach(a=>addSeg([cx-Math.cos(a)*L,cz-Math.sin(a)*L],[cx+Math.cos(a)*L,cz+Math.sin(a)*L],AV));
    const pts=[];for(let i=0;i<=40;i++){const a=i/40*6.2832;pts.push([cx+Math.cos(a)*Rm*.46*(Wx/Wz>1?1.15:1),cz+Math.sin(a)*Rm*.46]);}poly(pts,ST,false);A=12;}
  {let nb=0;bridgeC.sort((x,y)=>y.hw-x.hw);bridgeC.forEach((c,i)=>{if(c.hw>=AV*.95||R()<.4||i<2){segs.push(c);nb++;}});o.bridges=nb;}
  o.A=A;o.peak=peak;o.sigma=sigma;o.tilt=tilt;
  let G=cfoPlanar(segs);const V=G.V;let E=G.E;o.dbg={segs:segs.length,V0:V.length,E0:E.length};
  if(river){const W2=HW+.5;E=E.filter(e=>rdist(V[e.a].x,V[e.a].z)>W2&&rdist(V[e.b].x,V[e.b].z)>W2);}
  o.dbg.E1=E.length;let hv=0,hd=1e9;{const us=new Set();E.forEach(e=>{us.add(e.a);us.add(e.b);});us.forEach(i=>{const v=V[i],d=Math.hypot(v.x-cx,v.z-cz)+(river&&rdist(v.x,v.z)<HW+16?40:0);if(d<hd){hd=d;hv=i;}});}
  for(let pass=0;pass<2;pass++){const deg=V.map(()=>0);E.forEach(e=>{deg[e.a]++;deg[e.b]++;});E=E.filter(e=>!((deg[e.a]===1||deg[e.b]===1)&&Math.hypot(V[e.a].x-V[e.b].x,V[e.a].z-V[e.b].z)<26&&e.a!==hv&&e.b!==hv));}
  const adj0=V.map(()=>[]);E.forEach(e=>{adj0[e.a].push(e.b);adj0[e.b].push(e.a);});
  const seen=new Set([hv]),st=[hv];while(st.length){const a=st.pop();adj0[a].forEach(b=>{if(!seen.has(b)){seen.add(b);st.push(b);}});}
  E=E.filter(e=>seen.has(e.a)&&seen.has(e.b));
  const used=new Set();E.forEach(e=>{used.add(e.a);used.add(e.b);});let ex=null,ed=0;used.forEach(i=>{const v=V[i],d=Math.hypot(v.x-cx,v.z-cz);if(d>ed&&(!river||rdist(v.x,v.z)>HW+30)){ed=d;ex=i;}});
  if(ex!==null){const v=V[ex],dx=v.x-cx,dz=v.z-cz,l=Math.hypot(dx,dz);o.exit={cx:v.x,cz:v.z,ux:dx/l,uz:dz/l};}
  o.V=V;o.E=E;o.hubV=hv;o.hub=[V[hv].x,V[hv].z];
  const nodes=[],vn=new Map(),adj=[];const nodeOf=i=>{if(!vn.has(i)){vn.set(i,nodes.length);nodes.push({wx:V[i].x/K,wz:V[i].z/K,x:V[i].x,y:V[i].z,v:i});adj.push([]);}return vn.get(i);};
  E.forEach(e=>{const A2=V[e.a],B2=V[e.b],len=Math.hypot(B2.x-A2.x,B2.z-A2.z),n=Math.max(1,Math.round(len/13));let prev=nodeOf(e.a);
    for(let i=1;i<=n;i++){let cur;if(i===n)cur=nodeOf(e.b);else{const t=i/n;nodes.push({wx:(A2.x+(B2.x-A2.x)*t)/K,wz:(A2.z+(B2.z-A2.z)*t)/K,x:0,y:0});adj.push([]);cur=nodes.length-1;}
      const d=len/n;adj[prev].push([cur,d]);adj[cur].push([prev,d]);prev=cur;}});
  o.nodes=nodes;o.adj=adj;o.hubNode=nodeOf(hv);
  return o;}
/* relieve */
function cfoEnv(o,x,z){const v=Math.pow(Math.abs(x-o.cx)/(o.Wx/2+30),2.5)+Math.pow(Math.abs(z-o.cz)/(o.Wz/2+30),2.5);return 1-cfoSm(.7,1.55,v);}
function cfoTerr(o,x,z){const e=cfoEnv(o,x,z),sx=o.sigma*o.Wx,sz=o.sigma*o.Wz;
  let h=o.A*Math.exp(-(((x-o.peak[0])/sx)**2+((z-o.peak[1])/sz)**2));
  h+=o.A*.1*cfoNoise(x*.45,z*.45,.5)+o.tilt*((x-o.cx)/o.Wx);h*=e;
  if(o.river){const d=o.rdist(x,z);h*=1-.96*Math.exp(-Math.pow(d/(o.HW+34),2));}return h;}
/* ---------- 2. construcción: máscaras, parques, edificios ---------- */
function cfoRoadStroke(g,o,fill){
  const hws=[...new Set(o.E.map(e=>e.hw))];g.lineCap=g.lineJoin='round';
  hws.forEach(hw=>{g.beginPath();o.E.forEach(e=>{if(e.hw!==hw)return;g.moveTo(o.V[e.a].x,o.V[e.a].z);g.lineTo(o.V[e.b].x,o.V[e.b].z);});g.lineWidth=2*(hw+fill);g.stroke();});
  o.V.forEach((v,i)=>{const d=o.deg[i];if(d<3)return;g.beginPath();g.arc(v.x,v.z,o.vhw[i]+fill+(fill>0?1.2:.9),0,7);g.fill();});}
function cfoBuild(m){
  const K=CFK,RS=CFO.RS,o=cfoGen(m);m.org=o;
  o.deg=o.V.map(()=>0);o.vhw=o.V.map(()=>0);o.E.forEach(e=>{o.deg[e.a]++;o.deg[e.b]++;o.vhw[e.a]=Math.max(o.vhw[e.a],e.hw);o.vhw[e.b]=Math.max(o.vhw[e.b],e.hw);});
  let X0=1e9,X1=-1e9,Z0=1e9,Z1=-1e9;o.E.forEach(e=>{for(const v of [o.V[e.a],o.V[e.b]]){X0=Math.min(X0,v.x);X1=Math.max(X1,v.x);Z0=Math.min(Z0,v.z);Z1=Math.max(Z1,v.z);}});
  const MG=70;o.x0=Math.floor(X0-MG);o.z0=Math.floor(Z0-MG);o.x1=Math.ceil(X1+MG);o.z1=Math.ceil(Z1+MG);o.ext=[X0-14,Z0-14,X1+14,Z1+14];
  const W=o.x1-o.x0,H=o.z1-o.z0,w=Math.ceil(W*RS),h=Math.ceil(H*RS);o.w=w;o.h=h;
  const mk=fn=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,w,h);g.setTransform(RS,0,0,RS,-o.x0*RS,-o.z0*RS);g.fillStyle=g.strokeStyle='#fff';fn(g);const d=g.getImageData(0,0,w,h).data,a=new Float32Array(w*h);for(let i=0;i<w*h;i++)a[i]=d[i*4]/255;return a;};
  const soft=(fn,r,th,ns,na)=>{const a=cfoBlur(mk(fn),w,h,r),out=new Float32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=a[y*w+x]+cfoNoise(o.x0+x/RS,o.z0+y/RS,ns)*na;out[y*w+x]=Math.max(0,Math.min(1,(v-th)*6+.5));}return out;};
  o.asph=mk(g=>cfoRoadStroke(g,o,0));o.side=mk(g=>cfoRoadStroke(g,o,CFO.SW));
  o.water=o.river?soft(g=>{g.lineCap=g.lineJoin='round';g.lineWidth=o.HW*2;g.beginPath();o.river.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();},5,.5,.8,.1):new Float32Array(w*h);
  const rb=o.asph.map(v=>v>.5?1:0),out=cfoEDT(rb,w,h),ins=cfoEDT(rb.map(v=>v?0:1),w,h);o.sdf=new Float32Array(w*h);for(let i=0;i<w*h;i++)o.sdf[i]=(rb[i]?-ins[i]:out[i])/RS;
  const R=cfoRng(m.id+'|parks'),nPark=Math.max(2,Math.min(6,Math.round(m.cells.filter(c=>c.t==='park').length/3))),cand=[];
  for(let z=o.z0+10;z<o.z1-10;z+=6)for(let x=o.x0+10;x<o.x1-10;x+=6){if(!o.inside(x,z,.92))continue;const i=cfoIdx(o,x,z),s=o.sdf[i];if(s>14&&o.water[i]<.05&&(!o.river||o.rdist(x,z)>o.HW+s))cand.push({x,z,s:s+R()*4});}
  cand.sort((a,b)=>b.s-a.s);o.parks=[];for(const c of cand){if(o.parks.length>=nPark)break;if(o.parks.every(p=>Math.hypot(p.x-c.x,p.z-c.z)>p.r+c.s+30))o.parks.push({x:c.x,z:c.z,r:Math.min(c.s-.5,18+R()*10)});}
  o.plazas=(m.cap||cfoHash(m.id+'pl')<.3)?[{x:o.hub[0],z:o.hub[1],r:13}]:[];
  o.park=soft(g=>{o.parks.forEach(p=>{g.beginPath();g.arc(p.x,p.z,p.r,0,7);g.fill();});},3,.5,1,.14);
  o.plaza=soft(g=>{o.plazas.forEach(p=>{g.beginPath();g.arc(p.x,p.z,p.r,0,7);g.fill();});},2,.5,1.3,.05);
  const walk=new Uint8Array(w*h);for(let i=0;i<w*h;i++){const wlk=o.side[i]>.5||o.park[i]>.55||o.plaza[i]>.55,wt=o.water[i]>.5&&o.asph[i]<.4;walk[i]=(wlk&&!wt)?1:0;}
  const inv=new Uint8Array(w*h);for(let i=0;i<w*h;i++)inv[i]=walk[i]?0:1;const ed=cfoEDT(inv,w,h);o.walk=new Uint8Array(w*h);for(let i=0;i<w*h;i++)o.walk[i]=ed[i]>=.5*RS?1:0;
  const bl=a=>cfoBlur(a,w,h,1),bA=bl(o.asph),bP=bl(o.park),bZ=bl(o.plaza),bW=bl(o.water),hh=new Float32Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,wx=o.x0+x/RS,wz=o.z0+y/RS,t=cfoTerr(o,wx,wz),c=cfoEnv(o,wx,wz);let v=t+.15*Math.min(1,c*1.6);v+=(t+.04-v)*bP[i];v+=(t+.06-v)*bZ[i];v+=(t-v)*bA[i];v+=(t-1.7-v)*bW[i]*(1-bA[i]);hh[i]=v;}
  o.hh=hh;
  cfoLots(m,o);cfoPlat(o);
  return o;}
function cfoIdx(o,x,z){const i=Math.floor((x-o.x0)*CFO.RS),j=Math.floor((z-o.z0)*CFO.RS);return (i<0||j<0||i>=o.w||j>=o.h)?-1:j*o.w+i;}
function cfoWalk(x,z){const m=CW&&CW.m,o=m&&m.org;if(!o||!o.walk)return false;const i=cfoIdx(o,x,z);return i>=0&&o.walk[i]===1;}
function cfoH(x,z){const m=CW&&CW.m,o=m&&m.org;if(!o||!o.hh)return .28;const fx=(x-o.x0)*CFO.RS-.5,fz=(z-o.z0)*CFO.RS-.5,i=Math.floor(fx),j=Math.floor(fz);if(i<0||j<0||i>=o.w-1||j>=o.h-1)return .04;
  const a=fx-i,b=fz-j,H=o.hh,k=j*o.w+i;return (H[k]*(1-a)+H[k+1]*a)*(1-b)+(H[k+o.w]*(1-a)+H[k+o.w+1]*a)*b;}
function cfoSdf(x,z){const m=CW&&CW.m,o=m&&m.org;if(!o||!o.sdf)return 9;const i=cfoIdx(o,x,z);return i<0?99:o.sdf[i];}
function cfSnapW(x,z,lo,hi){lo=lo==null?.9:lo;hi=hi==null?2.9:hi;const m=CW&&CW.m;if(!m||!m.org||!m.org.sdf)return [x,z];
  for(let it=0;it<4;it++){const d=cfoSdf(x,z);if(d>=lo&&d<=hi)break;const gx=cfoSdf(x+.5,z)-cfoSdf(x-.5,z),gz=cfoSdf(x,z+.5)-cfoSdf(x,z-.5),l=Math.hypot(gx,gz);if(l<.05)break;const t=(d<lo?lo:hi)-d;x+=gx/l*t;z+=gz/l*t;}return [x,z];}
/* ---------- 3. manzanas: solares frente a la calle ---------- */
function cfoRectHit(a,b,mg){
  const ax=[[a.tx,a.tz],[-a.tz,a.tx],[b.tx,b.tz],[-b.tz,b.tx]],dx=b.x-a.x,dz=b.z-a.z;
  for(const [ux,uz] of ax){const ra=a.hw*Math.abs(a.tx*ux+a.tz*uz)+a.hd*Math.abs(-a.tz*ux+a.tx*uz),rb=b.hw*Math.abs(b.tx*ux+b.tz*uz)+b.hd*Math.abs(-b.tz*ux+b.tx*uz);if(Math.abs(dx*ux+dz*uz)>ra+rb+mg)return false;}return true;}
function cfoLots(m,o){
  const K=CFK,R=cfoRng(m.id+'|lots'),V=o.V,SW=CFO.SW,lots=[],hashG={};
  const oc=m.cells.filter(c=>(c.t==='res'||c.t==='poi'||c.t==='lm')&&c.use);let ax0=1e9,ax1=-1e9,az0=1e9,az1=-1e9;m.cells.forEach(c=>{ax0=Math.min(ax0,c.wx*K);ax1=Math.max(ax1,c.wx*K);az0=Math.min(az0,c.wz*K);az1=Math.max(az1,c.wz*K);});
  const oldAt=(x,z)=>{const ox=ax0+(x-(o.cx-o.Wx/2))/o.Wx*(ax1-ax0),oz=az0+(z-(o.cz-o.Wz/2))/o.Wz*(az1-az0);let b=null,bd=1e9;for(const c of oc){const d=(c.wx*K-ox)**2+(c.wz*K-oz)**2;if(d<bd){bd=d;b=c;}}return b;};
  const hexQR=(x,z)=>{const xs=x/K,zs=z/K,q=xs/1.5,r=zs/Math.sqrt(3)-q/2;return [Math.round(q),Math.round(r)];};
  const gk=(x,z)=>Math.floor(x/24)+','+Math.floor(z/24),addH=l=>{const k=gk(l.rc.x,l.rc.z);(hashG[k]||(hashG[k]=[])).push(l);},
    hit=r=>{const gx=Math.floor(r.x/24),gz=Math.floor(r.z/24);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=hashG[(gx+i)+','+(gz+j)];if(l)for(const q of l)if(cfoRectHit(r,q.rc,.7))return true;}return false;};
  const free=r=>{const cs=[[0,0],[1,1],[1,-1],[-1,1],[-1,-1],[1,0],[-1,0],[0,1],[0,-1]];for(const [a,b] of cs){const x=r.x+r.tx*r.hw*a-r.tz*r.hd*b,z=r.z+r.tz*r.hw*a+r.tx*r.hd*b,i=cfoIdx(o,x,z);if(i<0)return false;
      if(o.sdf[i]<SW+.8||o.water[i]>.25||o.park[i]>.25||o.plaza[i]>.25||!o.inside(x,z,1.02))return false;}return true;};
  const mkLot=(r,fx,fz,hw,back)=>{const ry=Math.atan2(fx,fz),[q,rr]=hexQR(r.x,r.z),old=oldAt(r.x,r.z)||{},dh=Math.hypot(r.x-o.hub[0],r.z-o.hub[1])/17,dnn=Math.max(0,Math.min(1,1-Math.hypot(r.x-o.hub[0],r.z-o.hub[1])/(Math.min(o.Wx,o.Wz)*.42)));
    return {t:'res',i:3000+lots.length,q,r:rr,wx:r.x/K,wz:r.z/K,ox:r.x,oz:r.z,ory:ry,fx:null,fz:null,fry:ry,lw:r.hw*2,use:dnn>.4?(R()<.85?'office':'apt'):(old.use||'apt'),dn:old.dn,dnx:old.dnx,rich:old.rich!=null?old.rich:.5,age:old.age!=null?old.age:.5,dc:dnn>.4?.05:(old.dc||.5),dnn,dh,back:!!back,ehw:hw};};
  o.E.forEach((e,ei)=>{const A2=V[e.a],B2=V[e.b],len=Math.hypot(B2.x-A2.x,B2.z-A2.z),ux=(B2.x-A2.x)/len,uz=(B2.z-A2.z)/len;
    for(const s of [1,-1]){const nx=-uz*s,nz=ux*s;let t=2;while(t<len-2){let w=12.5+R()*4.5,placed=false;
        for(let k=0;k<4&&!placed;k++){const tc=t+w/2;if(tc+w/2>len+4)break;const sx=A2.x+ux*tc,sz=A2.z+uz*tc,D=12,off=e.hw+SW+1.3+D/2,rc={x:sx+nx*off,z:sz+nz*off,tx:ux,tz:uz,hw:w/2,hd:D/2};
          if(free(rc)&&!hit(rc)){const go=e.hw+SW+1.3+3.45,l=mkLot({x:sx+nx*go,z:sz+nz*go,hw:w/2},-nx,-nz,e.hw);l.rc=rc;l.edge=ei;l.side=s;lots.push(l);addH(l);placed=true;t+=w+.8;}else w=Math.max(8.5,w-2.5);}
        if(!placed)t+=3;}}});
  for(let z=o.z0+12;z<o.z1-12;z+=7)for(let x=o.x0+12;x<o.x1-12;x+=7){const jx=x+(R()-.5)*5,jz=z+(R()-.5)*5,i=cfoIdx(o,jx,jz);if(i<0)continue;const s=o.sdf[i];if(s<14||s>60||R()<.1)continue;
    const gx=cfoSdf(jx+1,jz)-cfoSdf(jx-1,jz),gz=cfoSdf(jx,jz+1)-cfoSdf(jx,jz-1),gl=Math.hypot(gx,gz);if(gl<.3)continue;const fx=-gx/gl,fz=-gz/gl,rc={x:jx,z:jz,tx:-fz,tz:fx,hw:6+R()*2.5,hd:5.5+R()*1.5};
    if(free(rc)&&!hit(rc)){const l=mkLot({x:jx,z:jz,hw:rc.hw},fx,fz,4.3,true);l.rc=rc;lots.push(l);addH(l);}}
  const pois=m.cells.filter(c=>c.t==='poi'||c.t==='lm'),front=lots.filter(l=>!l.back&&l.lw>=12);const chosen=[];
  const pick=()=>{let best=null,bs=-1e9;for(const l of front){if(l.poi)continue;let d=1e9;for(const c of chosen)d=Math.min(d,Math.hypot(c.ox-l.ox,c.oz-l.oz));if(!chosen.length)d=-Math.hypot(l.ox-o.hub[0],l.oz-o.hub[1]);const sc=chosen.length?d+R()*16:d;if(best===null||sc>bs){bs=sc;best=l;}}return best;};
  pois.forEach(c=>{const l=pick();if(!l)return;l.poi=true;chosen.push(l);
    Object.assign(c,{wx:l.ox/K,wz:l.oz/K,ox:l.ox,oz:l.oz,ory:l.ory,fry:l.fry,dh:l.dh,back:false,lw:l.lw,rc:l.rc,edge:l.edge,ehw:l.ehw});
    c.fx=l.ox+Math.sin(l.ory)*(3.45+1.9);c.fz=l.oz+Math.cos(l.ory)*(3.45+1.9);});
  o.lots=lots.filter(l=>!l.poi).concat(pois.filter(c=>c.rc));
  o.lots.forEach(l=>{if(l.t==='res'){l.fx=l.ox+Math.sin(l.ory)*5.3;l.fz=l.oz+Math.cos(l.ory)*5.3;}});
  const nn=(x,z)=>{let b=0,bd=1e9;o.nodes.forEach((n,i)=>{const d=(n.wx*K-x)**2+(n.wz*K-z)**2;if(d<bd){bd=d;b=i;}});return b;};
  pois.forEach(c=>{if(c.fx!=null)c.onode=nn(c.fx,c.fz);});
  const pb=pois.find(c=>c.id==='puerto'&&c.onode!=null)||pois.find(c=>c.onode!=null);o.start=pb?pb.onode:o.hubNode;
  o.lots.forEach(l=>{const r=l.rc,ys=[];for(const a of [-1,0,1])for(const b of [-1,0,1])ys.push(cfoH(r.x+r.tx*r.hw*a-r.tz*r.hd*b,r.z+r.tz*r.hw*a+r.tx*r.hd*b));l.y0=Math.max(...ys);l.y1=Math.min(...ys);});
}
function cfoPlat(o){/* terrazas: cada parcela se nivela a la cota de su fachada */
  const RS=CFO.RS;o.lots.forEach(l=>{const r=l.rc;if(!r)return;const fx=Math.sin(l.ory),fz=Math.cos(l.ory),y=cfoH(r.x+fx*r.hd*.9,r.z+fz*r.hd*.9);
    const ex=r.hw+1,ez=r.hd+1.2,R2=Math.hypot(ex,ez);
    for(let z=Math.floor((r.z-R2-o.z0)*RS);z<=Math.ceil((r.z+R2-o.z0)*RS);z++)for(let x=Math.floor((r.x-R2-o.x0)*RS);x<=Math.ceil((r.x+R2-o.x0)*RS);x++){
      if(x<0||z<0||x>=o.w||z>=o.h)continue;const i=z*o.w+x;if(o.side[i]>.3||o.asph[i]>.3||o.park[i]>.2||o.plaza[i]>.2||o.water[i]>.2)continue;
      const wx=o.x0+x/RS-r.x,wz=o.z0+z/RS-r.z,a=wx*r.tx+wz*r.tz,b=-wx*r.tz+wz*r.tx;if(Math.abs(a)<=ex&&Math.abs(b)<=ez)o.hh[i]=y;}
    l.y0=y;l.y1=y;});
  /* emplazamiento del castillo: punto alto, libre de parcelas, calles y agua */
  const R=cfoRng(o.id+'|castle');let best=null,bs=-1e9;
  for(let z=o.z0+30;z<o.z1-30;z+=6)for(let x=o.x0+30;x<o.x1-30;x+=6){if(!o.inside(x,z,.8))continue;const i=cfoIdx(o,x,z);if(i<0||o.sdf[i]<9||o.water[i]>.02||o.park[i]>.1||o.plaza[i]>.1)continue;
    let ok=true;for(const l of o.lots){if(Math.hypot(l.rc.x-x,l.rc.z-z)<24){ok=false;break;}}if(!ok)continue;const sc=cfoH(x,z)+R()*2-Math.hypot(x-o.hub[0],z-o.hub[1])*.01;if(sc>bs){bs=sc;best={x,z};}}
  if(best&&cfoH(best.x,best.z)>5){const y=cfoH(best.x,best.z),RR=15;best.y=y;o.castle=best;
    for(let zz=Math.floor((best.z-RR-o.z0)*RS);zz<=Math.ceil((best.z+RR-o.z0)*RS);zz++)for(let xx=Math.floor((best.x-RR-o.x0)*RS);xx<=Math.ceil((best.x+RR-o.x0)*RS);xx++){if(xx<0||zz<0||xx>=o.w||zz>=o.h)continue;const d=Math.hypot(o.x0+xx/RS-best.x,o.z0+zz/RS-best.z);if(d>RR||o.side[zz*o.w+xx]>.3)continue;o.hh[zz*o.w+xx]=y;}
    best.fx=o.hub[0]-best.x;best.fz=o.hub[1]-best.z;const fl=Math.hypot(best.fx,best.fz)||1;best.fx/=fl;best.fz/=fl;}
}
function cfoBld(c){if(c.ox==null)return null;return {x:c.ox,z:c.oz,ry:c.ory,y:(c.y0!=null?c.y0:cfoH(c.ox,c.oz))+.3};}
function cfoDoor(c){return c.fx!=null?[c.fx,c.fz]:[c.wx*CFK,c.wz*CFK];}
function cfoCell(m,x,z){let b=null,bd=900;for(const l of m.org.lots){const d=(l.ox-x)**2+(l.oz-z)**2;if(d<bd){bd=d;b=l;}}return b;}
function cfSpots(m){const o=m.org;if(o.spots)return o.spots;const sp=[];let k=0;
  o.nodes.forEach(n=>{if(cfoWalk(n.wx*CFK,n.wz*CFK))sp.push({i:9000+k++,wx:n.wx,wz:n.wz,t:'road',rd:true});});
  o.parks.forEach(p=>sp.push({i:9000+k++,wx:p.x/CFK,wz:p.z/CFK,t:'park'}));o.plazas.forEach(p=>sp.push({i:9000+k++,wx:p.x/CFK,wz:p.z/CFK,t:'plaza'}));
  return o.spots=sp;}
function cfEdges(m){
  if(!m.org){const out=[];m.cells.filter(c=>c.rd).forEach(c=>{const [cx,cz]=cfWorld(c);for(let d=0;d<6;d++){const nb=m.at[hk(c.q+DIRS[d][0],c.r+DIRS[d][1])];if(nb&&nb.rd)continue;if(nb&&(nb.br||nb.t==='w'))continue;const [ex,ez]=toPx(DIRS[d][0],DIRS[d][1]),l=Math.hypot(ex,ez);out.push({i:c.i,d,cx,cz,nx:ex/l,nz:ez/l});}});return out;}
  const o=m.org;if(o.sides)return o.sides;const R=cfoRng(m.id+'|sides'),out=[];let id=0;
  o.E.forEach((e,ei)=>{const A2=o.V[e.a],B2=o.V[e.b],len=Math.hypot(B2.x-A2.x,B2.z-A2.z),ux=(B2.x-A2.x)/len,uz=(B2.z-A2.z)/len,lead=e.hw+CFO.SW+2;
    for(const s of [1,-1]){const nx=-uz*s,nz=ux*s;for(let t=lead+R()*6;t<len-lead;t+=11+R()*5){const off=e.hw+CFO.SW*.55,px=A2.x+ux*t+nx*off,pz=A2.z+uz*t+nz*off;if(!cfoWalk(px,pz))continue;
      id++;out.push({i:ei*53+id,d:(s>0?0:1)+(id%3)*2,cx:px-nx*7.4,cz:pz-nz*7.4,nx,nz});}}});
  return o.sides=out;}
/* ---------- 4. textura y malla del suelo ---------- */
function cfoTex(m){
  const o=m.org,sm=(typeof cfmSmall==='function')&&cfmSmall(),TS=sm?3:5,W=o.x1-o.x0,H=o.z1-o.z0,cv=document.createElement('canvas');cv.width=Math.ceil(W*TS);cv.height=Math.ceil(H*TS);
  const g=cv.getContext('2d');g.setTransform(TS,0,0,TS,-o.x0*TS,-o.z0*TS);g.lineCap=g.lineJoin='round';
  g.fillStyle='#53663a';g.fillRect(o.x0,o.z0,W,H);
  for(let i=0;i<1100;i++){const x=o.x0+cfoHash(m.id+'a'+i)*W,z=o.z0+cfoHash(m.id+'b'+i)*H,r=3+cfoHash(m.id+'c'+i)*11;g.fillStyle=['#4c6234','#5b7040','#5f6a3a','#476030','#3f5a2e'][i%5];g.globalAlpha=.32;g.beginPath();g.arc(x,z,r,0,7);g.fill();}g.globalAlpha=1;
  const layer=(a,fn)=>{const l=document.createElement('canvas');l.width=o.w;l.height=o.h;const lg=l.getContext('2d'),id=lg.createImageData(o.w,o.h);for(let y=0;y<o.h;y++)for(let x=0;x<o.w;x++){const i=y*o.w+x,v=a[i];if(v<.01)continue;const c=fn(x,y,v);id.data[i*4]=c[0];id.data[i*4+1]=c[1];id.data[i*4+2]=c[2];id.data[i*4+3]=Math.round(255*Math.min(1,v));}
    lg.putImageData(id,0,0);g.save();g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(l,0,0,o.w,o.h,0,0,cv.width,cv.height);g.restore();};
  const env=new Float32Array(o.w*o.h);for(let y=0;y<o.h;y++)for(let x=0;x<o.w;x++)env[y*o.w+x]=Math.min(1,cfoEnv(o,o.x0+x/CFO.RS,o.z0+y/CFO.RS)*1.5);
  layer(env,()=>[140,144,150]);
  const rr=(l,col,a,ex,ey)=>{const r=l.rc;g.save();g.translate(r.x,r.z);g.rotate(Math.atan2(r.tz,r.tx));g.fillStyle=col;g.globalAlpha=a;g.fillRect(-r.hw-(ex||0),-r.hd-(ey||0),(r.hw+(ex||0))*2,(r.hd+(ey||0))*2);g.restore();};
  o.lots.forEach(l=>{const u=l.use,col=(u==='villa'||u==='house')?'#5d7d45':u==='slum'?'#756450':u==='ind'?'#4b4f55':u==='old'?'#8a8173':'#979ba2';rr(l,col,l.back?.5:.9,l.back?1.2:2.2,l.back?1.2:3);});
  o.lots.forEach(l=>rr(l,'#3d4047',.42,-.5,-.5));
  layer(o.park,(x,y)=>{const n=cfoNoise(o.x0+x/CFO.RS,o.z0+y/CFO.RS,2.2);return [58+n*20|0,118+n*26|0,56+n*14|0];});
  layer(o.plaza,(x,y)=>{const n=cfoNoise(o.x0+x/CFO.RS,o.z0+y/CFO.RS,3);return [196+n*12|0,200+n*12|0,206+n*12|0];});
  const wb=cfoBlur(o.water,o.w,o.h,5),mud=new Float32Array(o.w*o.h);for(let i=0;i<mud.length;i++)mud[i]=Math.min(1,wb[i]*1.7);
  layer(mud,()=>[96,88,70]);layer(o.water,()=>[38,92,126]);
  g.save();const tile=document.createElement('canvas');tile.width=tile.height=64;const tg=tile.getContext('2d');tg.fillStyle='#b4b6b8';tg.fillRect(0,0,64,64);tg.strokeStyle='rgba(60,64,70,.38)';tg.lineWidth=2;tg.strokeRect(1,1,63,63);const pat=g.createPattern(tile,'repeat');if(pat.setTransform)pat.setTransform(new DOMMatrix().scale(1.5/64,1.5/64));
  g.strokeStyle=g.fillStyle='#5b5e63';cfoRoadStroke(g,o,CFO.SW+.28);
  g.strokeStyle=g.fillStyle=pat;cfoRoadStroke(g,o,CFO.SW);
  g.strokeStyle=g.fillStyle='#3a3b3f';cfoRoadStroke(g,o,0);
  o.E.forEach(e=>{const A2=o.V[e.a],B2=o.V[e.b],len=Math.hypot(B2.x-A2.x,B2.z-A2.z),ux=(B2.x-A2.x)/len,uz=(B2.z-A2.z)/len,nx=-uz,nz=ux,ta=o.deg[e.a]>=3?o.vhw[e.a]+3.4:2,tb=len-(o.deg[e.b]>=3?o.vhw[e.b]+3.4:2);if(tb-ta<6)return;
    const p=(t,d)=>[A2.x+ux*t+nx*d,A2.z+uz*t+nz*d];g.lineCap='butt';
    g.strokeStyle='#cfcfc6';g.lineWidth=.14;g.setLineDash([]);for(const d of [e.hw-.5,-(e.hw-.5)]){const a=p(ta,d),b=p(tb,d);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();}
    g.strokeStyle='#d9b64a';g.lineWidth=.15;g.setLineDash([2.6,3.2]);const a=p(ta,0),b=p(tb,0);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();g.setLineDash([]);
    [[e.a,ux,uz],[e.b,-ux,-uz]].forEach(([vi,dx,dz])=>{if(o.deg[vi]<3||len<26)return;const d0=o.vhw[vi]+4.3,cxp=o.V[vi].x+dx*d0,czp=o.V[vi].z+dz*d0;g.fillStyle='#e6e4da';
      for(let q=-e.hw+.5;q<=e.hw-.4;q+=.8){g.save();g.translate(cxp-dz*q,czp+dx*q);g.rotate(Math.atan2(dz,dx));g.fillRect(-1.4,-.28,2.8,.56);g.restore();}});});
  g.restore();
  const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;return {tex:t,W,H,cv};}
function cfoDetailTex(){if(cfoDetailTex.t)return cfoDetailTex.t;const s=256,cv=document.createElement('canvas');cv.width=cv.height=s;const g=cv.getContext('2d'),id=g.createImageData(s,s);
  for(let i=0;i<s*s;i++){const x=i%s,y=i/s|0,n=.5+.2*Math.sin(x*.4)*Math.sin(y*.37)+(Math.random()-.5)*.55,v=Math.max(0,Math.min(255,n*255));id.data[i*4]=id.data[i*4+1]=id.data[i*4+2]=v;id.data[i*4+3]=255;}
  g.putImageData(id,0,0);const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return cfoDetailTex.t=t;}
function cfoGround(m,by){
  const o=cfoBuild(m),T=cfoTex(m);CF.groundTex=T;const sm=(typeof cfmSmall==='function')&&cfmSmall(),GS=sm?1.6:1,W=o.x1-o.x0,H=o.z1-o.z0,nx=Math.ceil(W/GS)+1,nz=Math.ceil(H/GS)+1;
  const pos=new Float32Array(nx*nz*3),uv=new Float32Array(nx*nz*2),idx=new Uint32Array((nx-1)*(nz-1)*6);
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=Math.min(o.x1,o.x0+i*GS),z=Math.min(o.z1,o.z0+j*GS),k=j*nx+i;pos[k*3]=x;pos[k*3+1]=cfoH(x,z);pos[k*3+2]=z;uv[k*2]=(x-o.x0)/W;uv[k*2+1]=1-(z-o.z0)/H;}
  let q=0;for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i,b=a+1,c=a+nx,d=c+1;idx[q++]=a;idx[q++]=c;idx[q++]=b;idx[q++]=b;idx[q++]=c;idx[q++]=d;}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.setIndex(new THREE.BufferAttribute(idx,1));geo.computeVertexNormals();
  const mat=new THREE.MeshStandardMaterial({map:T.tex,roughness:.95,metalness:0}),det=cfoDetailTex(),dsx=W/2.2,dsz=H/2.2;
  const wd=new Uint8Array(o.w*o.h);for(let j=0;j<o.h;j++)for(let i=0;i<o.w;i++)wd[(o.h-1-j)*o.w+i]=Math.round(255*Math.min(1,o.asph[j*o.w+i]));
  const wetT=new THREE.DataTexture(wd,o.w,o.h,THREE.RedFormat,THREE.UnsignedByteType);wetT.minFilter=wetT.magFilter=THREE.LinearFilter;wetT.needsUpdate=true;
  mat.onBeforeCompile=sh=>{sh.uniforms.cfoDet={value:det};sh.uniforms.cfoWet={value:wetT};sh.fragmentShader='uniform sampler2D cfoDet;uniform sampler2D cfoWet;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb*=(texture2D(cfoDet,vUv*vec2('+dsx.toFixed(2)+','+dsz.toFixed(2)+')).rgb*1.15+.2);')
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n float cfoW=texture2D(cfoWet,vUv).r*(.62+.38*smoothstep(.3,.7,texture2D(cfoDet,vUv*vec2('+(dsx*.09).toFixed(2)+','+(dsz*.09).toFixed(2)+')).r));roughnessFactor=mix(roughnessFactor,.14,cfoW);diffuseColor.rgb*=1.-cfoW*.55;')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n float cfoF=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.6);totalEmissiveRadiance+=cfoW*(vec3(.012,.01,.025)+cfoF*vec3(.2,.13,.2));');};
  const ground=new THREE.Mesh(geo,mat);ground.userData.org=1;CF.root.add(ground);CF.ground=ground;
  const wm=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshStandardMaterial({color:'#2d6a98',roughness:.15,metalness:.3,emissive:'#12425f',emissiveIntensity:.55,transparent:true,opacity:.86}));wm.rotation.x=-Math.PI/2;wm.position.set((o.x0+o.x1)/2,-.55,(o.z0+o.z1)/2);wm.userData.org=1;CF.root.add(wm);
  const far=new THREE.Mesh(new THREE.PlaneGeometry(2600,2600),new THREE.MeshStandardMaterial({color:'#4b5f35',roughness:1}));far.rotation.x=-Math.PI/2;far.position.set((o.x0+o.x1)/2,-.02,(o.z0+o.z1)/2);far.userData.org=1;CF.root.add(far);
  by.park=[];by.plaza=[];let k=0;o.parks.forEach(p=>{for(let x=-p.r;x<=p.r;x+=13)for(let z=-p.r;z<=p.r;z+=13){if(Math.hypot(x,z)<p.r-2){const px=p.x+x+(cfoHash('t'+k)-.5)*5,pz=p.z+z+(cfoHash('u'+k)-.5)*5;if(cfoWalk(px,pz))by.park.push({i:7000+k,wx:px/CFK,wz:pz/CFK,t:'park'});k++;}}});
  o.plazas.forEach((p,i)=>by.plaza.push({i:7900+i,wx:p.x/CFK,wz:p.z/CFK,t:'plaza'}));
  m.hexNodes=m.hexNodes||{nodes:m.nodes,adj:m.adj,start:m.start,hubni:m.hub.ni};m.nodes=o.nodes;m.adj=o.adj;m.start=o.start;m.hub.ni=o.hubNode;
  CF.ext=o.ext;CF.orgOn=true;return true;}
function cfoForest(m){
  const o=m.org;if(typeof cfcTreeTpl!=='function')return;const tpls=['tree1','tree2'].map(cfcTreeTpl).filter(Boolean);if(!tpls.length)return;
  const R=cfoRng(m.id+'|forest'),pts=[];for(let n=0;n<2600&&pts.length<300;n++){const x=o.x0+R()*(o.x1-o.x0),z=o.z0+R()*(o.z1-o.z0),i=cfoIdx(o,x,z);if(i<0)continue;if(o.sdf[i]<26||o.water[i]>.05||o.side[i]>.1||o.plaza[i]>.05)continue;if(o.inside(x,z,.8)&&R()<.55)continue;pts.push({x,z,y:cfoH(x,z),s:4.5+R()*3});}
  const buckets={};pts.forEach((t,i)=>{const v=i%tpls.length,key=v+':'+Math.floor(t.x/70)+':'+Math.floor(t.z/70);(buckets[key]||(buckets[key]={v,list:[]})).list.push(t);});
  const d=new THREE.Object3D(),mt=new THREE.Matrix4();
  for(const k in buckets){const {v,list}=buckets[k];tpls[v].parts.forEach(pt=>{const im=new THREE.InstancedMesh(pt.geo,pt.mat,list.length);list.forEach((t,i)=>{d.position.set(t.x,t.y,t.z);d.rotation.set(0,hash2(Math.round(t.x),Math.round(t.z),9)*6.283,0);d.scale.set(t.s,t.s,t.s);d.updateMatrix();mt.copy(d.matrix).multiply(pt.m);im.setMatrixAt(i,mt);});
    im.instanceMatrix.needsUpdate=true;im.frustumCulled=false;im.userData.cx=list[0].x;im.userData.cz=list[0].z;im.userData.far=1;(CF.treeIM||(CF.treeIM=[])).push(im);CF.root.add(im);});}}
function cfoMini(){const m=CW.m,o=m.org,e=CF.ext,S2=2,W=Math.ceil((e[2]-e[0])*S2),H=Math.ceil((e[3]-e[1])*S2),cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
  g.fillStyle='#0d121a';g.fillRect(0,0,W,H);const T=CF.groundTex;
  if(T&&T.cv)g.drawImage(T.cv,(e[0]-o.x0)/(o.x1-o.x0)*T.cv.width,(e[1]-o.z0)/(o.z1-o.z0)*T.cv.height,(e[2]-e[0])/(o.x1-o.x0)*T.cv.width,(e[3]-e[1])/(o.z1-o.z0)*T.cv.height,0,0,W,H);
  g.save();g.setTransform(S2,0,0,S2,-e[0]*S2,-e[1]*S2);o.lots.forEach(l=>{const r=l.rc;g.save();g.translate(r.x,r.z);g.rotate(Math.atan2(r.tz,r.tx));g.fillStyle=(l.t==='poi'||l.t==='lm')?'#e8c36a':'rgba(38,44,58,.85)';g.fillRect(-r.hw+.6,-r.hd+.6,(r.hw-.6)*2,(r.hd-.6)*2);g.restore();});g.restore();
  CF.mb=cv;CF.mbS=S2;}
function cfoTrack(){if(!CF.orgOn||!CW||!CW.m||!CW.m.org)return;
  try{if((CF.cullK=((CF.cullK||0)+1)%12)===0&&CF.blds){const lim=(typeof cfmSmall==='function'&&cfmSmall())?190:300,px=CF.car&&CF.car.g?CF.car.g.position.x:CF.px,pz=CF.car&&CF.car.g?CF.car.g.position.z:CF.pz;for(const g of CF.blds)g.visible=Math.hypot(g.position.x-px,g.position.z-pz)<lim;}
  for(const p of CF.peds||[])if(p.g&&!p.dead)p.g.position.y=cfoH(p.x,p.z);
    if(typeof CFA!=='undefined'){for(const c of CFA.cars||[])if(c.g)c.g.position.y=cfoH(c.x,c.z)+.58;for(const c of CFA.cops||[])if(c.g&&c.x!=null)c.g.position.y=cfoH(c.x,c.z)+(c.dy||0);}
    for(const o of CF.marks||[]){const h=cfoH(o.x,o.z);if(o.ring)o.ring.position.y=h+.12;if(o.sp)o.sp.position.y=h+(o.y||8);if(o.guy)o.guy.position.y=h;}}catch(e){}}

{const _f=cfBuildWorld;cfBuildWorld=function(){const r=_f.apply(this,arguments);try{if(CF.orgOn)cfoForest(CW.m);}catch(e){console.warn('forest',e);}return r;};}
{const _s=cfStep;cfStep=function(){const r=_s.apply(this,arguments);cfoTrack();return r;};}

/* ---------- 5. look nocturno: barandillas de neon, torii, banderines, farolillos, cerezos, naves ---------- */
function cfoLook(m){
  const o=m.org,R=cfoRng(m.id+'|look'),root=CF.root,SW=CFO.SW,sm=(typeof cfmSmall==='function')&&cfmSmall();CF.lookObjs=[];
  const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),P=new THREE.Vector3(),S=new THREE.Vector3(),col=new THREE.Color();
  const mk=(geo,mat,arr)=>{if(!arr.length)return;const im=new THREE.InstancedMesh(geo,mat,arr.length);arr.forEach((a,i)=>{Q.setFromAxisAngle(Y,a.ry||0);M4.compose(P.set(a.x,a.y,a.z),Q,S.set(a.sx||1,a.sy||1,a.sz||1));im.setMatrixAt(i,M4);if(a.c!=null)im.setColorAt(i,col.setHex(a.c));});im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.frustumCulled=false;im.userData.org=1;root.add(im);CF.lookObjs.push(im);return im;};
  /* barandillas donde el terreno cae junto a la calle */
  const rails=[],posts=[],NEON=[0x35e6ff,0xff3fa4,0xffa63a],neon=NEON[Math.floor(R()*3)];
  o.E.forEach(e=>{const A2=o.V[e.a],B2=o.V[e.b],len=Math.hypot(B2.x-A2.x,B2.z-A2.z),ux=(B2.x-A2.x)/len,uz=(B2.z-A2.z)/len,lead=e.hw+SW+3;
    for(const sd of [1,-1]){const nx=-uz*sd,nz=ux*sd,off=e.hw+SW+.3;for(let t=lead;t<len-lead-3;t+=3){
      const mx=A2.x+ux*(t+1.5)+nx*off,mz=A2.z+uz*(t+1.5)+nz*off,h=cfoH(mx,mz),ho=cfoH(mx+nx*3.5,mz+nz*3.5);if(ho>h-1.3||!cfoWalk(mx-nx*1.2,mz-nz*1.2)||rails.length>2600)continue;
      rails.push({x:mx,y:h+.9,z:mz,ry:-Math.atan2(uz,ux),sx:1,c:neon});rails.push({x:mx,y:h+.5,z:mz,ry:-Math.atan2(uz,ux),sx:1,c:0x2a2d35});
      posts.push({x:A2.x+ux*t+nx*off,y:h+.5,z:A2.z+uz*t+nz*off});}}});
  mk(new THREE.BoxGeometry(3,.1,.1),new THREE.MeshBasicMaterial({color:0xffffff}),rails);
  mk(new THREE.BoxGeometry(.14,1.1,.14),new THREE.MeshStandardMaterial({color:0x2a2d35,roughness:.6,metalness:.3}),posts);
  /* torii sobre avenidas largas */
  const av=o.E.filter(e=>e.hw>=CFO.AV*.9&&Math.hypot(o.V[e.b].x-o.V[e.a].x,o.V[e.b].z-o.V[e.a].z)>70).sort(()=>R()-.5).slice(0,3),red=new THREE.MeshStandardMaterial({color:0xb3262a,roughness:.6,emissive:0x3a0608,emissiveIntensity:.5}),blk=new THREE.MeshStandardMaterial({color:0x1c1a1c,roughness:.7});
  av.forEach(e=>{const A2=o.V[e.a],B2=o.V[e.b],len=Math.hypot(B2.x-A2.x,B2.z-A2.z),ux=(B2.x-A2.x)/len,uz=(B2.z-A2.z)/len,t=len*(.4+R()*.2),cx=A2.x+ux*t,cz=A2.z+uz*t,hw=e.hw+SW*.6,g=new THREE.Group();
    for(const sd of [-1,1]){const pl=new THREE.Mesh(new THREE.CylinderGeometry(.3,.36,5.6,10),red);pl.position.set(sd*hw,2.8,0);g.add(pl);}
    const nuki=new THREE.Mesh(new THREE.BoxGeometry(hw*2+1.2,.34,.4),red);nuki.position.y=4.5;g.add(nuki);
    const kas=new THREE.Mesh(new THREE.BoxGeometry(hw*2+3.2,.5,.7),blk);kas.position.y=5.8;g.add(kas);const kas2=new THREE.Mesh(new THREE.BoxGeometry(hw*2+2.2,.32,.6),red);kas2.position.y=5.45;g.add(kas2);
    g.position.set(cx,cfoH(cx,cz),cz);g.rotation.y=Math.atan2(-ux,-uz);g.userData.org=1;root.add(g);CF.lookObjs.push(g);});
  /* banderines y farolillos */
  const ban=[],lan=[];cfEdges(m).forEach((e,i)=>{const px=e.cx+e.nx*7.4,pz=e.cz+e.nz*7.4,h=cfoH(px,pz),tx=-e.nz,tz=e.nx,r=cfoHash(m.id+'bn'+i);
    if(r<.4)ban.push({x:px-e.nx*.5,y:h+3.2,z:pz-e.nz*.5,ry:Math.atan2(tx,tz)});else if(r<.72){lan.push({x:px-e.nx*.7,y:h+3.5,z:pz-e.nz*.7});lan.push({x:px-e.nx*.7+tx*1.4,y:h+3.5,z:pz-e.nz*.7+tz*1.4});}});
  mk(new THREE.PlaneGeometry(.75,2.3),new THREE.MeshBasicMaterial({color:0xb01a2a,side:THREE.DoubleSide}),ban);
  mk(new THREE.SphereGeometry(.17,10,8).scale(1,1.3,1),new THREE.MeshBasicMaterial({color:0xff6a30}),lan);
  /* cerezos: sustituyen ~1/3 de los arboles de calle/parque */
  if(CF.treeIM){const seen={},pk=[],ptl=[],trunk=[];
    CF.treeIM.forEach(im=>{im.geometry.computeBoundingBox();const hh=im.geometry.boundingBox.max.y,ar=im.instanceMatrix.array;
      for(let i=0;i<im.count;i++){const sx=Math.hypot(ar[i*16+4],ar[i*16+5],ar[i*16+6]),x=ar[i*16+12],y=ar[i*16+13],z=ar[i*16+14],k=Math.round(x)+'|'+Math.round(z);
        if(seen[k]===undefined)seen[k]=cfoHash(m.id+'ch'+k)<.34&&o.inside(x,z,.9);if(!seen[k])continue;const H=hh*sx;
        for(let j=0;j<16;j++)if(j!==15)ar[i*16+j]=0;ar[i*16+15]=1;ar[i*16]=ar[i*16+5]=ar[i*16+10]=.0001;
        if(!seen['d'+k]){seen['d'+k]=1;const H2=Math.max(4,Math.min(9,H));trunk.push({x,y:y+H2*.3,z,sy:H2*.6});
          for(let b=0;b<4;b++){const a=b*1.57+cfoHash(k+b)*2,rr=b?H2*.2:0;pk.push({x:x+Math.cos(a)*rr,y:y+H2*(.62+(b?.08:.3)),z:z+Math.sin(a)*rr,sx:H2*(b?.2:.26),sy:H2*(b?.17:.2),sz:H2*(b?.2:.26),c:b%2?0xf7b4cc:0xf29ab8});}
          ptl.push({x,y:y+.04,z,sx:H2*.5,sy:1,sz:H2*.5,ry:cfoHash(k)*6});}}
      im.instanceMatrix.needsUpdate=true;});
    mk(new THREE.CylinderGeometry(.12,.2,1,7),new THREE.MeshStandardMaterial({color:0x4a3426,roughness:1}),trunk);
    mk(new THREE.IcosahedronGeometry(1,1),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85,emissive:0x40142a,emissiveIntensity:.35}),pk);
    const pet=new THREE.CircleGeometry(1,9);pet.rotateX(-Math.PI/2);mk(pet,new THREE.MeshBasicMaterial({color:0xf6b8cc,transparent:true,opacity:.55,depthWrite:false}),ptl);}
  /* rotulos de neon verticales (tipo letrero colgante) en fachadas */
  {const WORDS=['電脳','龍','ラーメン','酒場','夜市','薬','武器','カフェ','ホテル','通信'],COLS=['#35e6ff','#ff3fa4','#ffa63a','#7dff6a','#c07bff','#ff5a4a'],vars=[];
    WORDS.forEach((w,i)=>{const cv=document.createElement('canvas');cv.width=96;cv.height=384;const g=cv.getContext('2d'),c=COLS[i%COLS.length],ch=[...w],n=ch.length,fs=Math.min(80,Math.floor(340/n));
      g.fillStyle='rgba(8,6,14,.92)';g.fillRect(0,0,96,384);g.strokeStyle=c;g.lineWidth=6;g.shadowColor=c;g.shadowBlur=14;g.strokeRect(6,6,84,372);
      g.fillStyle=c;g.font='bold '+fs+'px "Noto Sans CJK JP","Yu Gothic","Hiragino Sans","MS Gothic",sans-serif';g.textAlign='center';g.textBaseline='middle';ch.forEach((q,k)=>g.fillText(q,48,192+(k-(n-1)/2)*fs*1.08));
      const tx=new THREE.CanvasTexture(cv);tx.encoding=THREE.sRGBEncoding;vars.push({arr:[],mat:new THREE.MeshBasicMaterial({map:tx,side:THREE.DoubleSide})});});
    const Rr=cfoRng(m.id+'|signs');o.lots.forEach(l=>{if(!l.rc||l.back||(l.dnn||0)<.12||Rr()>.5)return;const fx=Math.sin(l.ory),fz=Math.cos(l.ory),tx2=fz,tz2=-fx,lat=(Rr()<.5?-1:1)*(l.rc.hw*.8);
      const x=l.rc.x+fx*(l.rc.hd*.78)+tx2*lat,z=l.rc.z+fz*(l.rc.hd*.78)+tz2*lat,hgt=3+Rr()*5,y=l.y0+4+Rr()*8+hgt/2;vars[Math.floor(Rr()*vars.length)].arr.push({x:x+fx*.5,y,z:z+fz*.5,ry:l.ory+1.5708,sx:hgt/4,sy:hgt,sz:1});});
    vars.forEach(v=>{if(v.arr.length)mk(new THREE.PlaneGeometry(.0001+1,1),v.mat,v.arr);});}
  /* castillo en lo alto */
  if(o.castle){const c=o.castle,g=new THREE.Group(),stone=new THREE.MeshStandardMaterial({color:0x7c7a76,roughness:.95}),wall=new THREE.MeshStandardMaterial({color:0xece8dc,roughness:.8}),roof=new THREE.MeshStandardMaterial({color:0x2c3138,roughness:.55,metalness:.2}),gold=new THREE.MeshStandardMaterial({color:0xd8b04a,roughness:.4,metalness:.6});
    const add=(geo,mat,x,y,z)=>{const m2=new THREE.Mesh(geo,mat);m2.position.set(x,y,z);g.add(m2);return m2;};
    add(new THREE.CylinderGeometry(11,14,3,4,1),stone,0,1.5,0).rotation.y=.785;add(new THREE.CylinderGeometry(8.4,10.6,3,4,1),stone,0,4.5,0).rotation.y=.785;
    let y=6,w=11;[[w,4.2],[w*.76,3.8],[w*.54,3.4]].forEach(([ww,hh2],k)=>{add(new THREE.BoxGeometry(ww,hh2,ww),wall,0,y+hh2/2,0);
      const rf=add(new THREE.CylinderGeometry(ww*.62,ww*1.02,1.5,4,1),roof,0,y+hh2+.55,0);rf.rotation.y=.785;const rf2=add(new THREE.CylinderGeometry(ww*.36,ww*.7,1.1,4,1),roof,0,y+hh2+1.5,0);rf2.rotation.y=.785;y+=hh2+1.3;w=w;});
    add(new THREE.ConeGeometry(2.4,2.2,4),roof,0,y+.9,0).rotation.y=.785;add(new THREE.SphereGeometry(.5,8,6),gold,0,y+2.3,0);
    g.position.set(c.x,c.y,c.z);g.rotation.y=Math.atan2(c.fx,c.fz);
    /* escalinata hacia la ciudad */
    const st=[];for(let k=0;k<9;k++)st.push({x:c.x+c.fx*(13.5+k*1.1),y:c.y+3-k*.38,z:c.z+c.fz*(13.5+k*1.1),ry:Math.atan2(c.fx,c.fz),sx:5-k*.1,sy:.4,sz:1.1});
    mk(new THREE.BoxGeometry(1,1,1),stone,st);g.userData.org=1;root.add(g);CF.lookObjs.push(g);
    const pl=new THREE.Mesh(new THREE.CylinderGeometry(12,17,3.2,24),stone);pl.position.set(c.x,c.y-1.4,c.z);pl.userData.org=1;root.add(pl);
    for(const q of [[1,1],[-1,1],[1,-1],[-1,-1]]){const lp=new THREE.Mesh(new THREE.SphereGeometry(.34,8,6).scale(1,1.3,1),new THREE.MeshBasicMaterial({color:0xff7a3a}));lp.position.set(c.x+q[0]*9,c.y+3.8,c.z+q[1]*9);lp.userData.org=1;root.add(lp);}}
  /* puentes: barandilla de neon y pilares */
  if(o.river){const br=[],pi=[],bp=[];o.E.forEach(e=>{const A2=o.V[e.a],B2=o.V[e.b],len=Math.hypot(B2.x-A2.x,B2.z-A2.z),ux=(B2.x-A2.x)/len,uz=(B2.z-A2.z)/len;
      for(let t=0;t<len;t+=3){const x=A2.x+ux*(t+1.5),z=A2.z+uz*(t+1.5);if(o.rdist(x,z)>o.HW+1.5)continue;const h=cfoH(x,z);
        for(const sd of [1,-1]){const off=e.hw+.4;br.push({x:x-uz*sd*off,y:h+1,z:z+ux*sd*off,ry:-Math.atan2(uz,ux),c:neon});}
        bp.push({x,y:h-.2,z,ry:-Math.atan2(uz,ux),sx:3.2,sy:.5,sz:e.hw*2+1});
        if(Math.round(t/3)%4===0){for(const sd of [1,-1])pi.push({x:x-uz*sd*(e.hw-1),y:h-3.2,z:z+ux*sd*(e.hw-1),sx:1.4,sy:6.4,sz:1.4});}}});
    mk(new THREE.BoxGeometry(3,.12,.12),new THREE.MeshBasicMaterial({color:0xffffff}),br);mk(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:0x3b3d42,roughness:.8}),bp);mk(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:0x6e6c68,roughness:.95}),pi);}
  /* horizonte de torres lejanas */
  {const cv=document.createElement('canvas');cv.width=64;cv.height=256;const g=cv.getContext('2d');g.fillStyle='#10131c';g.fillRect(0,0,64,256);
    for(let y=4;y<252;y+=7)for(let x=3;x<61;x+=6){const r=Math.random();if(r<.5){g.fillStyle=r<.38?'rgba(255,214,140,.85)':r<.46?'rgba(110,230,255,.9)':'rgba(255,90,170,.85)';g.fillRect(x,y,3,4);}}
    const tx=new THREE.CanvasTexture(cv);tx.encoding=THREE.sRGBEncoding;const mat=new THREE.MeshBasicMaterial({map:tx,fog:false,color:0x9aa0c8}),sk=[],N=sm?140:320;let tries=0;
    while(sk.length<N&&tries++<5000){const a=R()*6.283,rr=Math.min(o.Wx,o.Wz)*(.72+R()*.9),x=o.cx+Math.cos(a)*rr*1.12,z=o.cz+Math.sin(a)*rr,w=14+R()*22,hh=60+Math.pow(R(),2)*230;
      if(o.inside(x,z,1.12)||cfoRectHit({x,z,tx:1,tz:0,hw:w/2+10,hd:w/2+10},{x:o.hub[0],z:o.hub[1],tx:1,tz:0,hw:1,hd:1},0))continue;sk.push({x,y:hh/2-2,z,sx:w,sy:hh,sz:w*(.7+R()*.6),ry:R()*3});}
    mk(new THREE.BoxGeometry(1,1,1),mat,sk);}
  /* naves en el cielo */
  CF.fly=[];const nF=sm?3:7;for(let i=0;i<nF;i++){const g=new THREE.Group(),body=new THREE.Mesh(new THREE.BoxGeometry(9,.9,3),new THREE.MeshStandardMaterial({color:0x2a2e38,roughness:.5,metalness:.5}));g.add(body);
    const st=new THREE.Mesh(new THREE.BoxGeometry(8.4,.16,.2),new THREE.MeshBasicMaterial({color:i%2?0xff4a6a:0x4ae0ff}));st.position.set(0,-.2,1.52);g.add(st);const nose=new THREE.Mesh(new THREE.BoxGeometry(1.4,.5,1.8),new THREE.MeshBasicMaterial({color:0xffe9b0}));nose.position.set(4.6,0,0);g.add(nose);
    g.userData.org=1;root.add(g);CF.fly.push({g,r:(.4+R()*.8)*Math.max(o.Wx,o.Wz)*.5,ph:R()*6.28,sp:(.02+R()*.03)*(R()<.5?-1:1),y:45+R()*70,cx:o.cx+(R()-.5)*60,cz:o.cz+(R()-.5)*60});}
}
function cfoFly(){if(!CF.fly||!CF.fly.length)return;const t=Date.now()/1000;CF.fly.forEach(f=>{const a=f.ph+t*f.sp,x=f.cx+Math.cos(a)*f.r,z=f.cz+Math.sin(a*1.1)*f.r*.8;f.g.position.set(x,f.y+Math.sin(t*.3+f.ph)*3,z);const dx=-Math.sin(a)*f.r*Math.sign(f.sp),dz=Math.cos(a*1.1)*f.r*.88*Math.sign(f.sp);f.g.rotation.y=-Math.atan2(dz,dx);});}
{const _f2=cfBuildWorld;cfBuildWorld=function(){const r=_f2.apply(this,arguments);try{if(CF.orgOn)cfoLook(CW.m);}catch(e){console.warn('look',e);}return r;};}
{const _s2=cfStep;cfStep=function(){const r=_s2.apply(this,arguments);try{if(CF.orgOn)cfoFly();}catch(e){}return r;};}
