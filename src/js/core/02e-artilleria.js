/* ================= Fase 3: artillería montada =================
   Compendium (tabla de artillería, p.113 y «Onboard artillery fire»): daño en el hex objetivo (art.d) y en los hexes adyacentes (art.a).
   Peso/ranuras/calor/munición por tonelada: Total Warfare. */
{const W=(k,o)=>{WPN[k]=Object.assign({heat:0,min:0,c:0,art:1},o);};
 W('ARIV',{n:'Arrow IV',dmg:20,heat:10,r:[1,40,80],tn:15,sl:15,c:450000,am:5,at:10000,ad:2,tech:'is',ad_:20,adj:10,hom:1});
 W('CARIV',{n:'Arrow IV (Clan)',dmg:20,heat:10,r:[1,40,80],tn:12,sl:12,c:450000,am:5,at:12000,ad:2,tech:'clan',adj:10,hom:1});
 W('THUMP',{n:'Thumper',dmg:5,heat:5,r:[1,40,80],tn:15,sl:15,c:187500,am:20,at:5000,ad:2,tech:'is',adj:2});
 W('SNIP',{n:'Sniper',dmg:10,heat:10,r:[1,40,80],tn:20,sl:20,c:300000,am:10,at:6000,ad:2,tech:'is',adj:6});
 W('LTOM',{n:'Long Tom',dmg:20,heat:20,r:[1,40,80],tn:30,sl:30,c:450000,am:5,at:10000,ad:2,tech:'is',adj:10});
 for(const k of['ARIV','CARIV','THUMP','SNIP','LTOM'])delete WPN[k].ad_;
}
