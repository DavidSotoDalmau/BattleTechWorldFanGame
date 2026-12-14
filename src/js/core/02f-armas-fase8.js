/* ================= Fase 8: RAC, MML, rifle de plasma y SRM Inferno =================
   Total Warfare. RAC: 4 disparos por salva (tabla de clúster, 1 de calor y 1 de munición por disparo; atasco con un 2 natural).
   MML: modo SRM a ≤6 hex y LRM a ≥7 (mínimo 6) con la misma munición. Plasma: daño 10 y +1D6 de calor al mech blanco.
   Inferno: sin daño; cada misil que impacta suma 2 de calor al blanco (máx. 15 por ataque). */
{const W=(k,o)=>{WPN[k]=Object.assign({heat:0,min:0,c:0},o);};
 W('RAC2',{n:'AC rotativa/2',dmg:2,cl:4,grp:2,rac:1,sh:4,heat:4,r:[6,12,18],min:2,tn:8,sl:3,c:175000,am:45,at:7500,ad:2,tech:'is',direct:1});
 W('RAC5',{n:'AC rotativa/5',dmg:5,cl:4,grp:5,rac:1,sh:4,heat:4,r:[6,12,18],min:3,tn:10,sl:6,c:275000,am:20,at:12000,ad:5,tech:'is',direct:1});
 W('PLASR',{n:'Rifle de plasma',dmg:10,heat:10,r:[5,10,15],tn:6,sl:2,c:260000,am:10,at:10000,ad:2,tech:'is',th6:1});
 for(const [n,t,s,h,la,sa] of [[3,1.5,2,2,40,20],[5,3,4,3,24,12],[7,4.5,6,4,17,8],[9,6,8,5,13,6]]){
   W('MML'+n,{n:'MML '+n,dmg:1,cl:n,heat:h,r:[7,14,21],min:6,tn:t,sl:s,c:n*25000+25000,am:la,at:30000,ad:5,fam:'lrm',tech:'is',mml:1});
   W('MML'+n+'S',{n:'MML '+n+' (SRM)',dmg:2,cl:n,heat:h,r:[3,6,9],min:0,tn:t,sl:s,c:0,am:la,at:30000,ad:5,fam:'srm',tech:'is',ns:1,mmlv:1});
   W('MML'+n+'L',{n:'MML '+n+' (LRM)',dmg:1,cl:n,grp:5,heat:h,r:[7,14,21],min:6,tn:t,sl:s,c:0,am:la,at:30000,ad:5,fam:'lrm',tech:'is',ns:1,mmlv:1});
 }
 for(const n of[2,4,6])W('INF'+n,{n:'SRM '+n+' Inferno',dmg:0,cl:n,heat:n===2?2:n===4?3:4,r:[3,6,9],min:0,tn:n===2?1:n===4?2:3,sl:1,c:n*15000+10000,am:15,at:12000,ad:3,fam:'srm',tech:'is',inf:0,infern:1});
}
/* arma efectiva según la distancia (MML) */
const wEff=(k,R)=>{const w=WPN[k];return w&&w.mml?WPN[k+(R>=7?'L':'S')]:w;};
