/* ================= carreteras del mapa 3D: una pieza por casilla, como las losetas de hexágonos ================= */
/* Cada casilla dibuja sobre su suelo una loseta (asfalto, aceras y raya discontinua) según los bordes por los que llega carretera.
   Dos bordes del mismo lado (1+5 arriba, 2+4 abajo) forman una recta horizontal que pasa por los puntos medios de esos bordes, así las rectas
   encadenadas en zigzag quedan en una sola línea; 0+3, 1+4 y 2+5 cruzan por el centro; los bordes sueltos salen del centro (final de calle, Y, curva). */
const RD3C=new Map();
function rd3Canvas(mask){
  let cv=RD3C.get(mask);if(cv)return cv;
  cv=document.createElement('canvas');const U=128,Wd=2*U,Ht=Math.round(Math.sqrt(3)*U);cv.width=Wd;cv.height=Ht;
  const g=cv.getContext('2d'),cx=Wd/2,cy=Ht/2,P=(x,z)=>[cx+x*U,cy+z*U];
  const ang=[-90,-30,30,90,150,210].map(a=>a*Math.PI/180),has=d=>(mask>>d)&1,em=d=>[Math.cos(ang[d])*.866,Math.sin(ang[d])*.866];
  g.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3,[x,y]=P(Math.cos(a)*.99,Math.sin(a)*.99);i?g.lineTo(x,y):g.moveTo(x,y);}g.closePath();
  g.fillStyle='#74726b';g.fill();g.save();g.clip();
  const segs=[],cov=new Set(),add=(a,b,ds)=>{segs.push([a,b]);ds.forEach(d=>cov.add(d));};
  if(has(1)&&has(5))add([-1.2,-.433],[1.2,-.433],[1,5]);
  if(has(2)&&has(4))add([-1.2,.433],[1.2,.433],[2,4]);
  if(has(0)&&has(3))add([0,-1],[0,1],[0,3]);
  if(has(1)&&has(4)&&!cov.has(1)&&!cov.has(4))add(em(1),em(4),[1,4]);
  if(has(2)&&has(5)&&!cov.has(2)&&!cov.has(5))add(em(2),em(5),[2,5]);
  for(let d=0;d<6;d++)if(has(d)&&!cov.has(d))add([0,0],em(d),[d]);
  const wd=.62*U;g.lineCap='butt';g.lineJoin='round';
  g.strokeStyle='#2c2f35';g.lineWidth=wd;for(const [a,b] of segs){g.beginPath();g.moveTo(...P(...a));g.lineTo(...P(...b));g.stroke();}
  g.fillStyle='#2c2f35';if(segs.length>1||[...cov].length>1){g.beginPath();g.arc(cx,cy,wd*.5,0,7);g.fill();}
  g.strokeStyle='#e8e6da';g.lineWidth=2.2;g.setLineDash([11,9]);for(const [a,b] of segs){g.beginPath();g.moveTo(...P(...a));g.lineTo(...P(...b));g.stroke();}
  g.restore();RD3C.set(mask,cv);return cv;
}
const RD3M=new Map(),RD3G=new THREE.PlaneGeometry(2,Math.sqrt(3)).rotateX(-Math.PI/2);
function rd3Tile(o,nb){
  if(typeof mdOff==='function'&&mdOff())return false;
  let mask=0;nb.forEach((n,d)=>{if(n)mask|=1<<d;});if(!mask)return false;
  let m=RD3M.get(mask);if(!m){const tx=new THREE.CanvasTexture(rd3Canvas(mask));tx.anisotropy=4;tx.colorSpace=THREE.SRGBColorSpace||tx.colorSpace;m=new THREE.MeshStandardMaterial({map:tx,roughness:1,metalness:0,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});RD3M.set(mask,m);}
  const mesh=new THREE.Mesh(RD3G,m);mesh.position.set(o.px,(R3.hf?R3.hf.hAt(o,0,0):o.h)+.02,o.pz);mesh.receiveShadow=true;R3.map.add(mesh);return true;
}
