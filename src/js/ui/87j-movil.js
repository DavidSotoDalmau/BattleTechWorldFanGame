/* ====== Modo móvil: SOLO en pantallas pequeñas se aligera el 3D; en pantallas grandes no cambia nada ====== */
function cfmSmall(){
  try{
    if(window.FORCE_QUALITY==='high')return false;if(window.FORCE_QUALITY==='low')return true;
    const w=window.innerWidth||screen.width,h=window.innerHeight||screen.height,mn=Math.min(w,h),mx=Math.max(w,h);
    const coarse=!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches);
    return mn<=560||(coarse&&mx<=980);
  }catch(e){return false;}
}
if(typeof THREE==='object'&&!THREE.__cfm){
  THREE.__cfm=1;
  /* renderer: sin antialias, pixel ratio 1, sin sombras, anisotropía 1 */
  const R0=THREE.WebGLRenderer;
  THREE.WebGLRenderer=class extends R0{
    constructor(o){const sm=cfmSmall();super(sm?Object.assign({},o||{},{antialias:false,powerPreference:'high-performance'}):o);
      if(!sm)return;
      this.__small=true;
      const sp=this.setPixelRatio.bind(this);this.setPixelRatio=function(v){sp(Math.min(v,1));};sp(1);
      try{Object.defineProperty(this.shadowMap,'enabled',{get(){return false;},set(){},configurable:true});}catch(e){}
      try{this.capabilities.getMaxAnisotropy=()=>1;}catch(e){}
    }
  };
  /* cámara: distancia de dibujo recortada */
  const C0=THREE.PerspectiveCamera;
  THREE.PerspectiveCamera=class extends C0{constructor(f,a,n,far){super(f,a,n,cfmSmall()?Math.min(far||2000,190):far);}};
  /* niebla más cercana: menos que dibujar a lo lejos */
  const F0=THREE.Fog;
  THREE.Fog=class extends F0{constructor(c,n,f){super(c,cfmSmall()?n*.7:n,cfmSmall()?Math.min(f*.7,150):f);}};
}
/* ciudad: menos peatones y menos distancia en pantallas pequeñas */
{const _w=cfBuildWorld;cfBuildWorld=function(){const r=_w.apply(this,arguments);try{if(cfmSmall()&&CF.sc){if(CF.sc.fog){CF.sc.fog.far=Math.min(CF.sc.fog.far,170);CF.sc.fog.near=Math.min(CF.sc.fog.near,45);}if(CF.cam){CF.cam.far=Math.min(CF.cam.far,190);CF.cam.updateProjectionMatrix();}CF.small=true;}else CF.small=false;}catch(e){}return r;};}
