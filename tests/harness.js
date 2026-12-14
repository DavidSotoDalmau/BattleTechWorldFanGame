// Arranca index.html en jsdom con canvas simulado y expone E(código) para evaluar en la página.
const {JSDOM}=require('jsdom'),fs=require('fs'),path=require('path');
module.exports=function boot(file,seed){
  const html=fs.readFileSync(file||path.join(__dirname,'..','index.html'),'utf8');
  const errs=[];
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){
    w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:5}):k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{},set:()=>true});
    w.addEventListener('error',e=>errs.push(e.message));
  }});
  const w=dom.window;
  // los modelos ligeros van en models-light.js (jsdom no carga scripts externos): se inyectan aquí como un <script> en línea
  {const mf=path.join(path.dirname(file||path.join(__dirname,'..','index.html')),'models-light.js');
   if(fs.existsSync(mf)&&/src="models-light.js"/.test(html)){const sc=w.document.createElement('script');sc.textContent=fs.readFileSync(mf,'utf8');w.document.head.appendChild(sc);}}
  // PRNG determinista (mulberry32): __seed(n) reinicia la secuencia; si se pasa seed (o SEED en el entorno) se aplica al arrancar
  w.eval("window.__seed=function(a){a=a>>>0;Math.random=function(){a=(a+0x6D2B79F5)>>>0;var t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};};");
  const sd=seed!=null?seed:(process.env.SEED!=null&&process.env.SEED!==''?+process.env.SEED:null);
  if(sd!=null&&!isNaN(sd))w.eval('__seed('+sd+')');
  return {w,errs,E:c=>w.eval(c),text:id=>w.document.getElementById(id).textContent.replace(/\s+/g,' ')};
};
