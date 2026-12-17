/* ====== CALIDAD 3D COMÚN: mapeo tonal filmico, entorno de reflejos procedural y ajuste de materiales GLB ======
   Cada escena (batalla, ciudad, combate a pie, globo, puente, bahía) llama a GFX3.setup(renderer, escena, opciones). */
const GFX3={
  /* ACES + exposición: recorta los blancos quemados y da un contraste más cinematográfico */
  tone(r,exp){try{r.outputEncoding=THREE.sRGBEncoding;if(THREE.ACESFilmicToneMapping){r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=exp||1;}}catch(e){}},
  /* entorno procedural (cúpula de cielo + paneles de luz) convertido a PMREM: da reflejos suaves y relleno ambiental */
  env(r,sc,kind,k){
    try{
      if(!THREE.PMREMGenerator)return;const P={
        day:{top:'#9fc4ff',mid:'#e9eef5',bot:'#3a3a42',pan:['#fff3dc',[4,6,3],8]},
        bay:{top:'#1a2c3c',mid:'#3d5a70',bot:'#0b1117',pan:['#fff0d8',[3,7,4],7]},
        bridge:{top:'#1d3347',mid:'#30506a',bot:'#0b1219',pan:['#8fd8ff',[0,4,-6],6]}}[kind||'day'];
      const es=new THREE.Scene(),cv=document.createElement('canvas');cv.width=4;cv.height=256;const g=cv.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);
      gr.addColorStop(0,P.top);gr.addColorStop(.5,P.mid);gr.addColorStop(1,P.bot);g.fillStyle=gr;g.fillRect(0,0,4,256);
      const tx=new THREE.CanvasTexture(cv);es.add(new THREE.Mesh(new THREE.SphereGeometry(30,24,16),new THREE.MeshBasicMaterial({map:tx,side:THREE.BackSide})));
      const pn=new THREE.Mesh(new THREE.PlaneGeometry(P.pan[2],P.pan[2]*.6),new THREE.MeshBasicMaterial({color:new THREE.Color(P.pan[0]).multiplyScalar(3),side:THREE.DoubleSide}));pn.position.set(...P.pan[1]).multiplyScalar(2.2);pn.lookAt(0,0,0);es.add(pn);
      const pm=new THREE.PMREMGenerator(r),rt=pm.fromScene(es,.03);sc.environment=rt.texture;pm.dispose();tx.dispose();
      GFX3.envK=k==null?1:k;
    }catch(e){}
  },
  /* materiales de las escenas: anisotropía, intensidad de reflejo y emisivos contenidos */
  mats(root,r,k){
    const an=r&&r.capabilities?Math.min(8,r.capabilities.getMaxAnisotropy()):4;
    root.traverse(o=>{if(!o.isMesh)return;const ms=Array.isArray(o.material)?o.material:[o.material];
      for(const m of ms){if(!m||!m.isMeshStandardMaterial)continue;if(m.map)m.map.anisotropy=an;if(k!=null)m.envMapIntensity=k;
        if(m.emissive&&m.emissiveIntensity>1)m.emissiveIntensity=1;}});
  },
  setup(r,sc,o){o=o||{};r.setPixelRatio(Math.min(window.devicePixelRatio||1,2));GFX3.tone(r,o.exp);if(o.env)GFX3.env(r,sc,o.env,o.envK);
    if(r.shadowMap&&r.shadowMap.enabled)r.shadowMap.type=THREE.PCFSoftShadowMap;}
};

/* flujo de color lineal: las texturas pintadas en canvas son sRGB (las de datos, como el relieve, se marcan lineales aparte) */
if(typeof THREE!=='undefined'&&THREE.CanvasTexture&&!THREE.__ctq){const O=THREE.CanvasTexture;THREE.CanvasTexture=class extends O{constructor(...a){super(...a);this.encoding=THREE.sRGBEncoding;}};THREE.__ctq=1;}
