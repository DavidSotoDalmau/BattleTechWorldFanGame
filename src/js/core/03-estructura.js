/* ================= estructura / armadura / ranuras ================= */
function isOf(t){const [ct,st,arm,leg]=IS_TAB[t];return {H:3,CT:ct,LT:st,RT:st,LA:arm,RA:arm,LL:leg,RL:leg};}
function armorOf(t,af){
  const is=isOf(t),mx={H:9};for(const l of LOCS)if(l!=='H')mx[l]=is[l]*2;
  const tot=LOCS.reduce((a,l)=>a+mx[l],0),f=Math.min(1,af/tot),a={};
  for(const l of LOCS){const v=Math.max(1,Math.round(mx[l]*f));
    if(l==='CT'||l==='LT'||l==='RT'){const rr=Math.max(1,Math.round(v*.25));a[l]=Math.max(1,v-rr);a[l+'r']=rr;}else a[l]=Math.min(v,l==='H'?9:v);}
  return a;
}
function freshState(key){const d=MECHS[key];return {ar:d.ar?{...d.ar}:armorOf(d.t,d.af),is:isOf(d.t),gone:{},crit:{},ammo:d.am.map(a=>a[2]*WPN[a[0]].am)};}
const LC={};
function layout(key){
  if(LC[key])return LC[key];
  const d=MECHS[key],E=()=>({t:'e'}),N=n=>Array.from({length:n},E);
  const arm=()=>[{t:'act',k:'shoulder'},{t:'act',k:'upper'},{t:'act',k:'lower'},{t:'act',k:'hand'},...N(8)];
  const leg=()=>[{t:'act',k:'hip'},{t:'act',k:'upper'},{t:'act',k:'lower'},{t:'act',k:'foot'},...N(2)];
  const L={H:[{t:'life'},{t:'sens'},{t:'cock'},E(),{t:'sens'},{t:'life'}],
    CT:[{t:'eng'},{t:'eng'},{t:'eng'},{t:'gyro'},{t:'gyro'},{t:'gyro'},{t:'gyro'},{t:'eng'},{t:'eng'},{t:'eng'},E(),E()],
    LT:N(12),RT:N(12),LA:arm(),RA:arm(),LL:leg(),RL:leg()};
  const place=(loc,item,n)=>{let c=0;for(let s=0;s<L[loc].length&&c<n;s++)if(L[loc][s].t==='e'){L[loc][s]=item;c++;}};
  d.wp.forEach(([k,loc],i)=>place(loc,{t:'w',i},WPN[k].sl));
  d.am.forEach(([k,loc,t],i)=>place(loc,{t:'a',i},t));
  return LC[key]=L;
}

