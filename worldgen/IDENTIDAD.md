# IDENTIDAD — auditoría de identidad cultural y urbanística (Pulido 39)

Medición con `node scripts/identity-metrics.mjs salida.json 11,12` (mundos 1800 m, semillas 11 y 12). Formato de cada número: **antes → después** (semilla 11 / semilla 12). «Antes» = `main` (`42f8964`); «después» = rama `wg-identidad`.
Definiciones: *calles anchas* = km de calzada con ancho ≥ 20 m; *ceremoniales* = ≥ 24 m; *eje* = km de calles `kind:'avenue'|'axis'` (avenida ceremonial / eje industrial); *plazas* = edificios `civic_plaza|ceremonial_square|garden`; *recintos* = castillos, palacios, templos, patios chinos y recintos amurallados.

## Resumen por facción

| Facción | Qué había (identidad previa) | Qué faltaba | Qué se añadió (Pulido 39) |
|---|---|---|---|
| **Kurita** (Japón) | `jp_house` ≈ 50 % de los edificios, pagodas y templos sueltos, `jp_castle` en colina, 3 torii, calles `contour` con terrazas del terreno. Sin recintos ceremoniales ni contraste megaciudad/barrio tradicional; torii solo 3 al azar | Recinto amurallado (muro, puerta, patio, sala, linternas); muros de contención y escaleras; más torii en accesos; bloque de torres densas junto a casas tradicionales | `shrine_compound` ×2 (cultural/historical), `terrace_wall` (36), torii 3→9 (+ acceso de recintos), zona megaciudad (torres +30 %, familias solo torre) junto al castillo/templos |
| **Davion** (Europa medieval) | Palacio neoclásico en el núcleo, `neoclassical`/`euro_historic`/`georgian_house`, patrón `radial` solo con 3 anillos globales (260/520/780 m) y casco histórico de callejas aleatorias; 0 plazas, 0 recintos | Castillo normando, catedral gótica, plaza monumental, calles que irradian del castillo, casas de entramado | `norman_castle` + `civic_plaza` + `gothic_cathedral` alineados en un eje; anillos 72/140 m y 8 radios; casco histórico con arcos concéntricos; `tudor_house` |
| **Steiner** (Alemania/Prusia) | Cuadrícula, `euro_historic` ≈ 50 % (monótono), `gothic`, fábricas; sin ejes industriales distinguibles (arteriales industriales de 15–25 m como el resto), sin barroco ni complejos corporativos grandes | Barroco, ejes industriales con raíles y chimeneas, grandes complejos corporativos | `baroque_palace` (núcleo), `baroque_block`, `corp_complex`, ejes de 26–30 m a fábricas, `smokestack` ×5, `rail_siding`; cuadrícula intacta |
| **Marik** (austrohúngaro/federación) | Mezcla fija por tipo de distrito (`med_house` ≈ 35 %, `renaissance`, `arcade_row`); sin barrios con estilo propio; plaza cívica sin parlamento ni soportales | Heterogeneidad real de barrios, parlamento, plaza mayor con soportales | 9 sub-zonas (4 estilos + transición), `terrace_house`, `parliament_hall`, anillo de `arcade_row` alrededor de la plaza |
| **Liao** (China imperial/moderna) | Patios `cn_courtyard`, pagodas, torres, `imperial_palace` en el núcleo; patrón `axial` solo ensancha una línea de rejilla (22–24 m) sin conexión con el palacio; sin puertas ni arcos | Gran avenida ceremonial hasta el palacio con pailou y puerta, plaza enorme, bloques simétricos, cuadras de patios junto al eje | Avenida 28 m (+ boulevar 22 m), 2 `pailou`, `city_gate`, `ceremonial_square`, 2 `cn_admin_mega` simétricos, arboleda, farolas rojas, `cn_courtyard` forzado junto al eje |

## Métricas de código (antes → después, semilla 11 / semilla 12)

| Facción | Edificios | Calles anchas km | Ceremoniales (≥24 m) km | Eje km | Plazas | Recintos |
|---|---|---|---|---|---|---|
| kurita | 1130→1165 / 1063→1068 | 10.9→11.38 / 9.05→9.14 | 5.98→5.46 / 4.52→4.52 | 0→0 / 0→0 | 0→0 / 0→0 | 9→7 / 20→19 |
| davion | 521→526 / 497→590 | 11.79→11.65 / 10.81→10.89 | 3.34→3.26 / 3.06→3.09 | 0→0 / 0→0 | 0→1 / 0→1 | 0→1 / 0→1 |
| steiner | 655→639 / 606→554 | 13.46→14.08 / 12.01→12.73 | 4.64→6.97 / 4.67→6.7 | 0→2.31 / 0→2.41 | 0→0 / 0→0 | 1→1 / 1→1 |
| marik | 621→603 / 463→545 | 10.75→10.76 / 9.9→9.98 | 3.36→3.36 / 3.15→3.13 | 0→0 / 0→0 | 1→1 / 1→1 | 0→0 / 0→0 |
| liao | 571→579 / 624→636 | 13.74→15.68 / 10.34→10.87 | 5.15→5.47 / 4.74→5.13 | 0→0.81 / 0→0.7 | 1→2 / 1→2 | 36→44 / 75→69 |

## Proporciones de arquetipos por facción (nº de edificios, antes → después; semilla 11 / 12)

- **kurita**: jp_house 576→574 / 548→526; pagoda 60→61 / 74→73; temple 8→4 / 19→16; jp_castle 1→1 / 1→1; shrine_compound 0→2 / 0→2; terrace_wall 0→36 / 0→36; torii 3→9 / 3→9; fut_apartment 67→65 / 38→46; corp_tower 28→34 / 27→27
- **davion**: neoclassical 55→46 / 61→61; euro_historic 46→6 / 117→42; georgian_house 125→111 / 94→103; tudor_house 0→52 / 0→156; norman_castle 0→1 / 0→1; gothic_cathedral 0→1 / 0→1; civic_plaza 0→1 / 0→1
- **steiner**: euro_historic 322→274 / 328→260; gothic 50→32 / 12→7; baroque_block 0→43 / 0→42; baroque_palace 0→1 / 0→1; corp_complex 0→1 / 0→2; factory 24→31 / 11→11; mech_factory 6→3 / 2→1; smokestack 0→5 / 0→5; rail_siding 0→8 / 0→4
- **marik**: renaissance 56→51 / 54→9; arcade_row 39→47 / 51→34; med_house 215→80 / 115→83; terrace_house 0→77 / 0→129; euro_historic 0→58 / 0→44; baroque_block 0→11 / 0→18; modern_residential 0→9 / 0→3; fut_apartment 6→8 / 7→9; parliament_hall 0→1 / 0→1
- **liao**: cn_courtyard 35→43 / 74→68; cn_pagoda 102→82 / 81→89; cn_gate 56→58 / 75→81; imperial_hall 7→5 / 9→5; cn_tower_block 126→112 / 151→151; cn_admin_mega 5→3 / 4→5; pailou 0→2 / 0→2; city_gate 0→1 / 0→1; ceremonial_square 0→1 / 0→1

## Edificios por distrito (después, semilla 11; archetipo dominante)

- **kurita**: commercial → shop_row 129, corp_tower 30, fut_apartment 16; cultural → jp_house 64, pagoda 28, temple 2; government → jp_apartment 17, corp_tower 4; historical → jp_house 510, pagoda 33, temple 2; industrial → warehouse 33, factory 20, terrace_wall 7; infrastructure → torii 9; military → bunker 26, hangar 4, terrace_wall 4; park → terrace_wall 6; residential_high → jp_apartment 98, fut_apartment 49, terrace_wall 3
- **davion**: commercial → shop_row 158, glass_tower 21, neoclassical 15; cultural → neoclassical 17, university 4; government → neoclassical 9, norman_castle 1; historical → tudor_house 25, euro_historic 6, civic_plaza 1; industrial → warehouse 27, factory 10, landing_pad 1; military → bunker 20, warehouse 2, hangar 2; residential_high → georgian_house 70, modern_residential 15; residential_low → georgian_house 41, tudor_house 27, neoclassical 4
- **steiner**: commercial → shop_row 39, glass_tower 8, shopping_mall 5; cultural → euro_historic 80, baroque_block 25, gothic 20; government → neoclassical 11, gothic 11, baroque_palace 1; historical → euro_historic 194, baroque_block 14, gothic 1; industrial → warehouse 33, factory 31, hangar 2; infrastructure → smokestack 2; military → bunker 52, hangar 16, mech_factory 2; park → rail_siding 3; residential_high → euro_block 29, fut_apartment 10
- **marik**: commercial → shop_row 104, arcade_row 42, glass_tower 19; cultural → med_house 21, renaissance 9, euro_historic 9; government → arcade_row 5, renaissance_palace 2, domed_hall 2; historical → med_house 59, terrace_house 29, renaissance 20; industrial → warehouse 24, port_crane_shed 17, factory 11; military → bunker 31, hangar 2, warehouse 1; residential_high → terrace_house 35, renaissance 16, med_block 11; residential_low → euro_historic 32, modern_residential 7, fut_apartment 6
- **liao**: commercial → shop_row 89, shopping_mall 9, cn_tower_block 6; cultural → cn_pagoda 56, cn_courtyard 12, imperial_hall 1; government → imperial_hall 4, cn_admin_mega 3, cn_courtyard 2; historical → cn_gate 58, cn_courtyard 29, cn_pagoda 26; industrial → warehouse 25, factory 8, landing_pad 1; infrastructure → pailou 2, city_gate 1; military → bunker 45, hangar 4, military_hq 1; park → garden 1; residential_high → cn_tower_block 106, fut_apartment 76

## Detalle de cobertura (auditoría de lo que falta vs la identidad deseada)

- **Kurita**: *Había* ciudades escalonadas por el terreno (`terrace` .55, patrón `contour`), casas de madera, pagodas, castillo en colina. *Faltaba* el recinto ceremonial, el urbanismo de contención (muros/escaleras), los torii de acceso y la megaciudad junto al barrio tradicional → añadidos; la megaciudad se logra con familias solo-torre en un radio de 190 m del distrito comercial/residencial alto más cercano al núcleo y altura +30 % (16 torres reforzadas en semilla 11, 1 en la 12: depende de que el distrito esté cerca del núcleo). *Sigue faltando*: calles en escalera peatonales entre curvas de nivel y barrios con muros de piedra continuos.
- **Davion**: *Había* palacio neoclásico, casas georgianas, universidad, patrón radial. *Faltaba* fortaleza, catedral y una plaza monumental como estructura de la ciudad, casas medievales. *Sigue faltando*: murallas de la ciudad antigua y foso continuo (el foso del castillo es opcional por posición).
- **Steiner**: *Había* cuadrícula, gótico, industria fuerte (22 % de peso). *Faltaba* barroco y complejos corporativos y que los ejes industriales se distinguieran por ancho/raíles → ejes 26–30 m (6 carriles). *Sigue faltando*: carril ferroviario continuo y estación; los `rail_siding` solo aparecen donde las parcelas dejan hueco.
- **Marik**: *Había* mezcla renacentista/mediterránea fija. *Faltaba* barrios con estilo propio, parlamento y plaza con soportales. *Sigue faltando*: tejados rojos distintos por sub-zona (la paleta de tejados sigue siendo global).
- **Liao**: *Había* patios y pagodas dispersos, palacio imperial. *Faltaba* el eje ceremonial completo (gate → avenida → plaza → palacio) y simetría administrativa. *Sigue faltando*: murallas de ciudad y muros perimetrales de las cuadras; `huabiao` (columnas) delante del palacio solo en la plaza.

## Riesgos y verificación sin capturas
La regla de esta rama prohibía Chrome/Playwright: la geometría nueva solo se ha verificado con Node (sin NaN, triángulos acotados, sin ventanas en tapas, sin solapes con otros edificios) y **no se ha revisado visualmente**: conviene mirar castillo, catedral, recinto kurita, pailou, puerta de ciudad y farolas rojas en el navegador.
