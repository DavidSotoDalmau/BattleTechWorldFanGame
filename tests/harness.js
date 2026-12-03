// Arranca index.html en jsdom con canvas simulado y expone E(código) para evaluar en la página.
const {JSDOM}=require('jsdom'),fs=require('fs'),path=require('path');
module.exports=function boot(file){
  const html=fs.readFileSync(file||path.join(__dirname,'..','index.html'),'utf8');
  const errs=[];
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){
    w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:5}):k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{},set:()=>true});
    w.addEventListener('error',e=>errs.push(e.message));
  }});
  const w=dom.window;
  return {w,errs,E:c=>w.eval(c),text:id=>w.document.getElementById(id).textContent.replace(/\s+/g,' ')};
};
