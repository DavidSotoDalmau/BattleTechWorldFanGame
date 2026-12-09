/* ================= geometría hexagonal (columnas, pico plano) ================= */
const DIRS=[[0,-1],[1,-1],[1,0],[0,1],[-1,1],[-1,0]];
const hk=(q,r)=>q+','+r;
const hdistP=(a,b)=>{const dq=a.q-b.q,dr=a.r-b.r;return Math.max(Math.abs(dq),Math.abs(dr),Math.abs(dq+dr));};
/* mapas de varios pisos: cada piso es una región de la rejilla (como en la hoja impresa) y se proyecta sobre el suelo; entre pisos distintos la distancia suma la diferencia de altura */
const hdist=(a,b)=>{const M=typeof B!=='undefined'&&B&&B.map;if(M&&M.floors&&typeof zproj==='function'){const pa=zproj(M,a.q,a.r),pb=zproj(M,b.q,b.r);return hdistP(pa,pb)+(pa.z!==pb.z?Math.abs(pa.h-pb.h):0);}return hdistP(a,b);};
const toPx=(q,r)=>[1.5*q,Math.sqrt(3)*(r+q/2)];
const fromOff=(x,y)=>({q:x,r:y-((x-(x&1))>>1)});
const toOff=(q,r)=>({x:q,y:r+((q-(q&1))>>1)});
function cubeRound(x,y,z){let rx=Math.round(x),ry=Math.round(y),rz=Math.round(z);const dx=Math.abs(rx-x),dy=Math.abs(ry-y),dz=Math.abs(rz-z);
  if(dx>dy&&dx>dz)rx=-ry-rz;else if(dy>dz)ry=-rx-rz;else rz=-rx-ry;return {q:rx,r:rz};}
function hexLine(a,b){const n=hdist(a,b),out=[];if(n<2)return out;
  const ax=a.q+1e-6,az=a.r+2e-6,ay=-ax-az,bx=b.q,bz=b.r,by=-bx-bz;
  for(let i=1;i<n;i++){const t=i/n;out.push(cubeRound(ax+(bx-ax)*t,ay+(by-ay)*t,az+(bz-az)*t));}return out;}
function angTo(a,b){const [x1,y1]=toPx(a.q,a.r),[x2,y2]=toPx(b.q,b.r);return Math.atan2(y2-y1,x2-x1)*180/Math.PI;}
function relAng(from,f,to){let d=angTo(from,to)-(-90+60*f);while(d>180)d-=360;while(d<=-180)d+=360;return d;}
const torso=u=>(u.f+(u.tw||0)+6)%6;
function arcOf(rel){const a=Math.abs(rel);return a<=60.01?'front':a<=120.01?(rel>0?'right':'left'):'rear';}
const inMap=(M,q,r)=>{const o=toOff(q,r);return o.x>=0&&o.x<M.W&&o.y>=0&&o.y<M.H;};
const isEdge=(M,q,r)=>{const o=toOff(q,r);return o.x===0||o.y===0||o.x===M.W-1||o.y===M.H-1;};
const edgeDist=(M,q,r)=>{const o=toOff(q,r);return Math.min(o.x,o.y,M.W-1-o.x,M.H-1-o.y);};
const COST={hl:2,mt:3,la:3,ic:1,sw:2,dp:1,c:1,lw:2,hw:3,ro:2,wa:2,rd:1,ru:2,bl:2,bm:2,bh:3,bx:4};

