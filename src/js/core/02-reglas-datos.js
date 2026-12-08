/* ================= datos de reglas ================= */
const LOCS=['H','CT','LT','RT','LA','RA','LL','RL'];
const LOCN={H:'Cabeza',CT:'Torso central',LT:'Torso izq.',RT:'Torso der.',LA:'Brazo izq.',RA:'Brazo der.',LL:'Pierna izq.',RL:'Pierna der.'};
const XFER={LA:'LT',RA:'RT',LL:'LT',RL:'RT',LT:'CT',RT:'CT'};
const IS_TAB={20:[6,5,3,4],25:[8,6,4,6],30:[10,7,5,7],35:[11,8,6,8],40:[12,10,6,10],45:[14,11,7,11],50:[16,12,8,12],55:[18,13,9,13],60:[20,14,10,14],65:[21,15,10,15],70:[22,15,11,15],75:[23,16,12,16],80:[25,17,13,17],85:[27,18,14,18],90:[29,19,15,19],95:[30,20,16,20],100:[31,21,17,21],
  /* superpesados (105–200 t, solo Dark Age); valores aproximados a la tabla de Tactical Operations */
  105:[32,22,17,22],110:[34,23,18,23],115:[35,24,19,24],120:[36,25,20,25],125:[38,26,21,26],130:[39,27,21,27],135:[41,28,22,28],140:[42,29,22,29],145:[44,31,23,31],150:[45,32,24,32],155:[47,33,25,33],160:[48,34,26,34],165:[50,35,27,35],170:[51,36,27,36],175:[53,37,28,37],180:[54,38,29,38],185:[56,39,30,39],190:[57,40,31,40],195:[59,41,32,41],200:[60,42,33,42]};
const LT_F={2:'CT',3:'RA',4:'RA',5:'RL',6:'RT',7:'CT',8:'LT',9:'LL',10:'LA',11:'LA',12:'H'};
const LT_L={2:'LT',3:'LL',4:'LL',5:'LA',6:'LA',7:'LT',8:'CT',9:'RT',10:'RA',11:'RL',12:'H'};
const LT_R={2:'RT',3:'RL',4:'RL',5:'RA',6:'RA',7:'RT',8:'CT',9:'LT',10:'LA',11:'LL',12:'H'};
const PUNCH={1:'LA',2:'LT',3:'CT',4:'RT',5:'RA',6:'H'};
const CL={2:[1,1,1,1,1,1,2,2,2,2,2],4:[1,2,2,2,2,3,3,3,3,4,4],5:[1,2,2,3,3,3,3,4,4,5,5],6:[2,2,3,3,4,4,4,5,5,6,6],10:[3,3,4,6,6,6,6,8,8,10,10],15:[5,5,6,9,9,9,9,12,12,15,15],20:[6,6,9,12,12,12,12,16,16,20,20]};
const WPN={
 SL:{n:'Láser pequeño',dmg:1,heat:1,r:[1,2,3],min:0,sl:1,c:11250},
 ML:{n:'Láser mediano',dmg:5,heat:3,r:[3,6,9],min:0,sl:1,c:40000},
 LL:{n:'Láser grande',dmg:8,heat:8,r:[5,10,15],min:0,sl:2,c:100000},
 PPC:{n:'PPC',dmg:10,heat:10,r:[6,12,18],min:3,sl:3,c:200000},
 MG:{n:'Ametralladora',dmg:2,heat:0,r:[1,2,3],min:0,sl:1,c:5000,am:200,at:1000,ad:2},
 AC2:{n:'AC/2',dmg:2,heat:1,r:[8,16,24],min:4,sl:1,c:75000,am:45,at:1000,ad:2},
 AC5:{n:'AC/5',dmg:5,heat:1,r:[6,12,18],min:3,sl:4,c:125000,am:20,at:4500,ad:5},
 AC10:{n:'AC/10',dmg:10,heat:3,r:[5,10,15],min:0,sl:7,c:200000,am:10,at:6000,ad:10},
 AC20:{n:'AC/20',dmg:20,heat:7,r:[3,6,9],min:0,sl:10,c:300000,am:5,at:10000,ad:20},
 LRM5:{n:'LRM 5',dmg:1,cl:5,grp:5,heat:2,r:[7,14,21],min:6,sl:1,c:30000,am:24,at:30000,ad:5},
 LRM10:{n:'LRM 10',dmg:1,cl:10,grp:5,heat:4,r:[7,14,21],min:6,sl:2,c:100000,am:12,at:30000,ad:10},
 LRM15:{n:'LRM 15',dmg:1,cl:15,grp:5,heat:5,r:[7,14,21],min:6,sl:3,c:175000,am:8,at:30000,ad:15},
 LRM20:{n:'LRM 20',dmg:1,cl:20,grp:5,heat:6,r:[7,14,21],min:6,sl:5,c:250000,am:6,at:30000,ad:20},
 SRM2:{n:'SRM 2',dmg:2,cl:2,heat:2,r:[3,6,9],min:0,sl:1,c:10000,am:50,at:27000,ad:4},
 SRM4:{n:'SRM 4',dmg:2,cl:4,heat:3,r:[3,6,9],min:0,sl:1,c:60000,am:25,at:27000,ad:8},
 SRM6:{n:'SRM 6',dmg:2,cl:6,heat:4,r:[3,6,9],min:0,sl:2,c:80000,am:15,at:27000,ad:12},
 /* tecnología Clan */
 CERSL:{n:'ER láser pequeño',dmg:5,heat:2,r:[2,4,6],min:0,sl:1,c:31000},
 CERML:{n:'ER láser mediano',dmg:7,heat:5,r:[5,10,15],min:0,sl:1,c:80000},
 CERLL:{n:'ER láser grande',dmg:10,heat:12,r:[8,15,25],min:0,sl:1,c:200000},
 CERPPC:{n:'ER PPC',dmg:15,heat:15,r:[7,14,23],min:0,sl:2,c:300000},
 CMPL:{n:'Láser de pulsos medio',dmg:7,heat:4,r:[2,4,6],min:0,sl:1,c:120000,pl:1},
 CLRM10:{n:'LRM 10 (Clan)',dmg:1,cl:10,grp:5,heat:4,r:[7,14,21],min:0,sl:1,c:100000,am:12,at:30000,ad:10},
 CLRM15:{n:'LRM 15 (Clan)',dmg:1,cl:15,grp:5,heat:5,r:[7,14,21],min:0,sl:2,c:175000,am:8,at:30000,ad:15},
 CLRM20:{n:'LRM 20 (Clan)',dmg:1,cl:20,grp:5,heat:6,r:[7,14,21],min:0,sl:4,c:250000,am:6,at:30000,ad:20},
 CSSRM2:{n:'Streak SRM 2',dmg:2,cl:2,st:1,heat:2,r:[3,6,9],min:0,sl:1,c:15000,am:50,at:27000,ad:4},
 CSSRM4:{n:'Streak SRM 4',dmg:2,cl:4,st:1,heat:3,r:[3,6,9],min:0,sl:1,c:90000,am:25,at:27000,ad:8},
 CSSRM6:{n:'Streak SRM 6',dmg:2,cl:6,st:1,heat:4,r:[3,6,9],min:0,sl:2,c:120000,am:15,at:27000,ad:12},
 CUAC10:{n:'Ultra AC/10',dmg:10,heat:3,ultra:1,r:[6,12,18],min:0,sl:4,c:320000,am:10,at:12000,ad:10},
 CGAUSS:{n:'Rifle Gauss',dmg:15,heat:1,r:[7,15,22],min:2,sl:6,c:300000,am:8,at:20000,ad:1},
 CLB10X:{n:'LB 10-X',dmg:10,heat:2,r:[6,12,18],min:0,sl:5,c:200000,am:10,at:12000,ad:10}
};
/* wp: [arma, localización]; am: [arma, localización, toneladas] */
const MECHS={
 LCT1V:{n:'Locust',v:'LCT-1V',t:20,w:8,j:0,af:40,hs:10,wp:[['ML','H'],['MG','LA'],['MG','RA']],am:[['MG','CT',1]],c:1000000},
 STG3R:{n:'Stinger',v:'STG-3R',t:20,w:6,j:6,af:48,hs:10,wp:[['ML','RA'],['MG','LA'],['MG','RT']],am:[['MG','RT',1]],c:1300000},
 WSP1A:{n:'Wasp',v:'WSP-1A',t:20,w:6,j:6,af:48,hs:10,wp:[['ML','RA'],['SRM2','LT']],am:[['SRM2','LT',1]],c:1400000},
 COM2D:{n:'Commando',v:'COM-2D',t:25,w:6,j:0,af:56,hs:10,wp:[['SRM6','LT'],['SRM4','RT'],['ML','RA']],am:[['SRM6','LT',1],['SRM4','RT',1]],c:2300000},
 JR7D:{n:'Jenner',v:'JR7-D',t:35,w:6,j:6,af:80,hs:10,wp:[['ML','LA'],['ML','LA'],['ML','RA'],['ML','RA'],['SRM4','CT']],am:[['SRM4','LT',1]],c:3400000},
 PXH1:{n:'Phoenix Hawk',v:'PXH-1',t:45,w:6,j:6,af:134,hs:10,wp:[['LL','RA'],['ML','LA'],['ML','LT'],['MG','LT'],['MG','RT']],am:[['MG','RT',1]],c:4000000},
 WVR6R:{n:'Wolverine',v:'WVR-6R',t:55,w:5,j:5,af:160,hs:10,wp:[['AC5','RA'],['SRM6','LT'],['ML','LA']],am:[['AC5','RT',1],['SRM6','LT',1]],c:4500000},
 SHD2H:{n:'Shadow Hawk',v:'SHD-2H',t:55,w:5,j:3,af:160,hs:10,wp:[['AC5','RA'],['LRM5','LT'],['SRM2','LT'],['ML','H']],am:[['AC5','RT',1],['LRM5','LT',1],['SRM2','RT',1]],c:4000000},
 GRF1N:{n:'Griffin',v:'GRF-1N',t:55,w:5,j:5,af:160,hs:10,wp:[['PPC','RA'],['LRM10','LA'],['ML','LT']],am:[['LRM10','LT',1]],c:4200000},
 HBK4G:{n:'Hunchback',v:'HBK-4G',t:50,w:4,j:0,af:160,hs:10,wp:[['AC20','RT'],['ML','LA'],['ML','RA'],['SL','H']],am:[['AC20','LT',2]],c:3600000},
 CN9A:{n:'Centurion',v:'CN9-A',t:50,w:4,j:0,af:160,hs:10,wp:[['AC10','RA'],['LRM10','LT'],['ML','LA'],['ML','LA']],am:[['AC10','RT',2],['LRM10','LT',1]],c:3800000},
 RFL3N:{n:'Rifleman',v:'RFL-3N',t:60,w:4,j:0,af:176,hs:15,wp:[['LL','LA'],['LL','RA'],['AC2','LT'],['AC2','RT']],am:[['AC2','LT',1],['AC2','RT',1]],c:5800000},
 TDR5S:{n:'Thunderbolt',v:'TDR-5S',t:65,w:4,j:0,af:200,hs:15,wp:[['LL','RA'],['LRM15','LT'],['SRM2','RT'],['ML','LA'],['ML','LA'],['ML','H']],am:[['LRM15','LT',1],['SRM2','RT',1]],c:6300000},
 WHM6R:{n:'Warhammer',v:'WHM-6R',t:70,w:4,j:0,af:200,hs:16,wp:[['PPC','RA'],['PPC','LA'],['ML','LT'],['ML','RT'],['SRM6','RT'],['MG','LT']],am:[['SRM6','RT',1],['MG','LT',1]],c:6000000},
 MAD3R:{n:'Marauder',v:'MAD-3R',t:75,w:4,j:0,af:232,hs:15,wp:[['PPC','RA'],['PPC','LA'],['AC5','RT'],['ML','LT'],['ML','LT']],am:[['AC5','RT',2]],c:7300000},
 ARC2R:{n:'Archer',v:'ARC-2R',t:70,w:4,j:0,af:200,hs:20,wp:[['LRM20','LT'],['LRM20','RT'],['ML','LA'],['ML','LA'],['ML','RA'],['ML','RA']],am:[['LRM20','LT',2],['LRM20','RT',1]],c:6500000},
 AWS8Q:{n:'Awesome',v:'AWS-8Q',t:80,w:3,j:0,af:240,hs:18,wp:[['PPC','RA'],['PPC','LA'],['PPC','RT']],am:[],c:9800000},
 AS7D:{n:'Atlas',v:'AS7-D',t:100,w:3,j:0,af:304,hs:20,wp:[['AC20','RT'],['LRM20','LT'],['ML','LA'],['ML','LA'],['ML','RA'],['ML','RA'],['SRM6','CT']],am:[['AC20','RT',2],['LRM20','LT',2],['SRM6','LT',1]],c:9600000},
 /* más diseños de la Esfera Interior (valores aproximados) */
 SDR5V:{n:'Spider',v:'SDR-5V',t:30,w:8,j:8,af:64,hs:10,wp:[['ML','LA'],['ML','RA']],am:[],c:1800000},
 PNT9R:{n:'Panther',v:'PNT-9R',t:35,w:5,j:0,af:105,hs:10,wp:[['PPC','RA'],['SRM4','LT']],am:[['SRM4','LT',1]],c:3500000},
 VLKQA:{n:'Valkyrie',v:'VLK-QA',t:30,w:6,j:0,af:80,hs:10,wp:[['LL','RA'],['LRM10','LT']],am:[['LRM10','LT',1]],c:2600000},
 TBT5N:{n:'Trebuchet',v:'TBT-5N',t:50,w:5,j:5,af:140,hs:10,wp:[['LRM15','LT'],['ML','RA'],['ML','LA'],['ML','H']],am:[['LRM15','LT',1]],c:4800000},
 BJ1:{n:'Blackjack',v:'BJ-1',t:45,w:4,j:4,af:120,hs:10,wp:[['AC2','LA'],['AC2','RA'],['ML','LT'],['ML','RT']],am:[['AC2','LT',1],['AC2','RT',1]],c:3700000},
 CPLTC1:{n:'Catapult',v:'CPLT-C1',t:65,w:4,j:4,af:190,hs:12,wp:[['LRM15','LT'],['LRM15','RT'],['ML','LA'],['ML','LA'],['ML','RA'],['ML','RA']],am:[['LRM15','LT',2],['LRM15','RT',1]],c:5600000},
 CPLTK2:{n:'Catapult',v:'CPLT-K2',t:65,w:4,j:4,af:190,hs:15,wp:[['PPC','LA'],['PPC','RA'],['MG','LT'],['MG','RT']],am:[['MG','LT',1]],c:5400000},
 DRG1N:{n:'Dragon',v:'DRG-1N',t:60,w:5,j:0,af:160,hs:14,wp:[['AC5','RA'],['PPC','LA'],['PPC','LT'],['MG','RT']],am:[['AC5','RT',2],['MG','RT',1]],c:5900000},
 CRD3R:{n:'Crusader',v:'CRD-3R',t:65,w:4,j:0,af:190,hs:12,wp:[['LRM15','LT'],['LRM15','RT'],['SRM4','LA'],['SRM4','RA'],['ML','LA'],['ML','RA']],am:[['LRM15','LT',1],['LRM15','RT',1],['SRM4','LT',1]],c:6400000},
 ON1K:{n:'Orion',v:'ON1-K',t:75,w:4,j:0,af:232,hs:14,wp:[['AC10','RA'],['LRM10','LT'],['SRM6','RT'],['ML','LA']],am:[['AC10','RT',2],['LRM10','LT',1],['SRM6','RT',1]],c:7500000},
 STK3F:{n:'Stalker',v:'STK-3F',t:85,w:3,j:0,af:250,hs:20,wp:[['LL','LA'],['LL','RA'],['SRM6','LT'],['SRM6','RT'],['ML','LT'],['ML','RT'],['ML','CT']],am:[['SRM6','LT',2],['SRM6','RT',1]],c:9000000},
 VTR9B:{n:'Victor',v:'VTR-9B',t:80,w:4,j:4,af:240,hs:15,wp:[['AC20','RA'],['ML','LA'],['ML','LA'],['SRM4','LT']],am:[['AC20','RT',2],['SRM4','LT',1]],c:8200000},
 ZEU6S:{n:'Zeus',v:'ZEU-6S',t:80,w:4,j:0,af:240,hs:15,wp:[['LL','RA'],['AC5','RT'],['LRM15','LT'],['MG','LA'],['MG','LA']],am:[['AC5','RT',2],['LRM15','LT',1],['MG','LA',1]],c:8000000},
 /* Clan: disipadores dobles, armas ER y de pulsos; configuraciones Prime/A/B (aproximadas) */
 DSHP:{n:'Fire Moth',v:'Prime',t:20,w:8,j:0,af:56,hs:10,dh:1,clan:1,wp:[['CERML','RA'],['CERML','LA'],['CERSL','CT']],am:[],c:3000000},
 DSHA:{n:'Fire Moth',v:'A',t:20,w:8,j:0,af:56,hs:10,dh:1,clan:1,wp:[['CMPL','RA'],['CMPL','LA'],['CERSL','H']],am:[],c:3200000},
 ULLP:{n:'Kit Fox',v:'Prime',t:30,w:6,j:0,af:80,hs:10,dh:1,clan:1,wp:[['CERML','RA'],['CERML','LA'],['SRM4','LT'],['MG','RT']],am:[['SRM4','LT',1],['MG','RT',1]],c:4200000},
 PUMP:{n:'Adder',v:'Prime',t:35,w:6,j:0,af:100,hs:10,dh:1,clan:1,wp:[['CERPPC','RA'],['CMPL','LA'],['CMPL','LA']],am:[],c:5500000},
 VULP:{n:'Mad Dog',v:'Prime',t:60,w:4,j:0,af:170,hs:12,dh:1,clan:1,wp:[['CLRM20','LT'],['CLRM20','RT'],['CERML','LA'],['CERML','RA'],['MG','LT']],am:[['CLRM20','LT',2],['CLRM20','RT',2],['MG','LT',1]],c:8000000},
 VULA:{n:'Mad Dog',v:'A',t:60,w:4,j:0,af:170,hs:12,dh:1,clan:1,wp:[['CERLL','RA'],['CERLL','LA'],['CLRM10','LT'],['CLRM10','RT']],am:[['CLRM10','LT',2],['CLRM10','RT',2]],c:8400000},
 LOKP:{n:'Hellbringer',v:'Prime',t:65,w:5,j:0,af:200,hs:15,dh:1,clan:1,wp:[['CERPPC','RA'],['CERPPC','LA'],['CERML','LT'],['CERML','RT'],['SRM4','CT']],am:[['SRM4','LT',1]],c:9000000},
 EBJP:{n:'Ebon Jaguar',v:'Prime',t:65,w:5,j:0,af:200,hs:14,dh:1,clan:1,wp:[['CERLL','RA'],['CERLL','LA'],['CMPL','LT'],['CMPL','RT'],['CLRM10','CT']],am:[['CLRM10','LT',2]],c:9000000},
 STCP:{n:'Stormcrow',v:'Prime',t:55,w:5,j:0,af:160,hs:12,dh:1,clan:1,wp:[['CERLL','RA'],['CERLL','LA'],['CMPL','LT'],['CMPL','RT'],['CSSRM4','CT']],am:[['CSSRM4','LT',1]],c:7500000},
 NOVP:{n:'Black Hawk',v:'Prime',t:50,w:5,j:0,af:160,hs:12,dh:1,clan:1,wp:[['CERML','LA'],['CERML','LA'],['CERML','RA'],['CERML','RA'],['CERML','LT'],['CERML','RT']],am:[],c:7000000},
 THRP:{n:'Summoner',v:'Prime',t:70,w:4,j:4,af:208,hs:15,dh:1,clan:1,wp:[['CERPPC','RA'],['CLB10X','LA'],['CLRM15','LT'],['CERML','RT'],['CERML','RT']],am:[['CLB10X','LT',2],['CLRM15','LT',1]],c:10500000},
 TWP:{n:'Timber Wolf',v:'Prime',t:75,w:5,j:0,af:224,hs:15,dh:1,clan:1,wp:[['CERLL','RA'],['CERLL','LA'],['CLRM20','LT'],['CLRM20','RT'],['CMPL','LT'],['CMPL','RT']],am:[['CLRM20','LT',2],['CLRM20','RT',2]],c:11000000},
 TWA:{n:'Timber Wolf',v:'A',t:75,w:5,j:0,af:224,hs:15,dh:1,clan:1,wp:[['CERPPC','RA'],['CERPPC','LA'],['CLRM15','LT'],['CLRM15','RT'],['CERML','CT']],am:[['CLRM15','LT',2],['CLRM15','RT',2]],c:11500000},
 TWB:{n:'Timber Wolf',v:'B',t:75,w:5,j:0,af:224,hs:15,dh:1,clan:1,wp:[['CGAUSS','RA'],['CMPL','LA'],['CMPL','LA'],['CSSRM6','LT'],['CSSRM6','RT']],am:[['CGAUSS','RT',3],['CSSRM6','LT',2],['CSSRM6','RT',2]],c:12000000},
 MSKP:{n:'Warhawk',v:'Prime',t:85,w:4,j:0,af:250,hs:20,dh:1,clan:1,wp:[['CERPPC','RA'],['CERPPC','LA'],['CERLL','LT'],['CERLL','RT'],['CMPL','CT']],am:[],c:15000000},
 DWLP:{n:'Dire Wolf',v:'Prime',t:100,w:3,j:0,af:300,hs:20,dh:1,clan:1,wp:[['CERLL','RA'],['CERLL','LA'],['CUAC10','LT'],['CUAC10','RT'],['CERML','LT'],['CERML','RT'],['CMPL','CT']],am:[['CUAC10','LT',2],['CUAC10','RT',2]],c:20000000}
};
const WT={SL:.5,ML:1,LL:5,PPC:7,MG:.5,AC2:6,AC5:8,AC10:12,AC20:14,LRM5:2,LRM10:5,LRM15:7,LRM20:10,SRM2:1,SRM4:2,SRM6:3,CERSL:.5,CERML:1,CERLL:4,CERPPC:6,CMPL:2,CLRM10:2.5,CLRM15:3.5,CLRM20:5,CSSRM2:1,CSSRM4:2,CSSRM6:3,CUAC10:10,CGAUSS:12,CLB10X:10};
for(const k in WT)WPN[k].tn=WT[k];
const rating=k=>{const d=MECHS[k];let f=0;d.wp.forEach(([w])=>{const W=WPN[w];f+=(W.cl?W.cl*W.dmg*.6:W.dmg)*(W.r[1]>=10?1.15:1)*(W.ultra?1.6:1);});return Math.round(d.t*1.5+f*5+d.af/10+d.w*5);};

