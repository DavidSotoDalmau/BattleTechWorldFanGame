/* ================= Fase 1: armas oficiales que faltaban =================
   Valores: tablas «Arma y equipo» de Total Warfare (calor, daño, alcances, disparos por tonelada) y Compendium (coste);
   peso y ranuras: TechManual / Compendium. r = [corto, medio, largo]; tn = toneladas; sl = ranuras. */
{const W=(k,o)=>{WPN[k]=Object.assign({heat:0,min:0,c:0},o);};
 /* ---- Esfera Interior: láseres y PPC ---- */
 W('IERSL',{n:'ER láser pequeño (EI)',dmg:3,heat:2,r:[2,4,5],tn:.5,sl:1,c:11250,tech:'is'});
 W('IERML',{n:'ER láser mediano (EI)',dmg:5,heat:5,r:[4,8,12],tn:1,sl:1,c:80000,tech:'is'});
 W('IERLL',{n:'ER láser grande (EI)',dmg:8,heat:12,r:[7,14,19],tn:5,sl:2,c:200000,tech:'is'});
 W('IERPPC',{n:'ER PPC (EI)',dmg:10,heat:15,r:[7,14,23],tn:7,sl:3,c:300000,tech:'is'});
 W('ISPL',{n:'Láser de pulsos pequeño',dmg:3,heat:2,r:[1,2,3],tn:1,sl:1,c:16000,tech:'is',pl:1});
 W('IMPL',{n:'Láser de pulsos mediano',dmg:6,heat:4,r:[2,4,6],tn:2,sl:1,c:60000,tech:'is',pl:1});
 W('ILPL',{n:'Láser de pulsos grande',dmg:9,heat:10,r:[3,7,10],tn:7,sl:2,c:175000,tech:'is',pl:1});
 W('LPPC',{n:'PPC ligero',dmg:5,heat:5,r:[6,12,18],min:3,tn:3,sl:2,c:150000,tech:'is'});
 W('HPPC',{n:'PPC pesado',dmg:15,heat:15,r:[6,12,18],min:3,tn:10,sl:4,c:250000,tech:'is'});
 W('FLM',{n:'Lanzallamas',dmg:2,heat:3,r:[1,2,3],tn:1,sl:1,c:7500,tech:'is',fl:1});
 /* ---- Esfera Interior: balísticas ---- */
 W('GAUSS',{n:'Rifle Gauss (EI)',dmg:15,heat:1,r:[7,15,22],min:2,tn:15,sl:7,c:300000,am:8,at:20000,ad:1,tech:'is'});
 W('LGAUSS',{n:'Rifle Gauss ligero',dmg:8,heat:1,r:[8,17,25],min:3,tn:12,sl:5,c:275000,am:16,at:20000,ad:1,tech:'is'});
 W('HGAUSS',{n:'Rifle Gauss pesado',dmg:25,dv:[25,20,10],heat:2,r:[6,13,20],min:4,tn:18,sl:11,c:500000,am:4,at:20000,ad:1,tech:'is'});
 W('UAC2',{n:'Ultra AC/2 (EI)',dmg:2,heat:1,ultra:1,r:[8,17,25],min:3,tn:7,sl:3,c:120000,am:45,at:1000,ad:2,tech:'is'});
 W('UAC5',{n:'Ultra AC/5 (EI)',dmg:5,heat:1,ultra:1,r:[6,13,20],min:2,tn:9,sl:5,c:200000,am:20,at:9000,ad:5,tech:'is'});
 W('UAC10',{n:'Ultra AC/10 (EI)',dmg:10,heat:4,ultra:1,r:[6,12,18],tn:13,sl:7,c:320000,am:10,at:12000,ad:10,tech:'is'});
 W('UAC20',{n:'Ultra AC/20 (EI)',dmg:20,heat:8,ultra:1,r:[3,7,10],tn:15,sl:10,c:480000,am:5,at:20000,ad:20,tech:'is'});
 W('LB2X',{n:'LB 2-X (EI)',dmg:2,heat:1,lbx:2,r:[9,18,27],min:4,tn:6,sl:4,c:150000,am:45,at:2000,ad:2,tech:'is'});
 W('LB5X',{n:'LB 5-X (EI)',dmg:5,heat:1,lbx:5,r:[7,14,21],min:3,tn:7,sl:5,c:250000,am:20,at:9000,ad:5,tech:'is'});
 W('LB10X',{n:'LB 10-X (EI)',dmg:10,heat:2,lbx:10,r:[6,12,18],tn:11,sl:6,c:400000,am:10,at:12000,ad:10,tech:'is'});
 W('LB20X',{n:'LB 20-X (EI)',dmg:20,heat:6,lbx:20,r:[4,8,12],tn:14,sl:11,c:600000,am:5,at:20000,ad:20,tech:'is'});
 W('LMG',{n:'Ametralladora ligera',dmg:1,heat:0,r:[2,4,6],tn:.5,sl:1,c:5000,am:200,at:1000,ad:1,tech:'is'});
 W('HMG',{n:'Ametralladora pesada',dmg:3,heat:0,r:[1,2,2],tn:1,sl:1,c:7500,am:100,at:1000,ad:3,tech:'is'});
 /* ---- Esfera Interior: misiles ---- */
 W('SSRM2',{n:'Streak SRM 2 (EI)',dmg:2,cl:2,st:1,heat:2,r:[3,6,9],tn:1.5,sl:1,c:15000,am:50,at:54000,ad:4,fam:'ssrm',tech:'is'});
 W('SSRM4',{n:'Streak SRM 4 (EI)',dmg:2,cl:4,st:1,heat:3,r:[3,6,9],tn:3,sl:1,c:90000,am:25,at:54000,ad:8,fam:'ssrm',tech:'is'});
 W('SSRM6',{n:'Streak SRM 6 (EI)',dmg:2,cl:6,st:1,heat:4,r:[3,6,9],tn:4.5,sl:2,c:120000,am:15,at:54000,ad:12,fam:'ssrm',tech:'is'});
 const mrm=(s,h,t,sl,c,am)=>W('MRM'+s,{n:'MRM '+s,dmg:1,cl:s,grp:5,heat:h,r:[3,8,15],tb:1,tn:t,sl:sl,c:c,am:am,at:5000,ad:s,fam:'mrm',tech:'is'});
 mrm(10,4,3,2,30000,24);mrm(20,6,7,3,125000,12);mrm(30,10,10,5,225000,8);mrm(40,12,12,7,350000,6);
 /* ---- Clan: láseres ---- */
 W('CERMS',{n:'ER micro láser',dmg:2,heat:1,r:[1,2,4],tn:.25,sl:1,c:10000,tech:'clan'});
 W('CHSL',{n:'Láser pesado pequeño',dmg:6,heat:3,r:[1,2,3],tn:.5,sl:1,c:15000,tech:'clan'});
 W('CHML',{n:'Láser pesado mediano',dmg:10,heat:7,r:[3,6,9],tn:1,sl:2,c:100000,tech:'clan'});
 W('CHLL',{n:'Láser pesado grande',dmg:16,heat:18,r:[5,10,15],tn:4,sl:3,c:250000,tech:'clan'});
 W('CSPL',{n:'Láser de pulsos pequeño (Clan)',dmg:3,heat:2,r:[2,4,6],tn:1,sl:1,c:16000,tech:'clan',pl:1});
 W('CLPL',{n:'Láser de pulsos grande (Clan)',dmg:10,heat:10,r:[6,14,20],tn:6,sl:2,c:175000,tech:'clan',pl:1});
 W('CMIPL',{n:'Micro láser de pulsos',dmg:3,heat:1,r:[1,2,3],tn:.5,sl:1,c:12500,tech:'clan',pl:1});
 W('CFLM',{n:'Lanzallamas (Clan)',dmg:2,heat:3,r:[1,2,3],tn:.5,sl:1,c:7500,tech:'clan',fl:1});
 /* ---- Clan: balísticas ---- */
 W('CUAC2',{n:'Ultra AC/2 (Clan)',dmg:2,heat:1,ultra:1,r:[9,18,27],min:2,tn:5,sl:2,c:120000,am:45,at:1000,ad:2,tech:'clan'});
 W('CUAC5',{n:'Ultra AC/5 (Clan)',dmg:5,heat:1,ultra:1,r:[7,14,21],tn:7,sl:3,c:200000,am:20,at:9000,ad:5,tech:'clan'});
 W('CUAC20',{n:'Ultra AC/20 (Clan)',dmg:20,heat:7,ultra:1,r:[4,8,12],tn:12,sl:8,c:480000,am:5,at:20000,ad:20,tech:'clan'});
 W('CLB2X',{n:'LB 2-X (Clan)',dmg:2,heat:1,lbx:2,r:[10,20,30],min:4,tn:5,sl:3,c:150000,am:45,at:2000,ad:2,tech:'clan'});
 W('CLB5X',{n:'LB 5-X (Clan)',dmg:5,heat:1,lbx:5,r:[8,15,24],min:3,tn:7,sl:4,c:250000,am:20,at:9000,ad:5,tech:'clan'});
 W('CLB20X',{n:'LB 20-X (Clan)',dmg:20,heat:6,lbx:20,r:[4,8,12],tn:12,sl:9,c:600000,am:5,at:20000,ad:20,tech:'clan'});
 W('CMG',{n:'Ametralladora (Clan)',dmg:2,heat:0,r:[1,2,3],tn:.25,sl:1,c:5000,am:200,at:1000,ad:2,tech:'clan'});
 W('CLMG',{n:'Ametralladora ligera (Clan)',dmg:1,heat:0,r:[2,4,6],tn:.125,sl:1,c:5000,am:200,at:1000,ad:1,tech:'clan'});
 W('CHMG',{n:'Ametralladora pesada (Clan)',dmg:3,heat:0,r:[1,2,2],tn:.5,sl:1,c:7500,am:100,at:1000,ad:3,tech:'clan'});
 /* ---- Clan: misiles ---- */
 W('CLRM5',{n:'LRM 5 (Clan)',dmg:1,cl:5,grp:5,heat:2,r:[7,14,21],tn:1,sl:1,c:30000,am:24,at:30000,ad:5,fam:'lrm',tech:'clan'});
 const csrm=(s,h,t,c,am)=>W('CSRM'+s,{n:'SRM '+s+' (Clan)',dmg:2,cl:s,heat:h,r:[3,6,9],tn:t,sl:1,c:c,am:am,at:27000,ad:s*2,fam:'srm',tech:'clan'});
 csrm(2,2,.5,10000,50);csrm(4,3,1,60000,25);csrm(6,4,1.5,80000,15);
 const atm=(s,h,t,sl,c,am)=>W('CATM'+s,{n:'ATM '+s,dmg:2,cl:s,gpt:5,heat:h,r:[5,10,15],min:4,tn:t,sl:sl,c:c,am:am,at:15000,ad:s*2,fam:'atm',tech:'clan'});
 atm(3,2,1.5,2,50000,20);atm(6,4,3.5,3,125000,10);atm(9,6,5,4,225000,7);atm(12,8,7,5,350000,5);
 /* ---- electrónica con munición ---- */
 W('NARC',{n:'Baliza Narc',dmg:0,heat:0,r:[3,6,9],tn:3,sl:2,c:100000,am:6,at:6000,ad:2,tech:'is',narc:1});
 W('CNARC',{n:'Baliza Narc (Clan)',dmg:0,heat:0,r:[4,8,12],tn:2,sl:1,c:100000,am:6,at:6000,ad:2,tech:'clan',narc:1});
 W('AMS',{n:'Antimisiles (munición)',dmg:0,heat:1,r:[0,0,0],tn:0,sl:0,c:0,am:12,at:2000,ad:2,tech:'is',ns:1});
 W('CAMS',{n:'Antimisiles Clan (munición)',dmg:0,heat:1,r:[0,0,0],tn:0,sl:0,c:0,am:24,at:2000,ad:2,tech:'clan',ns:1});
 /* tecnología de las armas que ya existían y que ahora tienen versión Clan propia */
 for(const k of ['MG','SRM2','SRM4','SRM6'])WPN[k].tech='is';
}
/* tabla de impactos de clúster (Total Warfare p.122): añade los calibres 3, 7, 9, 12, 30 y 40 */
Object.assign(CL,{3:[1,1,1,2,2,2,2,2,3,3,3],7:[2,2,3,4,4,4,4,6,6,7,7],9:[3,3,4,5,5,5,5,7,7,9,9],12:[4,4,5,8,8,8,8,10,10,12,12],30:[10,10,12,18,18,18,18,24,24,30,30],40:[12,12,18,24,24,24,24,32,32,40,40]});
/* armas de fuego directo (las mejora la computadora de adquisición de blancos) */
for(const k in WPN){const w=WPN[k];if(w.inf)continue;w.direct=/^(SL|ML|LL|PPC|AC\d+|IERSL|IERML|IERLL|IERPPC|ISPL|IMPL|ILPL|LPPC|HPPC|GAUSS|LGAUSS|HGAUSS|UAC\d+|LB\d+X|CERSL|CERML|CERLL|CERPPC|CMPL|CERMS|CHSL|CHML|CHLL|CSPL|CLPL|CMIPL|CUAC\d+|CGAUSS|CLB\d+X)$/.test(k)?1:0;}
/* los mechs de tecnología Clan escritos a mano usaban las SRM y la MG de la Esfera Interior: pasan a sus versiones Clan (más ligeras) */
{const CM={MG:'CMG',SRM2:'CSRM2',SRM4:'CSRM4',SRM6:'CSRM6'};
 for(const k in MECHS){const d=MECHS[k];if(!d.clan)continue;d.wp.forEach(x=>{if(CM[x[0]])x[0]=CM[x[0]];});d.am.forEach(x=>{if(CM[x[0]])x[0]=CM[x[0]];});}}
