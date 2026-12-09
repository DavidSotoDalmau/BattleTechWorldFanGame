/* ================= combate a pie: un escenario por tipo de trabajo ================= */
/* Cada trabajo se juega en su propio lugar (almacén, oficina, mansión…). Aquí está la distribución del tablero (0 suelo, 1 pared, 2 cobertura)
   y el aspecto (suelo, paredes, mobiliario) que dibuja el visor 3D. La parte jugable no cambia: solo qué casillas bloquean y cuáles dan cobertura. */
const FCTH={
  ban:{id:'calle',  n:['Calle en ruinas','Ruined street','Zerstörte Straße'],floor:'asphalt',wall:'brick',   cover:'car',   deco:'rubble', bg:'#3a424c',amb:'#9fb4c8',sun:'#ffe2b8',gaps:2},
  bnt:{id:'cantina',n:['Cantina del puerto','Harbour tavern','Hafenkneipe'],floor:'wood',   wall:'plank',   cover:'table', deco:'bottles',bg:'#2b2218',amb:'#c8a070',sun:'#ffb060',gaps:2},
  esc:{id:'mansion',n:['Mansión','Mansion','Villa'],                   floor:'marble', wall:'panel',   cover:'sofa',  deco:'plants', bg:'#26222c',amb:'#b8a8d0',sun:'#ffe8c8',gaps:2},
  crg:{id:'almacen',n:['Almacén','Warehouse','Lagerhalle'],            floor:'concrete',wall:'shelf',  cover:'crate', deco:'pallets',bg:'#262a2e',amb:'#9aa8b4',sun:'#fff0d0',gaps:2},
  hos:{id:'bunker', n:['Refugio blindado','Armoured shelter','Bunker'],floor:'concrete',wall:'bunker', cover:'bunk',  deco:'pipes',  bg:'#1e2428',amb:'#7c9484',sun:'#d8e8d0',gaps:1},
  inf:{id:'oficina',n:['Oficinas y servidores','Offices and servers','Büros und Server'],floor:'tile',wall:'glass',cover:'desk',deco:'monitors',bg:'#1c2230',amb:'#90a8d8',sun:'#d8e4ff',gaps:2},
  sab:{id:'planta', n:['Planta industrial','Industrial plant','Industrieanlage'],floor:'plate',wall:'steel',cover:'barrel',deco:'pipes',bg:'#2a2420',amb:'#c8a888',sun:'#ffc890',gaps:2},
  def:{id:'recinto',n:['Recinto fortificado','Fortified compound','Befestigtes Gelände'],floor:'dirt',wall:'sandbag',cover:'barricade',deco:'tents',bg:'#34301f',amb:'#d0c090',sun:'#fff0c0',gaps:2}
};
const fcTheme=k=>FCTH[k]||FCTH.ban;
const fcThemeName=k=>{const t=fcTheme(k);return TX(t.n[0],t.n[1],t.n[2]);};
/* celdas siguiendo una dirección hexagonal desde (x,y) */
function fcRay(x,y,d,len,C,R){const a=fromOff(x,y),out=[];for(let i=0;i<len;i++){const o=toOff(a.q+DIRS[d][0]*i,a.r+DIRS[d][1]*i);if(o.x>=0&&o.y>=0&&o.x<C&&o.y<R)out.push([o.x,o.y]);}return out;}
function fcLayout(k,C,R){
  const th=fcTheme(k).id,mid=R>>1;
  const nbs=(x,y)=>{const a=fromOff(x,y),o=[];for(const d of DIRS){const q=toOff(a.q+d[0],a.r+d[1]);if(q.x>=0&&q.y>=0&&q.x<C&&q.y<R)o.push([q.x,q.y]);}return o;};
  for(let tr=0;tr<60;tr++){
    const g=Array.from({length:R},()=>Array(C).fill(0));
    const put=(x,y,v)=>{if(x>=2&&x<=C-3&&y>=0&&y<R&&g[y][x]===0)g[y][x]=v;};
    const line=(x,y,d,n,v,gap)=>fcRay(x,y,d,n,C,R).forEach(([a,b],i)=>{if(gap!=null&&i===gap)return;put(a,b,v);});
    const scatter=(n,v)=>{for(let i=0;i<n;i++)put(2+rnd(C-4),rnd(R),v);};
    const clump=(n,v)=>{for(let i=0;i<n;i++){const x=3+rnd(C-6),y=1+rnd(R-2);put(x,y,v);if(Math.random()<.6){const q=pick(nbs(x,y));put(q[0],q[1],v);}}};
    if(th==='calle'){                          // fachadas de edificios caídos y coches
      for(let i=0;i<3;i++)line(3+rnd(C-6),2+rnd(R-2),pick([0,0,1,2]),2+rnd(2),1);
      scatter(3,1);clump(4,2);scatter(3,2);
    }else if(th==='cantina'){                  // barra y mesas
      line(4,5,0,4,1,2);line(7,R-2,0,4,1,1);clump(5,2);scatter(3,2);
    }else if(th==='mansion'){                  // salones separados por paredes con puertas
      line(4,R-1,0,R,1,2+rnd(R-4));line(7,R-1,0,R,1,2+rnd(R-4));clump(4,2);scatter(3,2);
    }else if(th==='almacen'){                  // estanterías en filas
      for(const x of [3,5,7]){line(x,R-1-rnd(2),0,R-3,1,1+rnd(R-4));}clump(5,2);scatter(3,2);
    }else if(th==='bunker'){                   // sala central con dos puertas
      const c=fromOff(5,mid);for(let i=0;i<6;i++){const a=toOff(c.q+DIRS[i][0]*2,c.r+DIRS[i][1]*2);if(i!==2&&i!==5)put(a.x,a.y,1);}
      for(const d of DIRS){const a=toOff(c.q+d[0]*2+DIRS[(DIRS.indexOf(d)+2)%6][0],c.r+d[1]*2+DIRS[(DIRS.indexOf(d)+2)%6][1]);if(Math.random()<.7)put(a.x,a.y,1);}
      scatter(4,2);
    }else if(th==='oficina'){                  // cubículos
      for(const x of [3,5,7])for(const y of [0,3,6]){if(Math.random()<.75){line(x,y+1,0,2,1);}}clump(5,2);scatter(2,2);
    }else if(th==='planta'){                   // maquinaria y tuberías
      for(let i=0;i<3;i++){const x=3+rnd(C-6),y=1+rnd(R-3);put(x,y,1);for(const q of nbs(x,y))if(Math.random()<.4)put(q[0],q[1],1);}
      line(3+rnd(2),1+rnd(3),pick([1,2]),3,1);scatter(5,2);
    }else{                                     // recinto: sacos terreros
      line(4,R-2,0,R-2,2,2+rnd(R-5));line(6,R-1,0,R,2,3+rnd(R-6));scatter(3,1);scatter(3,2);
    }
    const seen=new Set(['0,'+mid]),q=[[0,mid]];
    while(q.length){const [x,y]=q.shift();for(const [nx,ny] of nbs(x,y)){const kk=nx+','+ny;if(g[ny][nx]!==0||seen.has(kk))continue;seen.add(kk);q.push([nx,ny]);}}
    let fl=0;for(const r of g)for(const v of r)if(v===0)fl++;
    if(seen.size>=fl*.97&&seen.has((C-1)+','+mid))return g;
  }
  return Array.from({length:R},()=>Array(C).fill(0));
}
