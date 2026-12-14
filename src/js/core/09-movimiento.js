/* ================= movimiento ================= */
function facePref(u,s){let best=null,bd=99;for(const t of B.units){if(t.side===u.side||!isAlive(t))continue;const d=hdist(s,t);if(d<bd){bd=d;best=t;}}return best?Math.abs(relAng(s,s.f,best)):0;}
function reach(u,mp){
  const best=new Map(),res=new Map(),buckets=[];
  const push=(s)=>{(buckets[s.c]||(buckets[s.c]=[])).push(s);};
  const start={q:u.q,r:u.r,f:u.f,c:0,hx:0,prev:null};best.set(u.q+','+u.r+','+u.f,0);push(start);
  for(let c=0;c<=mp;c++){
    const bk=buckets[c]||[];
    for(let i=0;i<bk.length;i++){
      const s=bk[i];if(best.get(s.q+','+s.r+','+s.f)<s.c)continue;
      const key=hk(s.q,s.r);const cur=res.get(key);if(!cur||(cur.c===s.c&&cur.f!==s.f&&facePref(u,s)<facePref(u,cur)))res.set(key,s);
      for(const nf of [(s.f+1)%6,(s.f+5)%6]){const k2=s.q+','+s.r+','+nf;if(s.c+1<=mp&&(best.get(k2)===undefined||best.get(k2)>s.c+1)){best.set(k2,s.c+1);push({q:s.q,r:s.r,f:nf,c:s.c+1,hx:s.hx,prev:s});}}
      for(const dr of [s.f,(s.f+3)%6]){
        const nq=s.q+DIRS[dr][0],nr=s.r+DIRS[dr][1];
        if(!inMap(B.map,nq,nr))continue;if(B.dsf&&B.dsf.has(hk(nq,nr)))continue;const o=unitAt(nq,nr);if(o&&o!==u)continue;
        if(Math.abs(lvlAt(B.map,nq,nr)-lvlAt(B.map,s.q,s.r))>1)continue;   // a pie solo se sube/baja un nivel de una vez: 0↔1↔2 (para ir de 0 a 2 hay que saltar)
        let cost=moveCost(u,B.map.t[hk(nq,nr)]||'c');if(typeof arCost==='function')cost=arCost(u,s,nq,nr,cost);if(typeof wCost==='function')cost=wCost(u,cost,nq,nr);if(cost>=99)continue;const nc=s.c+cost;if(nc>mp)continue;
        const k3=nq+','+nr+','+s.f;if(best.get(k3)===undefined||best.get(k3)>nc){best.set(k3,nc);push({q:nq,r:nr,f:s.f,c:nc,hx:s.hx+1,prev:s});}
      }
      if(typeof arLinkNb==='function')for(const nb of arLinkNb(u,s)){const o=unitAt(nb.q,nb.r);if(o&&o!==u)continue;const nc=s.c+nb.c;if(nc>mp)continue;const k3=nb.q+','+nb.r+','+s.f;if(best.get(k3)===undefined||best.get(k3)>nc){best.set(k3,nc);push({q:nb.q,r:nb.r,f:s.f,c:nc,hx:s.hx+1,prev:s});}}
    }
  }
  return res;
}
function jumpReach(u){
  const mp=(typeof arNoJump==='function'&&arNoJump())?0:jumpMP(u),res=new Map();
  for(let x=0;x<B.map.W;x++)for(let y=0;y<B.map.H;y++){const {q,r}=fromOff(x,y),d=hdist(u,{q,r});if(d>mp||d===0)continue;if(B.dsf&&B.dsf.has(hk(q,r)))continue;if(typeof arBlocked==='function'&&arBlocked(q,r))continue;if(typeof arJumpOK==='function'&&!arJumpOK(u,{q,r}))continue;const o=unitAt(q,r);if(o)continue;res.set(hk(q,r),{q,r,f:u.f,c:d,hx:d});}
  return res;
}
function reachFor(u,mode){return mode==='jump'?jumpReach(u):reach(u,mode==='walk'?walkMP(u):runMP(u));}
function applyMove(u,mode,st){
  const ph=mode==='jump'?[{q:st.q,r:st.r}]:pathHexes(st),q0=u.q,r0=u.r;
  u.q=st.q;u.r=st.r;u.f=st.f;u.moved=mode;u.hexes=st.hx;u.done=true;u.mv=false;
  u.mpLeft=mode==='jump'?99:Math.max(0,(mode==='walk'?walkMP(u):runMP(u))-st.c);
  if(!u.kind)u.turnHeat+=mode==='walk'?1:mode==='run'?2:Math.max(3,st.hx);
  bldMove(u,q0,r0,mode==='jump'?[{q:st.q,r:st.r}]:ph);
  fireMove(u,q0,r0,mode==='jump'?[{q:st.q,r:st.r}]:ph);
  mineCheck(u,ph);
  iceSlip(u);
  if(typeof arEnter==='function')arEnter(u,true);
}
/* hielo: quien se mueve (sin saltar) por hielo o acaba en él hace una tirada de pilotaje; cuanto más rápido, más difícil: +1 por cada 3 hexágonos recorridos (1-3: +0, 4-6: +1, 7-9: +2…) */
function iceSlip(u){
  const ice=B.map.t[hk(u.q,u.r)]==='ic'||u.iceX;u.iceX=false;
  if(u.kind||!ice||!u.hexes||u.moved==='stand'||u.moved==='jump'||u.prone||u.dead)return;
  const mod=Math.max(0,Math.ceil(u.hexes/3)-1);blog(`${ln(u)} se mueve sobre hielo${mod?' (velocidad: +'+mod+')':''}.`);psr(u,mod,'hielo');
}
function standStill(u){u.moved='stand';u.hexes=0;u.done=true;u.mpLeft=walkMP(u);}
const MVCOL={walk:'#4ade80',run:'#4aa8ff'};
function mvRefresh(){const ui=B.ui,u=ui.sel&&U(ui.sel);ui.reach=null;if(!u||B.phase!=='move'||u.done||u.prone||!isAlive(u)||u.ai||!canAct(u))return;ui.reach=ui.mode==='jump'?jumpReach(u):reach(u,mvBudget(u));}
/* movimiento por etapas del jugador: se puede mover y girar mientras queden PM (hasta correr) y al acabar se decide si ha andado o corrido */
function mvBegin(u){if(!u.mv){u.iceX=false;u.mv=true;u.mpUsed=0;u.mpLeft=runMP(u);u.hexes=0;}}
const mvBudget=u=>u.mv?u.mpLeft:runMP(u);
const mvClass=(u,st)=>((u.mv?u.mpUsed:0)+st.c<=walkMP(u)?'walk':'run');
function moveStep(u,st){mvBegin(u);const ph=pathHexes(st),q0_=u.q,r0_=u.r;u.q=st.q;u.r=st.r;u.f=st.f;u.mpUsed+=st.c;u.mpLeft-=st.c;u.hexes+=st.hx;if(B.map.t[hk(u.q,u.r)]==='ic')u.iceX=true;bldMove(u,q0_,r0_,ph);fireMove(u,q0_,r0_,ph);mineCheck(u,ph);const stop=typeof arEnter==='function'&&arEnter(u,false);if(stop||u.mpLeft<=0)finishMove(u);}
function finishMove(u){
  if(u.done)return;
  const used=u.mv?u.mpUsed:0;
  u.moved=u.hexes>0?(used<=walkMP(u)?'walk':'run'):'stand';
  if(u.moved!=='stand'&&u.hd){u.hd=false;blogl(`${ln(u)} abandona su posición agachada.`);}
  u.done=true;u.mpLeft=0;u.mv=false;
  if(u.moved!=='stand'&&!u.kind)u.turnHeat+=u.moved==='walk'?1:2;
  if(u.moved!=='stand')blog(`${ln(u)} ${u.moved==='walk'?'camina':'corre'}.`);
  iceSlip(u);
  if(typeof mascCheck==='function')mascCheck(u);
}
function rotate(u,dir){
  if(!u.done){mvBegin(u);if(u.mpLeft<=0)return;u.f=(u.f+dir+6)%6;u.mpLeft--;u.mpUsed++;if(u.mpLeft<=0)finishMove(u);return;}
  if(u.mpLeft<=0)return;u.f=(u.f+dir+6)%6;if(u.moved!=='jump')u.mpLeft--;
}
function standUp(u){
  u.done=true;u.moved='stand';u.hexes=0;u.mpLeft=0;
  if(immobile(u)){blog(`${ln(u)} no puede levantarse.`);return;}
  const need=u.pilot.p+psrMod(u),roll=r2();chk(u,'Levantarse',need,LD.slice(),roll,'se levanta','sigue en el suelo');
  if(roll>=need){u.prone=false;blogl(`${ln(u)} se levanta (${roll}/${need}).`);}else blogl(`${ln(u)} falla al levantarse (${roll}/${need}).`);
}
function retire(u){u.retired=true;u.done=true;blog(`${ln(u)} abandona el mapa.`);}

