/* ====== Ciudad: aceras transitables (con escalón), cielo con degradado, sol y nubes ====== */
/* La acera es la franja de las celdas de edificio pegada a la calle: se puede subir (la cámara asciende suave). */
function cfOKFoot(x,z){
  if(cfOK(x,z))return true;if(!CW||!CW.m)return false;
  const m=CW.m,c=cfCell(m,x,z);if(!c)return false;const [cx,cz]=cfWorld(c),ap=.866*CFK;
  if(cfWalk(c)){/* borde de la calle hacia una acera: se permite hasta el límite de la celda, salvo hacia agua/puente/vacío */
    for(let d=0;d<6;d++){const n=m.at[hk(c.q+DIRS[d][0],c.r+DIRS[d][1])];if(n&&cfWalk(n))continue;const [ex,ez]=toPx(DIRS[d][0],DIRS[d][1]),l=Math.hypot(ex,ez),pr=((x-cx)*ex+(z-cz)*ez)/l;
      if(pr>ap-1.1-.0001){if(!n||n.br||n.t==='w'||pr>ap-.05)return false;}}
    return true;}
  if(c.br||c.t==='w')return false;
  for(let d=0;d<6;d++){const n=m.at[hk(c.q+DIRS[d][0],c.r+DIRS[d][1])];if(!n||!cfWalk(n))continue;const [ex,ez]=toPx(DIRS[d][0],DIRS[d][1]),l=Math.hypot(ex,ez),pr=((x-cx)*ex+(z-cz)*ez)/l;
    if(pr>=ap-1.9&&pr<=ap-.2)return true;}
  return false;
}
function cfGy(){
  let t=0;try{const c=cfCell(CW.m,CF.px,CF.pz);if(c)t=cfWalk(c)?(c.t==='park'?.12:c.t==='plaza'?.06:0):(c.br||c.t==='w'?0:.28);}catch(e){}
  CF.gy=(CF.gy||0)+(t-(CF.gy||0))*.22;return CF.gy;
}
/* cielo */
function cfcCloudTex(){const cv=document.createElement('canvas');cv.width=cv.height=512;const g=cv.getContext('2d');g.clearRect(0,0,512,512);
  let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<90;i++){const x=r()*512,y=r()*512,R=30+r()*70;for(const dx of[-512,0,512])for(const dy of[-512,0,512]){const gr=g.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,R);gr.addColorStop(0,'rgba(255,255,255,.28)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(x+dx-R,y+dy-R,R*2,R*2);}}
  const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,3);if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;return t;}
function cfcSkyBuild(){
  if(CF.dome&&CF.dome.parent)CF.dome.parent.remove(CF.dome);if(CF.cloud&&CF.cloud.parent)CF.cloud.parent.remove(CF.cloud);
  const mat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:new THREE.Color('#5d8fd0')},bot:{value:new THREE.Color('#bcd0e0')},sun:{value:new THREE.Vector3(0,1,0)},sunc:{value:new THREE.Color('#fff3df')}},
    vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform vec3 top,bot,sunc,sun;varying vec3 v;void main(){float h=max(v.y,0.);vec3 c=mix(bot,top,pow(h,.5));float d=max(dot(normalize(v),normalize(sun)),0.);c+=sunc*(pow(d,900.)*2.2+pow(d,24.)*.28+pow(d,4.)*.07);gl_FragColor=vec4(pow(c,vec3(.4545)),1.);}'});
  const dome=new THREE.Mesh(new THREE.SphereGeometry(470,32,16),mat);dome.renderOrder=-20;dome.frustumCulled=false;CF.root.add(dome);CF.dome=dome;
  const ct=cfcCloudTex(),cm=new THREE.MeshBasicMaterial({map:ct,transparent:true,depthWrite:false,fog:false,opacity:.9}),cl=new THREE.Mesh(new THREE.PlaneGeometry(1500,1500),cm);cl.rotation.x=-Math.PI/2;cl.position.y=190;cl.renderOrder=-19;cl.frustumCulled=false;CF.root.add(cl);CF.cloud=cl;CF.cloudT=ct;
}
{const _w=cfBuildWorld;cfBuildWorld=function(){const r=_w.apply(this,arguments);try{cfcSkyBuild();}catch(e){console.warn('sky',e);}return r;};}
{const _s=cfSky;cfSky=function(){const night=_s.apply(this,arguments);try{if(CF.dome){
  const col=CF.sc.background,k=Math.max(0,Math.min(1,(CF.hemi.intensity-.45)/.55)),u=CF.dome.material.uniforms;
  u.bot.value.copy(col);u.top.value.set('#04071a').lerp(new THREE.Color('#4f86cf'),k).lerp(col,k<.6?.18:.05);
  u.sun.value.copy(CF.dl.position).normalize();u.sunc.value.copy(CF.dl.color).multiplyScalar(k>.2?1:.15);
  const cm=CF.cloud.material;cm.color.copy(col).lerp(new THREE.Color('#ffffff'),.55*k+.1);cm.opacity=.25+.65*k;CF.sc.background=col;}}catch(e){}return night;};}
{const _a=cfaStep;cfaStep=function(dt){_a.apply(this,arguments);if(CF.dome){CF.dome.position.set(CF.px,0,CF.pz);CF.cloud.position.x=CF.px;CF.cloud.position.z=CF.pz;CF.cloudT.offset.x+=dt*.0006;}};}
