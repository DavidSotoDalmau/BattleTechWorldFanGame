/* ====== FRENTES DE GUERRA EN EL MAPA ESTELAR ======
   Marca con un anillo los sistemas donde la historia cambia de manos (warOf: hasta 5 meses atras o 3 por delante).
   Naranja: guerra entre Casas. Rojo: frente contra los Clanes. Capa Frentes del mapa. */
let _frK=null,_frL=[];
function frontList(){
  const K=dkey();if(_frK===K)return _frL;_frK=K;_frL=[];
  for(const id of SYSK){const q=SYS[id];if(!q.ev.length||POP(id)<=0)continue;const w=warOf(id,K);if(w)_frL.push({id,w});}
  return _frL;
}
function frLegend(){
  const n=frontList().length;if(!n)return '';
  const dot=c=>`<i style="display:inline-block;width:9px;height:9px;border-radius:50%;border:2px solid ${c};margin-right:4px;box-sizing:border-box"></i>`;
  const cl=frontList().filter(f=>f.w.clan).length;
  return `<span class="chip">${dot('#ffaa3c')}${TX('Frente entre Casas','Front between Houses','Front zwischen Häusern')} ${n-cl}</span>${cl?`<span class="chip">${dot('#ff5a3c')}${TX('Frente Clan','Clan front','Clan-Front')} ${cl}</span>`:''}`;
}
function frDraw(){
  if(!mcv||!mcv.isConnected||!MV||(MV.lay&&MV.lay.war===false))return;
  const cx=mcv.getContext('2d');if(!cx)return;
  const W=MV.W,H=MV.H,t=(typeof performance!=='undefined'?performance.now():Date.now())/1000;
  cx.setTransform(MV.dpr,0,0,MV.dpr,0,0);cx.globalAlpha=1;cx.globalCompositeOperation='source-over';cx.lineWidth=1.6;
  for(const f of frontList()){
    const q=SYS[f.id],[px,py]=m2s(q.x,q.y);if(px<-20||px>W+20||py<-20||py>H+20)continue;
    const pu=Math.sin(t*2.4+q.i)*.5+.5,col=f.w.clan?'255,90,60':'255,170,60',r=(MV.s<.7?5:7)+pu*4;
    cx.strokeStyle=`rgba(${col},${.9-.55*pu})`;cx.beginPath();cx.arc(px,py,r,0,7);cx.stroke();
  }
}
{const _md=mapDraw;mapDraw=function(){_md.apply(this,arguments);try{frDraw();}catch(e){}};}
