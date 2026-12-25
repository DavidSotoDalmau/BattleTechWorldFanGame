# BattleTech WorldGen (módulo independiente)

Generador procedural determinista de ciudades para las 5 Casas, con visor Three.js. Vive aparte del juego (`../index.html`) y se enlazará más adelante.

```
npm install
npm run dev        # visor en caliente
npm test           # 32 tests (determinismo, conectividad, solapes, calzada/agua)
npm run build      # estático; WORLDGEN_BASE=/BattleTechWorldFanGame/worldgen/ para GitHub Pages
```

## Estado por hito (spec del usuario)

| Hito | Estado |
|---|---|
| 1 Núcleo (semillas, terreno, cámaras, luz, UI) | **Hecho**: RNG por flujos (`rng.js`), `heightAt/slopeAt/terrainTypeAt`, cámaras aérea/libre/infantería, hora del día, calidad |
| 2 Planificación urbana | **Hecho (primera versión)**: distritos Voronoi ponderados, carreteras A* + calles locales por patrón de facción, grafo conexo validado, parcelas frontales, depuración de distritos y parcelas |
| 3 Arquitectura procedural | **Parcial**: ~40 arquetipos con geometría procedural (siluetas reconocibles, ventanas por textura), 4 hitos por facción. Falta detalle de cerca (balcones, vigas, carteles, banderines) |
| 4 Gráficos | **Parcial**: PBR básico, sombras, niebla, hora del día, ventanas emisivas. Faltan: normal/roughness maps, postproceso (AO, bloom), clima, LOD |
| 5 Jugador | **Parcial**: 1ª persona con gravedad, salto, sprint, colisión con edificios (índice espacial), límite de pendiente, daño por caída calculado. Faltan agacharse, escaleras, salud/HUD |
| 6–9 Vehículos, combate, mechs, destrucción | **No iniciado** (el modelo de mundo ya expone `structure`, `tactical`, `destructionState`) |
| 10 Optimización | **No iniciado**: edificios fusionados por chunk de 200 m, sin streaming ni LOD |
| 11 Persistencia | **No iniciado** |
| 12 Integración | Pendiente |

## No implementado todavía en el generador
Túneles, autopistas elevadas, calles peatonales exclusivas de mechs (solo `mechPassable` por ancho), vegetación, decoración, `Rapier`, tests de jugador/vehículos/combate/guardado.

## Modelo de mundo (`generateWorld(seed, faction)`)
`terrain`, `districts`, `landmarks`, `roads` (grafo: nodos/aristas con `width`, `type`, `bridge`, `mechPassable`, `vehiclePassable`), `buildings[]` (id estable, arquetipo, posición, rotación, dimensiones, `structure`, `tactical`, `destructionState`, `foundation`), `navigation`, `spawns`.

## Pulido (vegetación y ambiente)
- Props deterministas (`src/props.js`): árboles por tipo (conífera, frondoso, cerezo, sauce, ciprés), farolas con cabezal emisivo y estandartes de facción.
- Fachadas de cristal (muros cortina), LOD1 por chunk (distancia), cúpula de cielo con gradiente y halo solar, líneas centrales en calzadas.
- Pendiente: tests específicos de props, LOD de árboles, colisión con árboles/farolas.

## Texturas y créditos
Albedo, normales y rugosidad reales (512 px) de [Poly Haven](https://polyhaven.com), licencia **CC0**: asphalt_02, concrete_wall_008, brick_wall_02, roof_tiles_14, grass_path_2, rock_boulder_cracked, concrete_pavement (ver `src/tex/CREDITS.md`). Se aplican con un shader triplanar en espacio mundo (normal mapping whiteout, rugosidad, ruptura de repetición, charcos).

## Postproceso y ambiente
- Calidad `medium`: bloom (ventanas, farolas, sol). `high`: bloom + SSAO. `low`: sin postproceso.
- Ventanas con marco, parteluces y cristal reflectante (rugosidad/metal por mapa + reflejo del cielo vía PMREM).
- Kurita y Liao: charcos con reflejos de neón falsos (emisivo procedural) en calles mojadas al atardecer y de noche.
- Pendiente: reflejos de neón reales (planar/SSR), LOD de texturas, texturas de cristal/metal y vegetación fotográficas.

## Mundo (pulido 4)
- Árboles con copas orgánicas (lóbulos desplazados, degradado, variación por instancia), coníferas por pisos.
- Coches aparcados (instanciados, pintura metálica reflectante) junto a los bordillos de calles locales.
- Azoteas con unidades de aire, depósitos y antenas; tejados oscurecidos para legibilidad desde el aire.
- Exposición por hora del día.

## Pulido 5 (carreteras y vegetación)
- Calzadas y aceras se pintan en el shader del terreno a partir de la máscara de carreteras (unión limpia en intersecciones, texturas reales de asfalto/acera, charcos). La malla de carreteras solo se usa para puentes y marcas viales.
- Cerezos con copa de tarjetas de pétalos (alpha), ramas y alfombra de pétalos; arces, coníferas y demás especies con copas de tarjetas; mezcla de especies por facción.
- Farolas separadas de los árboles (distancia mínima) y orientadas hacia la calzada.
- Neón en charcos desactivado (se veía como confeti); pendiente hacerlo bien con reflejos reales.

## Pulido 6
- Torres rediseñadas (podio, fuste con retranqueos, pilares, remate con antena) y ventanas alineadas a plantas (se acabó el moiré).
- Puertas en todos los edificios (acceso grande con marquesina en torres/edificios grandes), orientadas a la calle.
- Pasos de cebra en bocacalles y bordillos con volumen.

## Pulido 7 (aceras)
- La calzada y la acera se renderizan con un campo de distancia con signo (`src/roadSdf.js`) interpolado en el shader: bordes rectos y suaves, uniones redondeadas, línea de cuneta. Los bordillos 3D se colocan sobre el contorno exacto de la calzada.

## Pulido 8 (puentes y torres)
- Puentes rectos (las cadenas de tramos de puente se funden en un único tramo), con tablero con grosor, pretiles de color de facción, postes, asfalto y pilares.
- Ventanas de torres en teselas 4×4 con encendido pseudoaleatorio (adiós rayas diagonales).

## Pulido 9 (edificios altos)
- `tower()` con tres variantes (losa con bandas y aletas, escalonada art déco, torres gemelas con pasarela), coronación y aguja.
- Vidrio más claro y reflectante (textura con degradado azul, roughness .14, metalness .7) para que las fachadas se lean de día.

## Pulido 10 (cruces y fachadas)
- Semáforos instanciados en los cruces (brazo sobre la calzada, luces roja/ámbar/verde), colocados sin consumir el rng del resto de props.
- Edificios medios de apartamentos: zócalo oscuro, toldos de color en planta baja y balcones con barandilla cada dos plantas.

## Pulido 11 (alineado, vallas y trafico)
- Farolas, arboles y coches usan el mismo campo de distancia (SDF) que pinta las aceras, asi que quedan en el borde real; el SDF se calcula una vez y se comparte (`graph._sdf`).
- Setos (Steiner/Davion/Marik) y muretes (Kurita/Liao) frente a casas bajas, con hueco para la puerta.
- 180 coches en movimiento por calles anchas (carril derecho segun sentido, vuelven al inicio al llegar al final; no esquivan cruces ni semaforos).

## Pulido 12 (peatones)
- 260 peatones (cuerpo con piernas, torso, brazos y cabeza; colores variados) caminando por las aceras con balanceo; evitan los extremos de las calles para no cruzar por la calzada de los cruces. No esquivan obstaculos ni respetan semaforos.
- Setos y muretes con textura detallada (cesped / roca) en lugar de color plano.

## Pulido 13 (semaforos con fases)
- Cada cruce con semaforos tiene un ciclo de 22 s por eje (verde 9 s, ambar 2 s, rojo 11 s) desfasado por nodo; las luces se actualizan cada 0,5 s.
- Los coches frenan y se detienen antes del cruce con rojo o ambar en su eje y arrancan en verde (en una simulacion de 60 s, 48 de 180 estaban parados). No giran en los cruces ni se esquivan entre si; los peatones ignoran los semaforos.

## Pulido 14 (noche, garajes, pendientes)
- Ventanas: textura de 8x8 ventanas con encendido aleatorio por planta y ventana (hash), colores calidos/frios, brillos variables y cortinas; cada caja de edificio desplaza el patron al azar, asi que no hay diagonales ni repeticion visible. El vidrio usa el mismo criterio.
- Coches en movimiento: de noche llevan faros, luces traseras, haz aditivo sobre el asfalto y 4 focos reales que siguen a los coches mas cercanos a la camara.
- Puertas de garaje (persiana, marco, cartel P y luz) donde una calle de <=12 m entra o sale de un edificio (calculado recortando el eje de la calle con la huella del edificio).
- Bordillos inclinados siguiendo la pendiente de la calle; las aceras son ahora una malla elevada 0,15 m (marching squares sobre el SDF) a la altura del bordillo, con bisel hacia el cesped. Farolas, arboles de acera, semaforos y peatones se elevan a ese nivel.
- Coches (aparcados y en movimiento) se orientan segun la pendiente longitudinal y transversal del terreno.
- Corregido el sentido de las caras de los tejados a dos aguas (causaba rayas en los tejados claros).

## Pulido 15 (pagodas, banderas, farolas, trafico)
- Pagodas rehechas: plataforma de piedra con escalinata, columnas lacadas, paneles de celosia con marco dorado, ménsulas bajo los aleros, doble alero con remates dorados en las esquinas, cumbrera y remate escalonado. Las partes de baja resolucion (LOD1) incluyen ahora cuerpos y tejados de todos los pisos (antes solo el primero).
- Banderas: tela con tejido (mapa + bump), emblema propio de cada faccion (dragon, sol, estrella...; inspirados, no oficiales), borde y cola en V, con ondulacion en la malla; cuelgan de un soporte lateral.
- Farolas redisenadas (base, poste ahusado, brazo escalonado, luminaria) y, de noche, piscina de luz en el suelo (mas intensa en el centro, se desvanece hacia fuera), cono tenue y 6 focos reales para las farolas mas cercanas.
- Trafico: los coches pasan de una calle a la siguiente en los nodos (sin saltos ni reaparicion), mantienen distancia con el coche de delante (incluida la calle siguiente), no entran a una calle ocupada, suavizan carril y giro. En una simulacion de 150 s no hubo ningun salto >2 m y ~43 de 2,4 M comprobaciones de pares quedaron a <3,3 m (cruces).

## Pulido 16 (logotipos reales)
- Las banderas usan los logotipos de cada casa aportados por el usuario (`src/tex/logo_<faccion>.webp`, 256 px, reducidos de los House-*.webp originales) en lugar de emblemas dibujados. Se cargan con `logoUrl()` en `materials.js` y se pintan sobre la tela al terminar de cargar la imagen.
- Nota de licencia: los logotipos son material de fans/BattleTech aportado por el usuario; no se distribuyen como recurso CC0.

## Pulido 17 — puertas, plazas y tráfico
- Puertas realistas: embocadura con pilastras y dintel, hoja de madera con paneles, aluminio+vidrio o metal (texturas procedurales `wood`/`metal`), tiradores, escalones, luz; entradas grandes con marquesina y doble puerta de vidrio.
- Plaza cívica con adoquinado, fuente de dos niveles con agua, bancos, parterres y farolas; jardín con estanque, caminos, parterres floridos y bancos; monumento (obelisco / estatua / arco) sobre plinto escalonado.
- Árboles de Marik/Liao más consistentes; nuevo `traffic.js` (rutas, aparcamiento, giros, peatones en cebras).

## Pulido 18 — puertas a nivel de calle y tráfico sin U-turns
- Cada edificio muestrea el terreno frente a su puerta: si queda por encima del suelo se añade escalera (peldaños de ~18 cm, rellano y barandillas laterales); si el terreno queda por encima del umbral (puerta enterrada), la puerta pasa a la fachada lateral con menor desnivel.
- Tráfico: red de coches podada (sin callejones sin salida, mayor componente conexa; fallback si la red queda demasiado pequeña); en un callejón sin salida los coches frenan hasta parar antes de dar la vuelta, ya no giran 180° en marcha.

## Pulido 19 — portones industriales
- Hangares, naves, fábricas, fábricas de mechs y complejos industriales llevan portón corredero alto (hasta 13 m en hangares/mechs, 15 m de ancho): hojas metálicas nervadas entreabiertas, marco de hormigón con franjas de peligro, luces, solera de acceso con líneas guía amarillas.

## Pulido 20 — coches realistas, red de tráfico y pisos hundidos
- Modelo de coche nuevo: carrocería extruida con bisel, cabina acristalada, parachoques, parrilla, matrículas, retrovisores, manillas y ruedas con neumático, llanta y paso de rueda.
- Tráfico: calles desde 12 m; giros con radio adaptado a tramos cortos, de modo que Kurita deja de ser una red de callejones.
- Los edificios se asientan al nivel del terreno más alto de su huella (−0,5 m), de modo que ningún piso queda hundido; el lado bajo lleva zócalo y la puerta, escalera.

## Pulido 21 — ventanas con vida
- Reloj nocturno (1 h cada 25 s; atardecer 18:30, noche 21:30, ciclo 18–07 h). Cada ventana tiene su propio horario en el shader (hash por celda de ventana + id de edificio): se enciende entre 17:48 y 21:00, se apaga al irse a dormir entre 22 y 03 h (algunas lechuzas no se apagan), hay luces breves de madrugada (baño/cocina), algunos madrugadores encienden a las 5:30–7:30 y ciertas ventanas parpadean en azul como una tele.

## Pulido 22 — torii detallado y sin puertas de garaje
- Los monumentos abiertos (torii, jardín, plaza, monumento, puerta china) ya no generan puertas de garaje donde la calle los atraviesa: los coches pasan libremente por debajo.
- Torii nuevo: pilares cónicos con zócalo de piedra y base negra, nuki con cuñas (kusabi), placa dorada central, kasagi/shimaki con extremos alzados, cuerda ritual con papeles shide y un par de linternas de piedra (tōrō).

## Pulido 23 — escaleras, monumentos, naves, semáforos de peatones y puentes
- Escaleras de acceso más compactas (huella 30 cm, contrahuella ≤ 20 cm si el desnivel > 1 m) y la puerta se mueve a la fachada con menor desnivel para no invadir la calle.
- Monumentos: obelisco con placas y remate dorado, estatua con figura, capa, espada y laurel, arco con columnas y friso.
- Fábricas y naves: paredes lisas con zócalo y nervios, ventanas solo en la fila superior; portones proporcionados.
- Parpadeo de ventanas: el id de edificio se redondea en el shader (la interpolación del varying causaba ruido por píxel).
- Semáforos de peatones (rojo / verde / verde intermitente) sincronizados con la fase de los coches.
- Puentes que no cruzan agua de orilla a orilla se eliminan (o pasan a calle normal si son el único acceso).

## Pulido 24 — plataforma de dropships, vallas continuas y casas alineadas
- Nuevo hito `landing_pad` en todas las facciones (zona militar): losa de hormigón con juntas, dos plataformas de aterrizaje con anillo amarillo, "H", balizas azules/ámbar, torre de control con cabina acristalada, radar, mástiles de comunicaciones con balizas rojas, depósitos de combustible y farolas perimetrales.
- Las casas de una misma fila comparten retranqueo (fachadas perfectamente alineadas). Las vallas del frente se prolongan hasta la mitad del hueco con la vecina (se unen) y se añaden vallas laterales que cierran cada parcela.

## Pulido 25 — sombras y nubes
- Sombras: al cambiar de calidad ahora se libera el mapa de sombras (antes quedaba el de 2048 con matrices de 4096, de ahí las sombras raras en "alta"); la cámara de sombras se ajusta al texel en el espacio de la luz (sin parpadeo al moverse) y los bias se adaptan por calidad.
- Nubes: 64 planos instanciados a 380–540 m con textura procedural de ruido, que se desplazan con el viento, tintadas según la hora; proyectan sombra real (depth material con alphaTest) sobre el terreno.

## Pulido 26 — siheyuan (casa con patio) chino
- `cn_courtyard` rehecho: muro perimetral con puerta orientada a la calle (pilares rojos, tejado de puerta), sala norte con veranda, columnas rojas y celosías, dos alas laterales que miran al patio, tejas grises uniformes con cumbrera y plataforma de piedra.
- Patio zen: grava rastrillada, rocas, pino bonsái, estanque, linterna de piedra y pasaderas.

## Pulido 27 — caminos, patios y GitHub Pages
- Caminos de losas de piedra desde cada puerta hasta la acera (`pathMesh`).
- `cn_courtyard` con 3 estilos de patio: zen rastrillado, jardín, tatami con bonsáis.
- Nuevo material `floor` (suelos planos sin oscurecer) para plazas, jardines, monumentos, landing pad y patios.
- `cn_gate`: sin puerta; tiras de papel y farolillos colgando del travesaño.
- Pages: la entrada de desarrollo pasa a `dev.html`; `npm run build` genera `index.html` autocontenido (el que sirve Pages).

## Pulido 28 — giros en U, paredes de madera, espaciopuerto
- Callejones sin salida: el coche hace un giro de tres puntos (adelante, marcha atrás, adelante) con modelo de bicicleta, sin cambio brusco de rumbo.
- `cn_courtyard`: paredes y muro perimetral de listones de madera (nuevo material `plank`, UV en metros).
- Espaciopuerto: radio 130 (pistas de ~65 m para dropships), valla perimetral con puerta y garita, zona "dura" sin carreteras (el A* la evita y se recortan tramos dentro) y acceso hasta la puerta.

## Pulido 29 — calles regulares y perfiles de calle (`src/roads.js`)
- **Trazado**: fuera del distrito `historical` las calles son rectas sobre una rejilla maestra de la ciudad (un solo ángulo y módulo `U`; cada distrito usa múltiplos de `U`, así las calles coinciden en los límites). Las arterias son rutas de pocos tramos rectos/diagonales (0/45/90° respecto a la rejilla) con esquinas redondeadas suaves; si cuestan mucho más que el A* se usa el A* simplificado. Patrones: `plaza` gira algunos distritos 45°; `radial` añade anillos poligonales; `axial` ensancha el eje central; `contour` orienta la rejilla según la pendiente del núcleo. El casco antiguo mantiene un trazado orgánico (líneas ondulantes, estrechas, tipo `pedestrian`).
- **Perfiles por arista** (`world.roads.edges[i]`, calculados por `streetProfile(type, width, oneway)`, exportado de `roads.js`):
  - `lanes`: carriles totales (1, 2, 4 o 6). `1` solo en sentido único (y peatonal); `2` calles normales/colectoras; `4`/`6` avenidas (`main` ≥14 m / ≥20 m, industrial ≥17/≥23 m, militar ≥26 m = 6; puentes ≥14 m = 4).
  - `oneway`: `0` doble sentido, `1` sentido de `a`→`b`, `-1` de `b`→`a`. Solo en residenciales de 9–10,5 m; alternan de sentido calle a calle y siempre hay colectoras de doble sentido cada 4 calles (la red de coches es fuertemente conexa respetando sentidos, ~99 % de nodos). Puentes y peatonales: `0`.
  - `parking` (bool) y `parkingSides` (0/1/2): `true` si hay aparcamiento. Doble sentido de 11–14 m (residencial ancha y colectoras `main` de 12–13,5 m): 2 lados. Sentido único de 9–10,5 m: 1 lado (11+ m: 2 lados). Avenidas (≥14 m), industriales, militares y puentes: nunca.
- **Anchos** (`ROAD_W`): `main` pasa a 16–24 m (arterias/avenidas); colectoras `main` locales 12–13,5 m (2 carriles + aparcamiento) o 14–18 m (avenidas comerciales); residencial ancha 11–13 m, sentido único 9–10,5 m, tranquila 6,5–8,5 m; `access` 9–13 m. Los tipos (`pedestrian`, `residential`, `main`, `industrial`, `military`, `bridge`) no cambian.
- **Conectividad**: tras generar, los cabos sueltos se prolongan hasta la calle más cercana (o a un vértice próximo, si el terreno lo permite), se funden aristas <12,5 m, se podan espolones <45 m y se parten los cruces sin nodo. Las aristas de coche (no `pedestrian`/`military`, longitud >12 m, ancho ≥6) forman prácticamente una sola componente **contando puentes** (97–100 %); sin puentes el río puede partir la ciudad en dos orillas (varias semillas ~50–60 %), por eso el tráfico debería incluir las aristas `bridge`.
## Pulido 32 — vallas de madera y acceso al espaciopuerto
- Vallas: las casas de madera (`jp_house` y cualquier archetype `cn_*` de baja altura con parcela) generan vallas con `wood: true` en `props.js`; el resto sigue siendo piedra/seto. En `viewer.js` las `wood` se fusionan en una sola malla con el material `plank` (tablero de listones verticales con UV en metros, ~20 cm por tablón), postes cada ~2,4 m, travesaño superior y larguero bajo, en marrones. Los huecos de puerta y el cierre lateral no cambian (misma geometría de segmentos).
- Espaciopuerto: nuevo `src/padAccess.js` (`computePadAccess(world)`, se llama desde `world.js` tras generar props, sin tocar `roads.js`). Dijkstra en rejilla de 5 m desde la puerta (+z local del `landing_pad`) hasta la calzada más cercana (`roadSdf`), evitando edificios, agua, pendientes, otros hitos y el propio recinto; suavizado Chaikin. El resultado queda en `world.padAccess = [{ pts, width, gate, buildingId }]` y `viewer.padAccessMesh` lo dibuja como cinta plana de hormigón con bordes y líneas amarillas (polygonOffset sobre el terreno).
## Pulido 31 — flores y plantas realistas
- Nuevo `src/flowers.js` (planificación + render) y `src/flowerTex.js` (atlas procedural de pétalos/hojas, sin recursos de terceros). `viewer.js` solo crea la capa (`FlowerLayer`) en `load()` y la actualiza en `frame()`; `?flores=0` en la URL la desactiva para comparar.
- Planificación determinista (`generateFlowers(world)`, sin Three; flujo propio `faccion:flowers:1`): parterres en parques con borde irregular por ruido, manchas de color por ruido (no aleatorio uniforme), tres alturas (borde bajo, centro alto), pradera de margaritas silvestres, iris/lirios en orillas, helechos y musgo al pie de árboles (kurita/liao). Mezcla por facción: davion/steiner/marik tulipanes, rosas, lavanda, amapolas, hortensias; kurita/liao azaleas, cosmos, lirios, iris, hortensias.
- Hito `garden`: 4 parterres sobre los bancales, lavanda y margaritas flanqueando los ejes, anillo de iris/lirios en la fuente, bordes de hortensias y rosales. Patios `cn_courtyard`: estilo jardín (parterres, lavanda, anillo de iris en el estanque); estilo zen (musgo, helechos, bambú, arces pequeños, cerezo en flor, nunca flores vistosas ni sobre la grava rastrillada/pasaderas/piedras); tatami sin plantas. El estilo se obtiene replicando el stream `geo` de la semilla (`courtyardStyle`), y un test lo contrasta con la geometría real de `buildParts`.
- 15 especies, cada una con geometría cercana y lejana: tallos curvados, hojas, cabezuelas/pétalos en tarjetas con textura de pétalos con degradado y nervios, 4 variantes de color por especie, `alphaTest` + alpha-to-coverage, doble cara con normales infladas hacia arriba (sombreado coherente).
- Render: una `InstancedMesh` cercana y otra lejana por especie (máx. 2 llamadas por especie), material y atlas compartidos, balanceo por viento en el vertex shader (ráfaga global + aleteo, dirección del viento corregida por la rotación de cada instancia) y encogido por distancia. Los arbustos y árboles proyectan sombra (depth material con alphaTest); todo recibe sombra.
- Rendimiento: radios cercano/lejano 16/46 (low), 26/72 (medium), 38/105 (high); densidad por rango fijo 42/75/100 % y presupuesto de triángulos (low 45k+35k, medium 120k+80k, high 240k+170k). Reconstrucción de instancias solo al moverse >3 m o cambiar de calidad. En aérea no hay instancias visibles (0 llamadas extra). Peor caso medido en Node (cámara sobre zonas densas, seed 11): ~100–130k triángulos en medium.
- Tests: `tests/flowers.test.js` (determinismo, fuera de calzada/edificios, sin flores en zen, estilo de patio, presupuesto de geometría).
## Pulido 33 — distrito comercial: tiendas, centros comerciales, compradores y luz
- Nuevos arquetipos `shopping_mall` (2–3 plantas, fachada de cristal, atrio con bovedilla, marquesina de entrada, cartel/logotipo luminoso, tótems publicitarios, aparcamiento de superficie con plazas, coches y farolas) y `shop_row` (hilera de 3–7 tiendas de 1–2 plantas con escaparates, puertas dobles, carteles de colores con motivos geométricos, toldos a rayas, rótulos de bandera y neones). Geometría en `src/mallGeo.js` (parte sólida con la API `A.*`; escaparates/carteles como primitivas emisivas). Pesos añadidos a la mezcla `commercial` de las 5 facciones.
- `src/commercialLights.js`: farolas extra en calles comerciales (`lamp` con `commercial:true`, cada 11 m, se suman a `world.props`, así reutilizan el sistema de farolas y de focos reales existente, que sigue limitado a los 6 más cercanos; aquí solo se refuerzan), material emisivo de escaparates/carteles ligado a `tod.win`, parpadeo de neones, guirnaldas con bombillas y banderines entre farolas enfrentadas, halos aditivos (Points) y charcos de luz en acera/calzada. Sin PointLights nuevas.
- `src/shoppers.js`: simulación propia de 120–200 compradores (grupos solos/parejas/familias), por aceras comerciales, con zonas de cruce y `sigPhase` como `stepPeds` (cruzan solo con rojo para los coches), giro de esquina por la acera, entran y salen de tiendas/malls (desaparecen en la puerta, pausa dentro), bolsas de colores tras comprar y algunos con carrito. Dibujo instanciado (cuerpo con ropa/piel/pelo por instancia y balanceo de piernas/brazos en shader, bolsas, carritos): 3 llamadas de dibujo. Determinista por semilla.
- Enganches mínimos: `buildingGeo.js` (2 `case`), `buildings.js` (FOOT), `factions.js` (pesos), `world.js` (farolas extra), `viewer.js` (imports, creación en `propMeshes` y `update` en `frame`).
- Tests: `tests/commercial.test.js` (diseño determinista, farolas fuera de edificios, compradores: cantidad, determinismo, aceras, cruces solo con rojo, entradas/salidas).
## Pulido 30 — río opcional y zona agrícola
- **Río opcional** (`terrain.js`): `riverPresent(seed, faccion, modo)`. Modo `auto` (por defecto): ~50 % de las semillas llevan río, decidido con un hash determinista de semilla+facción (no consume números del generador, así que el resto del terreno no cambia). Selector «Río: Auto / Sí / No» en el panel (`config.river = 'auto' | 'si' | 'no'`). Sin río no hay tramos de puente salvo los de lagos, canales o mar que ya existían; `terrain.hasRiver` y `world.stats.river` informan del resultado.
- **Distritos `agricultural`** (`districts.js`): tras asignar tipos, los 2–4 distritos `residential_low` más lejanos y llanos (mín. 300 m del núcleo; segunda pasada más permisiva en facciones montañosas) pasan a `agricultural`. No tienen calles locales ni parcelas urbanas (`buildings.js` los salta como `park`), pero las arterias siguen conectándolos con la ciudad.
- **`src/farmland.js`** (módulo puro, tras distritos, calles y edificios): raster de aptitud a 8 m (llano, seco, fuera del casco urbano, ≥ 6 m de calzada y acera, lejos de edificios y hitos, +30 m de margen en la zona dura del espaciopuerto) y transformada de distancia a la calzada. Coloca granjas (patio 56×48 m orientado hacia la calle más próxima, con camino de tierra recto hasta ella), corrales con ganado, campos rectangulares orientados y cercados. Los campos con pendiente se aplanan en bancales (`flatRect`) y los patios se nivelan. Resultado en `world.farmland` (`farms, fields, pens, enclosures, buildings, animals, bales, tractors, troughs, trees, paths`); la vegetación urbana genérica que cae en campos, patios o caminos se filtra después (sin alterar el generador de props). Cultivos por facción (liao/kurita: arrozal; marik: viñedo y olivar; davion/steiner: trigo, maíz, pasto y heno), con un cultivo dominante por granja.
- **`src/farmlandMesh.js`** (render): suelos con textura procedural por cultivo (surcos alineados con la geometría), surcos 3D (cintas trapezoidales que siguen el terreno), cercados de madera/alambre con puerta (o motas de tierra en el arrozal), granjas con casa, granero, silos, establo, gallinero, cobertizo y molino de viento con aspas animadas (`mk` de `buildingGeo.js`), y `InstancedMesh` para vacas, ovejas, cerdos, gallinas, frutales, árboles de sombra, pacas y tractores. Geometría fusionada por chunk de 250 m; los surcos/cercados se ocultan a más de ~650 m y los instanciados a más de 900 m de cualquier granja (LOD simple en `farm.update`). Una veintena de llamadas de dibujo extra como máximo.
- Los edificios de granja tienen colisión para el jugador (se añaden al índice de `viewer.index`) y la misma estructura de datos que `world.buildings`, pero viven en `world.farmland.buildings` para no alterar el resto de sistemas.
- Tests nuevos (`tests/farmland.test.js`): río determinista/auto/sí/no sin puentes, y que campos y edificios agrícolas no pisen calzada, agua, edificios urbanos ni espaciopuerto ni se solapen entre sí.

## Pulido 30 — tráfico: puentes y perfiles de calle (`src/traffic.js`)
- **Puentes**: las aristas `bridge` entran en la red de coches (extremos como nodos normales; sin semáforos ni aparcamiento ni giros de 3 puntos en ellos). La mayor componente de la red de coches pasa de 52–60 % a 96–100 % en las semillas partidas por el río. Los coches exponen `yd` (y absoluta suavizada) y `sy` (pendiente) mientras están en la cubierta (`null` en suelo); `viewer.carBasis(..., yd, sy)` los usa en lugar del terreno.
- **Sentidos únicos**: la red se reduce a la mayor componente *fuertemente* conexa dirigida; A*, aparición, destino y vagar respetan `edge.oneway`.
- **Carriles**: en calles con 2+ carriles por sentido cada coche tiene carril (`ln`) con desplazamiento lateral propio; los seguidores sólo miran su carril y adelantan cambiando al contiguo si está libre.
- **Aparcamiento**: sólo si `edge.parking`; lado derecho, o ambos lados en sentido único con `parkingSides` 2; nunca en puentes ni avenidas.

## Pulido 36 — coches variados (`src/carModels.js`)
- Ocho modelos procedurales sin DOM (BufferGeometry fusionada con vertex colors, mismo material que el coche original): turismo sedán, hatchback, SUV con barras de techo, pickup con caja abierta (suelo, paredes, portón, pasos de rueda), deportivo bajo con alerón/splitter/difusor y llantas grandes, monovolumen, furgón de reparto y camión ligero (eje trasero gemelo). Frente +z, centrados en el eje, ruedas apoyadas (-4 cm, como compensa `carBasis`), neumáticos dentro del ancho de la carrocería.
- Largos reales entre 4,1 y 5,1 m (tope de 5,15 m para que quepan en las colas de `traffic.js`, que no se ha tocado). Cada modelo declara `lights` (faros y pilotos) y el viewer los usa para los focos nocturnos, el haz y el foco real, en lugar de los offsets fijos.
- Reparto determinista (`hash32` + `pickCarModel`): sedán 38 %, hatchback 14 %, SUV 19 %, pickup 9 %, deportivo 7 %, monovolumen 7 %, furgón 3,5 %, camión 2,5 %. El tráfico lo asigna en el viewer (`it.model`, `it.ci`, `it.slot`) a partir del índice y del color base; los aparcados, por posición. Una `InstancedMesh` por modelo (máx. 8 + las de focos).
- Paleta de 14 colores (8 base + metalizados y colores de flota/taxi); los furgones y camiones usan colores de flota. La escala de los aparcados se acota para no superar ~5,2 m.
- Tests: `tests/carModels.test.js` (caja, triángulos, simetría, ruedas, faros, pesos y paleta).
## Pulido 34 — integración de las siete ramas (arreglos transversales)
Al fusionar las ramas, 6 tests fallaban aunque cada rama pasaba aislada. Causas y arreglos:
- **`padAccess.js`**: el Dijkstra usaba `Float32Array` para las distancias; el redondeo hacía que `nd < dist[v]` fuese cierto una y otra vez, las entradas duplicadas del montón se multiplicaban de forma exponencial y `generateWorld` podía colgarse minutos (p. ej. steiner semilla 11 con río «sí») o terminar sin camino (0 accesos en kurita 11). Ahora usa `Float64Array`. Además, si con márgenes normales no hay paso (anillo de hangares + nuevo trazado de calles), repite con márgenes reducidos (edificios 1,2 m en vez de 5, pendiente 0,6, zonas ×0,85) y el acceso evita también campos, patios y corrales (`world.farmland.occupied`).
- **Centros comerciales** (`buildings.js`): el nuevo `roads.js` deja manzanas comerciales más pequeñas que el `shopping_mall` de 60–92 m, así que davion/steiner se quedaban sin ninguno. Antes de las parcelas corrientes, cada distrito comercial reserva el mejor solar (el más cercano a su centro) para un `shopping_mall`, probando tamaños 100 %, 85 %, 72 % y 60 % del modelo. Los distritos `commercial` siguen recibiendo además `shop_row` por pesos.
- **Compradores** (`shoppers.js`): (1) tope duro de 200 personas (los grupos de 4 lo rebasaban: 201–203); (2) con calles comerciales de 12–23 m ningún grupo podía cruzar nunca (cruzar `w+3` m a 1,4 m/s con margen 2,5 s no cabe en los 11 s de rojo), de modo que en marik no había ni un cruce. El cruce es ahora a paso ligero (2,1 m/s, margen 1,5 s) y solo se intenta si cabe en el rojo; hay cruces en las 5 facciones.
- **Flores** (`flowers.js`): `Planter.reject` descarta flores sobre calzada (el hito `garden` de liao lo atraviesa una calle) y sobre campos/patios/corrales.
- **Granjas** (`farmland.js`): la aptitud de un rectángulo se comprueba también con muestras finas de `sdf`/`roadMask` (un patio rozaba la acera en marik 12). `world.js` filtra además las farolas comerciales sobre campos.
- **Vallas y coches** (`props.js`): los coches aparcados que tocan un tramo de valla se retiran (la valla manda).
- Verificación (arnés Node, 5 facciones × semillas 11 y 12 × río auto/no/sí = 30 mundos): sin excepciones ni NaN; `generateWorld` ≈ 0,7–3,4 s por mundo; ninguna granja/campo/corral/camino sobre calzada, edificio, agua, espaciopuerto o acceso; ninguna flor sobre calzada o campo; ningún coche aparcado bajo una valla; `padAccess` no cruza edificios ni agua; 200 compradores en todas las facciones.
## Pulido 35 — tiendas en todos los lados con calle y calles enteras de tiendas
- **`b.frontSides`** (`src/buildings.js`, `frontSidesPass`): lados de la huella que dan a calle, en el marco local del edificio y con la numeración de `b.door.side`: `0 = +z` (frente), `1 = +x`, `2 = -z` (trasera), `3 = -x`. Un lado cuenta si el SDF de calzada (`roadSdf`) a 0,6 m del centro del lado es < 12 m, el lado no está tapado por otra huella (punto a 1,6 m dentro de otra parcela) y, alejándose 8 m, la calle se acerca (o ya está a < 6 m). El frente (0) siempre cuenta si hay `frontEdge`. Fuera del distrito comercial solo se guarda el frente y el lado con calle más cercano (contiene triángulos). Convención y helper `shopSidesOf(b)` en `src/frontSides.js`; sin dato (hitos) solo el lado 0, como antes.
- **Geometría** (`buildingGeo.js`, `mallGeo.js`): `shopfront` dibuja los locales en todos los lados de `shopSidesOf` girando la fachada con `rotateY(lado·π/2)`; no repite tipo de tienda en lados contiguos, y las esquinas llevan una tienda mayor (mismo local en ambos lados, pilar y cartel a 45°); el hueco de la puerta principal se mantiene en su lado. Los lados secundarios usan una versión ligera (toldo de 2 tiras, sin expositores) y ninguna pieza se marca `l1`, así que el LOD lejano no cambia. `shop_row` (`shopRowLayout(b, lado)`, tiendas de esquina un 30 % más anchas) y `shopping_mall` (`mallSideLayout`, entrada con marquesina y locales en trasera/laterales) también dibujan sus escaparates, carteles y neones emisivos por lado (`rotP`/`rotOut`; el `disc` de `commercialLights.js` admite `ry`). `arcade_row` y `neoclassical` llevan tiendas bajo el soportal solo en distrito comercial. Los compradores siguen usando las puertas del frente.
- **Calles enteras de tiendas** (`generateBuildings`): en `commercial` el retranqueo es constante (1,8 m), la separación entre parcelas 0,1–2,6 m (45 % de medianeras casi pegadas) y, si una parcela no cabe, se prueba más estrecha/menos profunda (rellena huecos y esquinas; paso 1,5 m). Huellas comerciales adaptadas a manzanas de ~40 m: `shop_row` 14–27 × 16–22 m y centros comerciales compactos 34–46 × 26–32 m (con las medidas anteriores nunca cabían sin pisar calzada). Las huellas se comprueban con muestreo denso (cada ~3 m) contra calzada+acera, cota baja, zonas de hitos y distritos agrícolas (también las del anillo del espaciopuerto).
- **Métricas** (5 facciones × semillas 11 y 12): 100 % de los comerciales con ≥ 2 lados con calle llevan tiendas en ≥ 2 lados; entre 3 y 15 conjuntos de ≥ 4 edificios a ≤ 3 m por mundo; cero solapes de huellas ni con calzada. Triángulos de edificios del mundo (marik 12): ~260k → ~340k (el aumento está casi todo en el distrito comercial), sin cambio en el LOD lejano.
- Tests: `tests/shops.test.js` (frontSides válido, ≥ 80 % con tiendas en ≥ 2 lados, geometría real por lado, frentes continuos ≥ 4, sin solapes ni con calzada/acera/espaciopuerto/zona agrícola, determinismo).
## Pulido 37 — rotondas en los cruces de varias calles (`src/roundabout.js`, `src/roundaboutMesh.js`)
- **Criterio** (`detectRoundabouts`): un nodo es rotonda si confluyen **>= 3 calles** (una "calle" = par de tramos casi colineales, <= 30° de 180°, o un tramo suelto): grado >= 5 con >= 3 calles (p. ej. horizontal + vertical + diagonal), o grado 4 con 3 calles y >= 3 de ellas de >= 12 m. Un cruce normal de dos calles o una T no lo son. Se descartan puentes, casco antiguo (`historical`), distrito `spaceport`, zonas de hitos (las `hard` con +40 m), terreno con pendiente/agua bajo el anillo, tramos demasiado cortos (`R + 12 m + mitad del cruce vecino`) y rotondas a < `R1+R2+18` m entre sí. Radio exterior R = el menor de 9–16 m que separa las bocas adyacentes (se tolera cierto solape de asfalto entre bocas anchas, factor 0,4, pero los carriles de entrada/salida contiguos deben quedar separados); anillo 5,4–7,4 m; isla = R − anillo. Con el criterio estricto (bocas sin solape) salían 0 rotondas porque casi todos los cruces de 5–6 tramos son arterias de 16–24 m con gaps de 40–50°; por eso el factor 0,4.
- **Datos**: `world.roundabouts = [{node, x, z, y, radius, islandRadius, ringWidth, laneRadius, streets, degree, arms[], variety}]` (también `world.roads.roundabouts` y `node.rb`). `variety` determinista: `tree | fountain | monument | garden` (islas pequeñas solo árbol/jardín).
- **SDF y máscara** (`roadSdf.js`): el anillo es un disco (SDF = r − R); la isla cuenta como calzada, así que aceras, bordillos de calle, árboles, farolas, flores, parcelas y edificios no pueden quedar sobre isla ni anillo. `props.js`: sin semáforos en el nodo y sin coches aparcados a < R+12 m. `world.js`: farolas alrededor del anillo (`roundaboutLamps`, reutilizan la iluminación nocturna), árboles de la isla (`roundaboutTrees`), y el spawn del jugador/mechs/VTOL nunca cae en un nodo-rotonda.
- **Dibujo** (`roundaboutMesh.js`, un único enganche en `viewer.load`): isla con cúpula de césped y bordillo, decoración procedural, bordillo exterior del anillo (omitido en las bocas con la misma regla que `curbMesh`), isletas separadoras triangulares con bordillo, señal de ceda el paso (en la isleta o en la acera derecha), dientes de tiburón, flecha de entrada y discontinua del borde del anillo. Pasos de peatones a **R+10 m** del centro (`roadMesh`); las rayas centrales de las calles empiezan a R+11.
- **Tráfico** (`traffic.js`): `rbAt` (nodo → rotonda). Los nodos-rotonda tienen `deg = 0` (sin semáforo ni cruce de peatones: los peatones y compradores dan la vuelta a R+4 m, no cruzan por el anillo) y `mw = 2R+1`. Estado nuevo `ring`: el coche frena a R+4,4 m, **cede el paso** a quien ya circula (ventana `9 + 2,6·v` m por detrás del punto de entrada), entra con una Bézier a un único carril (radio `laneRadius`), recorre el arco con el ángulo `atan2(z−cz, x−cx)` **creciente** (la isla queda a la izquierda del coche, la misma convención de carril `lat = dir·off` en `(uz,−ux)` que usa todo el simulador), sale por su rama con otra Bézier y vuelve a `drive`. Varios coches a la vez, separación por arco (`lagGap`) y por la capa geométrica `capSpeed`; sin reserva `busy`. Nunca hay `u3` dentro: si el único destino es volver por donde vino, rodea el anillo.
- **Nota de convención**: en coordenadas three.js (x derecha, z hacia abajo en planta, y arriba) `(uz, −ux)` apunta a la IZQUIERDA del rumbo, así que el simulador existente conduce visualmente por la izquierda; la rotonda sigue esa misma convención para no cruzar carriles (visto en planta con x→derecha, z→abajo el anillo gira en sentido horario). Si se corrige la convención global (invertir el signo de `laneLat`/`parkLat`), basta con invertir también `ringTheta`/`makeRingPath` (ver comentario en `traffic.js`).
- **Métricas** (arnés Node, 9000 pasos de 0,1 s = 15 min, 180 coches): davion 12 / kurita 11 / marik 11 / liao 11 / steiner 11 → 6 / 1 / 14 / 6 / 1 rotondas; coches en marcha 61–70 % (≥ 25 %); 0 saltos de rumbo > 0,3 rad/paso; 0 solapes < 2 m dentro de R+14 m de una rotonda (hay 2–20 muestras aisladas lejos de ellas, que ya existían en la base: respawn); 0 `u3` en rotondas; ninguna rotonda sin coches en el anillo.
- Tests: `tests/roundabout.test.js` (≥ 3 facciones con rotondas, radio/criterio, sin solapes con edificios/agua/zonas, SDF, sin props encima, farolas, tráfico con sentido coherente, sin `u3`/saltos/solapes).
## Pulido 38 — edificios antiguos (liao y kurita) con más detalle
- **Inventario** (arquetipos tradicionales de `buildingGeo.js`): Kurita `jp_house` (cabaña/casa), `pagoda`, `temple`, `jp_castle`, `torii`; Capela `cn_courtyard` (siheyuan), `cn_gate`, `cn_pagoda`, `imperial_hall`, `imperial_palace`. No tocados: `garden`, `cn_admin_mega`, `cn_tower_block` (modernos/paisaje) ni las granjas (`farmland.js`, no son de facción).
- **Módulo nuevo `src/antiguosGeo.js`** (solo geometría, API `A`): piezas reutilizables `toro` (linterna de piedra), `shishi` (león/perro guardián), `chiwen` (remate de cumbrera / shachihoko), `eaveTip` (punta de alero levantada), `rod` (varilla entre dos puntos) y una función por arquetipo. Usa su propio stream `'det'` por edificio (el stream `'geo'` no se toca: `flowers.js` replica las elecciones de `cn_courtyard`).
- **jp_house**: cabañas de paja (kayabuki, irimoya con cumbrera de rollo y salida de humo; ~80 % si la huella es pequeña) o casas de teja con cumbrera; zócalo de piedra, franja de shoji con ventanas (se enciende de noche), doble alero, cortina `noren` en la puerta y un extra por semilla (farol de papel, leña, linterna de piedra en casas grandes). Se quita la placa clara del frente (la sustituye la franja shoji).
- **pagoda / cn_pagoda**: balcón con balaustrada por piso, puntas de alero levantadas, campanillas en las esquinas, balaustrada de piedra con pilastras y leones guardianes en la base (toro además en Kurita) y cadenas del chapitel hasta el último tejado.
- **temple / imperial_hall / imperial_palace**: escalones de piedra laterales, puntas de alero, cumbrera con remates chiwen/shachi, linternas de piedra (templo grande) o leones (sala imperial).
- **jp_castle**: zócalo escalonado, karahafu en cada piso, shachihoko, estandartes nobori y remates dorados en las torres.
- **torii**: perros guardianes, barriles de sake, cercado tamagaki y losas de senda.
- **cn_courtyard**: pilares de esquina, base y leones del portal, remates de cumbrera y puntas de alero en salas y alas, ménsulas sobre las columnas, faroles rojos y tinajas. El patio (zen/jardín/tatami) no cambia.
- **cn_gate**: zócalos de piedra, leones, dougong, puntas de alero, remates y umbral; sigue sin puerta y con los papeles colgando.
- **Coste (triángulos min/media/max, 3 tamaños × 16 semillas × 2 puertas; `node scripts/antiguosStats.mjs`)**: jp_house 232/299/384 → 296/375/476 (+25 %), pagoda 3090 → 4186 (+35 %), cn_pagoda 3541 → 4685 (+32 %), temple 506 → 658 (+30 %), imperial_hall 568 → 772 (+36 %), jp_castle 590 → 814 (+38 %), imperial_palace 476 → 608 (+28 %), torii 1156 → 1384 (+20 %), cn_courtyard 2208 → 2744 (+24 %), cn_gate 1140 → 1428 (+25 %). Todos ≤ +40 % también en mínimo y máximo.
- Tests: `tests/antiguos.test.js` (sin NaN, presupuesto ≤ +40 %, envolvente = máx(huella, caja anterior) + tolerancia, determinismo, variedad de jp_house, sin ventanas en caras superiores). Sin capturas: verificado con arnés Node y un rasterizador de software desechable.

## Pulido 35b — arreglo de la fusión wg-fix + wg-shops
- **Causa raíz**: la reserva de centro comercial (de `wg-fix`) seguía usando `FOOT.shopping_mall` (60–92 × 50–62 m, 76×56 típico) y solo comprobaba 9 puntos de la huella; las constantes `COM_FOOT` (34–46 × 26–32) de `wg-shops` se declaraban después y el bucle de filas sí las usaba. Resultado: malls de hasta 76×56 m con margen a calzada de −8 m y alguno dentro de zona agrícola.
- **Arreglo** (`src/buildings.js`): `COM_FOOT/COM_MIN/COM_DMIN` se declaran antes de la reserva y esta usa su tamaño (con mínimos), comprueba con `footOk` (muestreo denso: calzada, agua, hitos, agrícola); `footOk` mira además 1,5 m fuera de la huella para el límite agrícola; el relleno comercial prueba también anchura ×0,4 y avanza 1 m tras un fallo, para mantener los frentes continuos.

## Pulido 39 — identidad urbana por facción (núcleo emblemático)
Objetivo: que cada ciudad se reconozca sin emblemas, reforzando el **urbanismo** además de texturas y tejados. Auditoría con métricas en `IDENTIDAD.md`; arnés Node `scripts/identity-metrics.mjs` (`node scripts/identity-metrics.mjs salida.json 11,12`).
- **Módulos nuevos** (los arquetipos existentes no se tocan; `buildingGeo.js` solo añade un `case` de una línea): `src/identityGeo.js` (15 arquetipos), `src/identityRoads.js` (calles de identidad), `src/identityBuildings.js` (familias por zona/calle, post-pase de elementos emblemáticos y arboleda). Datos en `factions.js` (`identity`, landmarks con `site:'axis'`).
- **Eje urbano** (`landmarks.js`, `chooseAxis`/`axisSite`): cada ciudad elige una dirección desde el núcleo con suelo edificable continuo; los hitos se colocan por `along/across/facing` sobre ese eje. En Liao el eje queda pegado a una línea de la rejilla de calles.
- **Davion**: `norman_castle` (muralla con almenas, 4 torres redondas, puerta con puente levadizo, foso según posición, torre del homenaje) en el núcleo, `civic_plaza` monumental y `gothic_cathedral` (nave, crucero, ábside, torres con chapiteles, rosetón, arbotantes) en el mismo eje; anillos (r 72 y 140 m) y 8 radios alrededor del castillo; el casco histórico se traza con arcos concéntricos + conectores radiales (en vez de callejas aleatorias); `tudor_house` (entramado y planta voladiza) en historical y residencial bajo; neoclásico en gobierno.
- **Kurita**: 2 `shrine_compound` (muro, torii exterior, puerta, patio de grava rastrillada, sala principal, linternas, pinos) en cultural/historical; `terrace_wall` (muro de contención con escalera) junto a calles con desnivel lateral (≤ 36); 9 torii (6 en vías principales + 1 en el acceso de cada recinto/templo/castillo); megaciudad: alrededor del distrito comercial/residencial alto más cercano al núcleo solo torres (`fut_apartment`/`corp_tower`) con altura hasta +30 %, junto a barrios tradicionales de `jp_house`.
- **Steiner**: palacio `baroque_palace` en el núcleo, `baroque_block` (pilastras, risalit con volutas, mansarda, buhardillas) en historical/residencial/cultural, `corp_complex` (podio, alas, atrio de cristal, torre trasera, mástiles) en comercial/gobierno/industrial; ejes industriales de 26–30 m y 6 carriles (`kind:'axis'`) hacia fábricas y complejos, con parcelas industriales a ambos lados, `smokestack` junto a fábricas y `rail_siding` (balasto, traviesas, vagones) junto a los ejes; la cuadrícula se mantiene.
- **Marik**: 8 sub-zonas + núcleo con estilo dominante (renacentista, mediterráneo con `terrace_house`, centroeuropeo, moderno) y transición mezclada a < 45 m de la frontera (`marikStyleAt`); `parliament_hall` (pórtico, cúpula sobre tambor, alas con cúpulas) frente a la plaza cívica y `arcade_row` en anillo alrededor de la plaza mayor (soportales).
- **Liao**: `imperial_palace` sobre el eje, `ceremonial_square` (64×60 m) y dos `cn_admin_mega` simétricos a ambos lados; avenida ceremonial de 28 m (`kind:'avenue'`, 6 carriles) desde la plaza hasta la puerta de la ciudad con 2 `pailou`, `city_gate` de cinco vanos, arboleda de sauces/cipreses cada 7 m y farolas **rojas** cada 21 m (prop `lamp` con `red:true`; `viewer.js` tiñe la cabeza con `setColorAt`); boulevar transversal de 22 m; cuadras cerradas de patios (`cn_courtyard`) a ambos lados.
- Zonas reservadas: `world.js` añade zonas circulares para puerta y pailou antes de colocar edificios, así que el post-pase solo desplaza lo imprescindible. Sin ventanas en techos (se verifica en `tests/identity.test.js`); los arquetipos de infraestructura no llevan puerta de calle (`IDENTITY_NODOOR`).
- Tests: `tests/identity.test.js` (geometría sin NaN y triángulos acotados, hitos/arquetipos por facción en semillas 11 y 12, no pisan agua/calzada/espaciopuerto, determinismo). Aviso: en `main` los 10 casos «sin solapes… calzada» de `tests/shops.test.js` ya fallaban (edificios del anillo de espaciopuerto `padRing`), no es regresión de este pulido.
## Pulido 40 — lado de conducción por facción (derecha / izquierda)
- **Convención**: cada perfil de `src/factions.js` lleva `drive: 'right' | 'left'`. Kurita (Japón) y Davion (Reino Unido) conducen por la **izquierda**; Steiner, Marik y Liao por la **derecha**. `generateWorld` expone `world.drive` (`'right'|'left'`) y `world.driveSide` (**+1 derecha, −1 izquierda**; helper `driveSideOf(F)` en `factions.js`).
- **Signo interno** (`LS` en `traffic.js` y `props.js`): desplazamiento lateral del carril en la base `(uz,-ux)` (izquierda del rumbo en planta con −z arriba). `LS = +1` izquierda, `LS = −1` derecha. `createTraffic({ drive })` lo recibe (por defecto `'right'`; `viewer.js` pasa `w.drive`).
- **Qué cambia con el lado**: `laneLat` y `parkLat` (carril y banda de aparcamiento principal en el lado del carril; en calles de sentido único con aparcamiento a ambos lados no cambia nada), los giros en U de tres puntos (el sentido de giro sale de la diferencia entre carriles), las curvas de giro (el giro corto/largo y el cruce con el tráfico contrario salen de la geometría de los carriles), postes de semáforo en el lado del carril de aproximación (`props.js`), orientación de los coches aparcados de decoración (en el sentido de circulación de su lado; el consumo de `rng` no cambia), spawn de vehículos del jugador (`spawns.vehicles` desplazados al carril) y la rotonda: anillo **antihorario** en planta con conducción por la derecha (ángulo `atan2(z-cz,x-cx)` decreciente) y **horario** por la izquierda, cesión de paso a los que ya circulan por el anillo en cualquiera de los dos casos, y señal de ceda, dientes de tiburón y flecha de entrada en el lado del carril de entrada (`roundaboutMesh.js`). La calzada de acceso del espaciopuerto no tiene carriles (doble línea amarilla central), no depende del lado.
- **Cambiarlo**: editar `drive` en el perfil de la facción (`src/factions.js`); todo lo demás se deriva. Para forzarlo en el simulador basta `createTraffic({ ..., drive: 'left' })`.
- Ajuste adicional: un coche aparcado solo sale si no hay otro coche en marcha (aunque esté parado) a menos de 7 m en su tramo y sentido (evitaba solapes al incorporarse delante de un coche detenido).
- **Medidas** (`node scripts/driveMetrics.mjs [segundos]`, 120 s simulados, 180 coches, semillas 11/12): fracción de coches en marcha antes → después: davion 65,7/63,2 → 65,7/64,2; kurita 64,5/63,3 → 64,2/62,3; marik 64,0/62,2 → 63,9/60,1; liao 67,5/59,9 → 66,9/61,0; steiner 61,8/56,2 → 60,0/58,7 (la deriva en izquierda se debe solo al ajuste de salida de aparcamiento). Lado correcto 100 %, anillo en el sentido correcto 100 %, 0 solapes <2 m, 0 saltos de rumbo >0,3 rad, 0 solapes con aparcados (antes: 1 solape en marik 12).
- Tests: `tests/drive.test.js` (perfiles, semáforos, y por facción y semilla 11/12: lado ≥ 95 %, anillo ≥ 95 %, en marcha ≥ 25 %, 0 solapes, 0 saltos > 0,3 rad, 0 solapes con aparcados); `tests/roundabout.test.js` adaptado al sentido por facción.

## Pulido 41 — arreglo de la fusión rotondas + identidad + conducción + tiendas
Tras fusionar `wg-identidad` el suite daba 14 fallos; ninguno era un conflicto de merge mal resuelto en `world.js`, sino cuatro causas de fondo (dos de ellas ya latentes antes de la identidad):
- **Altura NaN en el centro comercial garantizado** (`buildings.js`): el bloque del `shopping_mall` reservado (Pulido 35b, `wg-fix2`) calculaba la altura con `fp[4]/fp[5]` de `COM_FOOT` (que solo tiene 4 valores: ancho/fondo) → `height: NaN`. Nadie lo comprobaba hasta que el test de identidad exige que todas las dimensiones sean finitas (5 fallos 'no pisan agua… sin NaN' en semilla 11 y 12). Ahora la altura sale de `FOOT.shopping_mall[4..5]` (10,4–16 m). Efecto lateral: los malls de Kurita ya cuentan como torres/edificios con altura real.
- **Caché de `kuritaMegaCenter` con colisión entre mundos** (`identityBuildings.js`): la clave era `nº de distritos + núcleo redondeado`; al generar Kurita 11 y luego Kurita 12 en el mismo proceso devolvía el centro del primero → 0 megatorres (el test pasaba o fallaba según el orden). Ahora se cachea por objeto `Dm` (WeakMap). La caché de `marikSubzones` usa el núcleo sin redondear.
- **Soportales de Marik invadían la zona del hito** (`identityBuildings.js`): los `arcade_row` alrededor de la plaza no consultaban `world.zones` (el parlamento reserva R+4); sus esquinas quedaban a 37,3 m de un radio de 38 (y 47 de 50 en semilla 12). `identityPass` recibe ahora `zones` y descarta huellas con cualquier punto dentro (`zoneHit`).
- **Frentes comerciales de Steiner** (`buildings.js`): `baroque_block` y `corp_complex` (añadidos a `families.commercial` por la identidad) no tenían entrada en `COM_FOOT` y usaban la huella completa de `FOOT` (hasta 90×58 m), rompiendo las manzanas de ≥4 edificios pegados. Añadidas huellas comerciales estrechas.
- Tiempo de generación Kurita 11 medido: ~5,9 s (con el suite corriendo en paralelo en 2 núcleos).
## Pulido 44 — puentes por facción (`src/bridgeGeo.js`)
Nuevo módulo que genera SOLO la estructura visual de cada puente (`buildBridge({A,B,width,length,faction,seed,id,heightAt})` -> `{parts,meta}`, un BufferGeometry por tipo de material, 1 malla por kind y puente). La cota de la cubierta (`max(1.2,y)+.75`), el ancho de calzada (W-5.2) y la pendiente no cambian. Marco local con cizalla: los postes siguen verticales aunque la cubierta tenga pendiente.
- **Kurita (`kurita-wood`)**: madera; <25 m viga con barandilla de postes lacados, remates giboshi y farolillos; 25–45 m arcos lacados en rojo bajo la cubierta (taiko-bashi); >45 m viga con caballetes de pilotes de madera.
- **Liao (`liao-stone`)**: piedra; balaustrada roja con postes de piedra, leones en los extremos y postes con faroles; <25 losa, 25–45 un arco de luna, >45 varios arcos (2–6) con pilas.
- **Davion (`davion-medieval`)**: mampostería; arcos de piedra, tajamares apuntados en las pilas, parapeto con almenas bajas (o bolas) y torreones de esquina según semilla.
- **Steiner (`steiner-truss`)**: acero remachado (cartelas), <25 viga de chapa, 25–45 cercha Pratt/Warren, >45 cercha continua con pilas de hormigón; arriostrado superior a >= 5,6 m, pasarela lateral con riel de servicio, farolas industriales.
- **Marik (`marik-modern`)**: <25 viga cajón con barandilla de vidrio (pálido, material `plain`) y farolas esbeltas; 25–45 arco atirantado sobre las aceras; >45 colgante con torres, cables principales, péndolas y jarcias (travesaños de torre a >= 6,2 m).
- Variación por semilla (colores, nº de arcos, remates, tipo de cercha, color de cables). Estribos que cubren el terreno y pilas hasta el lecho (`meta.piers/abutments`). Torres, cables y arcos superiores nunca invaden la banda de calzada por debajo de 5 m (`meta.clearance`).
- Presupuesto: <= 6000 triángulos por puente (si se supera se reconstruye con menos detalle repetitivo). Medido (ancho 22): Kurita 420–5352, Liao 692–4864, Davion 396–3846, Steiner 480–4872, Marik 396–5012 (L 12–200 m).
- Tests: `tests/bridgeStyles.test.js` (sin NaN, bbox, determinismo, presupuesto, holgura, estilo por facción, pilas/estribos, cota de cubierta intacta en semillas 11–14).

## Pulido 43 — rotondas en los cruces de dos vías multicarril (`src/roundabout.js`)
- **Petición**: «algunos cruces no tienen rotonda y creo que deberían, como cuando se cruzan dos vías de más de un carril».
- **Criterio B nuevo** (se suma al de Pulido 37, que no cambia salvo que ahora exige grado >= 4): nodo de **4 ramas** que forman **dos calles** (pares casi colineales, <= 30°) con ejes entre **45° y 135°**, o **T de 3 ramas** (par colineal + ramal), donde **todas las calles son multicarril**. `isMultilane(e)`: doble sentido, sin puente ni peatonal y `lanes >= 4` (≥ 2 por sentido) con tipo de calle `arterial/axis/avenue` o ancho >= 17 m, o bien `lanes >= 6`. Se usa 17 m y no 14 m porque las calles locales de 4 carriles de 14–16 m son casi toda la cuadrícula (cientos de cruces) y saturarían el mapa de rotondas; los ramales residenciales de 1–2 carriles contra una arteria siguen con semáforo/ceda. Una calle cuenta como multicarril si lo es cualquiera de sus dos tramos.
- **Se mantienen las exclusiones**: puentes, casco antiguo, `spaceport`, zonas (hitos y `hard`), pendiente/agua en el nodo y bajo el anillo, ramas cortas (`R + 12 + mitad del cruce vecino`), bocas que no caben (factor 0,4) y separación `R1 + R2 + 18`. Las rotondas B llevan `multi: true`. El radio puede subir hasta **20 m** si el cruce tiene vías de >= 20 m (en las semillas 11/12 el máximo real fue 15,75 m).
- **Anillo de un carril (decisión)**: no se implementa anillo de dos carriles. El tráfico (`traffic.js`, estado `ring`) ya admite ramas multicarril (elige carril de entrada y sale por su carril con una Bézier) y un anillo único con radio 13–16 m y 7,4 m de ancho circula bien (0 solapes, 0 saltos, 0 giros en U); duplicar anillo exigiría adelantamientos/cambio de carril dentro del anillo. Por eso `traffic.js` no se toca. Sin semáforos ni pasos de peatones pegados (mismo mecanismo `deg = 0`), y sentido del anillo según `world.drive` (derecha → antihorario, izquierda → horario).
- **Métricas** (arnés `node scripts/roundaboutMetrics.mjs [segundos] ` ; semillas 11/12; rotondas antes → después): kurita 1/2 → 2/4, steiner 1/0 → 3/2, davion 3/4 → 13/9 (el criterio A ya no acepta nodos de 3 ramas), liao 5/0 → 12/3, marik 14/7 → 22/13. Rotondas nuevas por criterio B: kurita 1+2, steiner 2+2, davion 10+5, liao 7+3, marik 8+6.
- **Cruces multicarril que quedan sin rotonda** (de 34–65 por mundo; ~85 % de ellos): `short` (tramo adyacente demasiado corto, la causa más frecuente: ~35–45 %), `district` (casco antiguo/espaciopuerto, 10–25 %), `ring terrain` y `terrain` (pendiente o agua bajo el nodo o el anillo, ~15–30 %), `mouths` (ramas demasiado juntas), `zone` (hitos) y `spacing` (otra rotonda a < R1+R2+18). Cada uno se lista con `crossings(w).rep` y se comprueba en test.
- **Tráfico** (9000 pasos de 0,1 s = 15 min, 180 coches, 10 mundos): coches en marcha 47–61 % (>= 25 %), 0 saltos de rumbo > 0,3 rad, 0 giros en U (`u3`) en rotondas, 0 solapes < 2 m, anillos con coches en todos los mundos.
- Tests: `tests/roundabout.test.js` (radio hasta 20 m, rotondas B con 2 calles, >= 1 rotonda nueva por facción, cada cruce multicarril es rotonda o tiene causa justificada, separación mínima, tráfico en marik (derecha) y kurita (izquierda)). Fallos ajenos conocidos: `tests/identity.test.js` y `tests/shops.test.js`.
## Pulido 42 — puentes siempre de orilla a orilla
- **Bug**: en Steiner semilla 12 la arista `road_0182` (puente de 23,7 m) tenía un extremo en pleno río (h = -3,2) sin más conexiones: la cubierta acababa a mitad del agua. Causa: la limpieza de puentes de `roadGraph` solo eliminaba un puente con extremo en agua si ambos extremos tenían grado > 1; un cabo suelto en el agua se conservaba como puente, y las podas/selección del componente principal posteriores podían dejar extremos sin conexión.
- **Arreglo** (`src/roads.js`, `roadGraph`): tras la poda y la fusión, un bucle (máx. 12 pasadas) elige el componente principal y elimina todo puente con un extremo en agua (altura < 0,2) o con un extremo de grado < 2; repite hasta estabilizar (mejor sin puente que roto). La red y el tráfico se derivan del grafo ya limpio, así que no quedan coches en callejones de agua.
- **Medidas** (5 facciones × semillas 1–16 × río Auto y Sí = 160 mundos): puentes 298 → 274, rotos 24 → 0.
- Test: `tests/bridges.test.js` (steiner 12 y todas las facciones con semillas 11–14: extremos en tierra y conectados).

## Pulido 45 — explanada del castillo Davion y carretera perimetral (`src/castleRing.js`)
- **Petición**: el castillo normando quedaba saturado de anillos (72 y 140 m) y 8 radios. Ahora: explanada grande libre, carretera perimetral irregular que hace de "rotonda" del castillo y 5-8 calles que enlazan con ella.
- **Explanada**: radio 108 m (castillo 50 + 58); terreno aplanado hasta la perimetral (+20 m, fundido 50 m); zona reservada (`zones[].explanade`) sin calles ni edificios (`buildings.js`: `inEsplanade`); césped en el color del terreno (`viewer.terrainMesh`) y, en la geometría del castillo (`identityGeo.esplanadePaths`), gravilla, camino axial hacia la plaza, 8 senderos radiales y paseo circular. El castillo se coloca solo si hay tierra alrededor (`axisSite`).
- **Perimetral**: radio `base(122) + 3 armónicos` (±7,5 m, fase determinista por posición), 29 tramos de ~26 m, 10 m, doble sentido, 1 carril por sentido (`kind 'castle_ring'`). Va por fuera del foso.
- **Red**: tras `planarize` (antes de `roadGraph`) se retira toda arista que toque el cinturón (perimetral + 60 m), se cierra el anillo, se enlazan 5-8 cabos (prioridad arteriales, una por componente grande, reparto angular, radiales sin cruzar hitos ni aristas; respaldo por rayo) como cruces en T (`kind 'castle_link'`) y se podan los cabos sueltos nuevos. `identity.rings` queda vacío (el casco histórico sigue con sus arcos fuera del cinturón).
- **Plaza y catedral** siguen en el eje (`relTo: 'castle'`, along 180 y 270, fuera de la explanada); el palacio se aleja a along 100 / across -205.
- **Tráfico**: sin rotondas en nodos de la perimetral/enlaces (`roundabout.js`) y sin semáforos (`traffic.js`, `props.js`: `node.ring`); cruces con reserva de nodo. No hay calles ni coches en la explanada.
- **Medidas** (arnés `scripts/castleMetrics.mjs`, davion, sim 10 min): calles a <140 m del castillo 3,6/3,15/3,0/3,1 km (semillas 11-14) -> 0,77 km (solo perimetral); manzanas 43/36/28/33 -> 1 (la explanada). Componente principal >= 98,9 %, sin cabos nuevos (muertos 28->25, 29->27, 30->30, 25->26 aprox.), coches en marcha 53-60 %, 0 solapes, 0 saltos de rumbo.
- Test: `tests/castle.test.js`.

## Pulido 48 — calidad móvil alta (nivel 0), luces del distrito comercial y escalado dinámico v2

Tras probar `indexphone.html` en el Redmi 13 ("se mueve perfecto") se sube la calidad ~x2 **sin tocar el perfil seguro**. Todo detrás de `profile.mobile`; escritorio idéntico (`desktopUnchanged`, `viewerMetrics` y el tamaño de `index.html` siguen pasando).

### Niveles (`?nivel=N`, botón "Cambiar nivel (recarga)" en el panel ⚙)
- **0 · Alta (por defecto, nuevo)**: `MOBILE_HIGH` en `src/mobileProfile.js`.
- **1 · Normal (segura)**: es **exactamente** el perfil de Pulido 47 (`MOBILE_PROFILE`, sin tocar): mismo mundo, mismos triángulos/draw calls/MB. `tests/fixtures/mobileBaseline.json` (medida antes de empezar) y `tests/mobileLevels.test.js` lo exigen (huella del mundo + métricas de escena). Para volver a lo de antes: `?nivel=1`.
- **2 · Ligera** (antiguo nivel 2: radio ×0,62) y **3 · Mínima** (solo de emergencia tras fallos; no sale en el selector). Reintentos automáticos tras un fallo: 0 → 1 → 2 → 3. `levelProfile(n, caps)` y `nextLevel()` son las funciones puras.

### Qué sube el nivel 0
Mundo radio 330 → 480 m (≤700 edificios); terreno a 1/2 de resolución (8 m); **aceras en relieve** (troceadas en bloques de 150 m y dibujadas solo a <230 m de la cámara; lejos vale la acera pintada en el shader); sin bordillos sueltos (la acera ya tiene escalón; 194k triángulos que no compensaban); árboles 260 → 450 (con ~60 % de tarjetas de hoja), farolas 110 → 200 (90 reservadas a las comerciales), aparcados 36 → 70, tráfico 24 → 40, peatones 24 → 45, compradores 28, vallas 200, semáforos 40; 5 modelos de coche; **sombras de contacto** (`src/blobShadow.js`: un solo `InstancedMesh` con textura radial bajo árboles, aparcados y tráfico; 1 draw call, intensidad según la hora; sin shadow map); DPR máximo 1,5 con arranque en 1,25 y mínimo 0,75 (50 %), sin antialias (el DPR 1,25 ya lo suaviza), niebla 160–980 m. Sin granjas, flores ni nubes (no compensan el coste: pendiente).

### Luces del distrito comercial (petición del usuario)
`createCommercialLights(V, w, group, opt)` se activa ahora también en el nivel 0 (`profile.commercial`); en el nivel 1/2 sigue apagado. Sin luces reales: escaparates, carteles, neones y toldos emisivos (material Lambert con el mismo shader de emisión/parpadeo, solo las 36 tiendas más cercanas al núcleo y solo a <300 m de la cámara, por bloques de 150 m), **halos aditivos** (1 `Points`, ≤400, con atenuación hasta ~1000 m), **charcos de luz** sobre acera/calzada (1 `InstancedMesh`, ≤260), guirnaldas con bombillas y banderines. Los halos y charcos se recortan de forma determinista (más cercanos al núcleo; bombillas al final). `trimProps` reserva 90 farolas comerciales aparte de las 110 normales. Faros/pilotos de los coches ya eran emisivos/sprites en móvil (esferas + haz aditivo).

### Escalado dinámico v2 (`nextResScale2`, `lowFpsTracker`)
Ventana de ~1 s: baja con <26 fps (−8 %, −15 % si <20), sube con >32 fps (o ~97 % del tope si el tope es <45) en pasos de +5 % con espera de 5 s; si una subida provoca caída en <12 s la espera se duplica (hasta ×8). El nivel 0 no tiene tope de 30 fps (`fpsCap` 60) para poder medir holgura y subir; si va sobrado sube hasta 1,5×. **Si en la resolución mínima sigue <20 fps durante 6 s**, avisa con un toast y recarga con `nivel+1`. `?fps=1` muestra fps, nivel, resolución (×DPR y %), llamadas y triángulos.

### Presupuestos medidos (arnés Node, 5 facciones × semillas 11, 12; aérea / infantería / libre / dentro del distrito comercial)
| | nivel 1 (antes) | nivel 0 (nuevo) | límite nivel 0 |
|---|---|---|---|
| triángulos | 254–361k | 465–642k | ≤700k |
| draw calls | 42–55 | 44–77 | ≤140 |
| MB geometría+texturas (incl. WebP) | ~24–31 | ~28–45 | ≤400 |
| generación en PC (mundo / visor) | 1,7–3,8 s / 0,5–2,2 s | 1,4–2,6 s / 1,0–3,7 s | ≤8 s (≈x4–6 en el teléfono ≤35 s) |

Luces comerciales por facción/semilla (tiendas · farolas · halos · charcos · triángulos de fachadas): davion 11 36·90·400·260·93k, davion 12 36·90·400·260·82k, kurita 11 36·90·400·260·92k, kurita 12 36·90·400·260·96k, marik 11 28·90·400·260·79k, marik 12 33·90·400·260·95k, liao 11 25·84·400·260·65k, liao 12 30·90·400·260·78k, steiner 11 36·77·400·260·98k, steiner 12 21·79·400·260·61k. Coste en draw calls: 1 (halos) + 1 (charcos) + 1 (guirnaldas) + 1 (banderines) + una por bloque de tiendas visible (≤6 típico); en triángulos solo las fachadas (≤~98k y solo cerca de la cámara; lejos 0) + 2 por charco.

### Riesgos / limitaciones
No se ha probado en el teléfono ni con GPU (sin navegador en el entorno); el techo de 700k triángulos y DPR 1,5 es agresivo para una Mali-G52 MC2: la red de seguridad es el escalado dinámico y la bajada automática de nivel. Si va justo, `?nivel=1` devuelve el perfil anterior y el nivel 0 puede recortarse bajando `dprMax`/`maxTrees`/`radius` en `MOBILE_HIGH`. Granjas, césped/flores cercanos y antialias real quedan para otro pulido.

## Pulido 47 — versión para teléfono móvil (`indexphone.html`)

Objetivo: que cargue y corra en un Xiaomi Redmi 13 (Helio G91-Ultra, Mali-G52 MC2, Chrome Android) y en iOS Safari de gama media. **El escritorio no cambia**: todo recorte cuelga de `profile.mobile` (por defecto `false`); `index.html` y `dev.html` generan exactamente el mismo mundo, geometría, materiales, sombras, luces y `pixelRatio` que antes (ver "Prueba de que el escritorio no ha cambiado").

### Cómo abrirlo
- **`indexphone.html`** (autocontenido, ~3,1 MB): ábrelo en el móvil (GitHub Pages: `.../worldgen/indexphone.html`). `npm run build` genera ahora los dos: `index.html` (desde `dev.html`) e `indexphone.html` (desde `phone.html`, config `vite.phone.config.js`, salida intermedia `dist-phone/`).
- **`index.html?movil=1`** arranca el mismo modo teléfono sin cambiar de archivo; `?movil=0` lo desactiva. En `index.html` el perfil móvil **nunca** se activa por heurística: en pantallas táctiles estrechas solo aparece un aviso opcional "¿Abrir la versión móvil?" con enlace a `?movil=1`.
- Parámetros (en `indexphone.html` o `index.html?movil=1&...`): `faccion=davion|kurita|marik|liao|steiner`, `semilla=N`, `hora=morning|noon|sunset|night`, `nivel=0..3` (desde Pulido 48: 0 alta, 1 normal/segura = Pulido 47, 2 ligera, 3 mínima), `rio=auto|si|no`, `camara=aerial|walk|fly`, `fps=1` (contador pequeño de fps/llamadas/triángulos).

### Qué se recorta en móvil (`src/mobileProfile.js`, `MOBILE_PROFILE`)
- **Mundo**: se genera solo el entorno del núcleo urbano (radio 330 m, ≤330 edificios), sin zona agrícola; el resto del mapa es terreno con niebla. La semilla sigue dando la misma ciudad base, pero el recorte hace que no sea idéntica a la de escritorio.
- **Props** (más cercanos al núcleo, orden determinista): ≤260 árboles, ≤110 farolas, ≤36 coches aparcados, ≤120 vallas, ≤24 semáforos; tráfico ≤24 coches (3 modelos) y ≤24 peatones + ≤14 compradores. Sin flores, sin nubes, sin bordillos sueltos ni aceras en relieve (la acera se pinta en el shader del terreno), sin caminos de losas, sin luces del distrito comercial, sin granjas.
- **Render**: `devicePixelRatio` 1 con **resolución dinámica** (55–100 %) para mantener 30 fps y tope de 30 fps, sin antialias, sin sombras, sin postproceso, sin mapa de entorno; solo 2 luces (hemisférica + sol); no hay focos reales de farolas/coches; niebla 120–760 m; terreno a 12 m (1/3 de resolución); LOD0 de edificios solo a <150 m; chunks de 300 m; materiales `MeshLambertMaterial`; shader de detalle con una lectura de textura por capa (sin triplanar ni mapas de normales); texturas de ventanas a 512 px; anisotropía 1; edificios fusionados en 4 materiales (ventana, cristal, liso, tejado).
- **Límites del GPU** (`adaptProfile`): `maxTextureSize`, `maxVertexUniforms` y `OES_element_index_uint` (sin él se evitan índices de 32 bits: terreno más grueso y `toNonIndexed`) bajan los parámetros. Si la generación falla (memoria, WebGL) se reintenta sola en el nivel inmediatamente más ligero (radio y población ×0,8/0,62/0,5); si el contexto WebGL se pierde y no vuelve en 4 s, la página se recarga con el nivel siguiente.
- **Generación no bloqueante**: `generateWorldAsync` (misma lógica que `generateWorld`, por fases) y `Viewer.loadAsync` ceden al navegador entre fases con barra de progreso. Los errores salen en un cuadro rojo visible (con `userAgent`), útil para depurar desde el móvil.

### Controles táctiles
Joystick flotante en la mitad izquierda (mover), arrastre en la derecha (mirar), pellizco/arrastre en la cámara aérea (OrbitControls), botones grandes: Cámara (Aérea/Infantería/Libre), Hora, Saltar o Subir/Bajar y Correr. ⚙ abre el panel plegable (facción, semilla, hora, calidad, río, FPS, resolución dinámica, Generar). `touch-action:none`, `user-select:none`, `viewport-fit=cover`, tamaños en `dvh`, vertical y apaisado, `prefers-reduced-motion` (sin transiciones CSS), sin teclado ni pointer lock.

### Presupuestos medidos (arnés `tests/mobileMetrics.test.js`, escena real de `viewer.js` con renderer falso)
Escena visible (aérea / infantería / libre), 5 facciones × semillas 11 y 12: 254–354k triángulos, 36–53 draw calls, 4–11 MB de geometría y ~5 MB de texturas de lienzo (+~15 MB de las texturas WebP); generación 1,3–4 s en un PC (≈7–20 s estimados en el Helio G91). Escritorio, mismo arnés (kurita 11, davion 12): 3,6–5,2 M triángulos y 163–368 draw calls, idénticos antes y después. `METRICS=1 npx vitest run tests/mobileMetrics.test.js` imprime la tabla completa.

### Prueba de que el escritorio no ha cambiado
- `tests/fixtures/desktopHash.json`: huella (edificios, calles, props, granjas, spawns, rampa del espaciopuerto y estado inicial + 15 s de simulación de tráfico) de 5 facciones × semillas 11, 12 y 14, generada con `scripts/desktopHash.mjs` en el commit anterior a los cambios; `tests/desktopUnchanged.test.js` la exige idéntica.
- `tests/fixtures/desktopScene.json`: triángulos, draw calls (visibles y de sombras), MB de geometría, tipos de material, `pixelRatio`, sombras, luces, antialias y niebla de la escena de escritorio; `tests/viewerMetrics.test.js` la exige idéntica.
- Tamaño de `index.html`: +0,7 % respecto al build de `main` (`tests/phoneBuild.test.js`, tope 5 %). Única optimización compartida: `footOk` de `buildings.js` prefiltra las zonas de hitos (mismo resultado exacto, la generación de escritorio es ~30 % más rápida).

### Limitaciones conocidas
No se ha podido probar en un teléfono real ni con GPU (el entorno prohíbe lanzar navegador): shaders (Lambert parcheado), táctil y pérdida de contexto están verificados solo por pruebas de texto/arnés. La generación sigue en el hilo principal (por fases); un Web Worker no se usa para no complicar el HTML autocontenido.
## Pulido 46 — núcleo imperial de Kurita (`jp_palace_compound`, `jp_plaza`, `jp_ministry`)
- **Problema**: el core de Kurita era un disco plano y vacío (~24 edificios en 150 m, 8-12 % de cobertura): el llano de `coreFlat` acababa en una ladera de pendiente 0,3-0,45 a ~80 m (sin calles ni solares) y las manzanas de 36 m no admitían torres de 26-40 m.
- **Recinto imperial** (`factions.js` `imperial_compound`, radio 52, 72x72 m, `solid`): muro blanco con zócalo y teja gris, foso opcional (por posición), 4 yagura, puerta mon, torii de acceso, sala principal de tres tejados, patio de grava rastrillada, ala lateral, estanque con puente arqueado, casa de té, linternas y pinos/cerezos (`identityGeo.js`). Se coloca en una intersección de la rejilla maestra (`landmarks.js` `imperialAxis`) y la puerta mira al eje.
- **Avenida ceremonial** (`kind 'imperial'`, 22 m, recta): del recinto a la plaza del torii (`jp_plaza`, along 236); farolas rojas y arces/cerezos (`identityProps`), torii sobre la avenida. La rejilla maestra de Kurita sigue el eje; los vértices de la avenida se proyectan al eje en `roadGraph` y prevalece sobre tramos coincidentes. Las zonas `solid` recortan calzada en su radio (`roads.js`) y no generan acceso desde el centro.
- **Gobierno denso**: familias `jp_ministry` (tejado japonés, nuevo), `corp_tower` y `jp_apartment` con huellas estrechas y reintentos de tamaño (`buildings.js`, solo Kurita).
- **Terreno**: `coreBlend` (Kurita) sube el llano del núcleo suavemente hacia las colinas (sm hasta 4,2·coreFlat) y desvanece las terrazas cerca del núcleo; el suelo del gobierno se tiñe de césped/grava/pavimento y el recinto/plaza llevan grava (`viewer.terrainMesh`).
- **Rendimiento**: `footOk` filtra las zonas cercanas a cada huella (resultado idéntico). Generación Kurita ~7,9 s -> ~6,0 s de CPU; las otras facciones salen idénticas.
- **Medidas** (`scripts/kuritaCoreMetrics.mjs`, semillas 11-18, radio 150 m): edificios 15/12/24/9/6/10/10/35 -> 35/35/43/17/32/27/22/40; cobertura del suelo llano no vial 16-23 % -> 40-51 %; huecos >60 m 2/2/1/2/1/2/4/1 -> 0 (salvo 1 en la 15). Coches en marcha 62-66 %, 0 solapes, 0 saltos de rumbo, red conexa.
- Tests: `tests/kuritaCore.test.js`.

## Pulido 50 — aerodromos: pista de cazas junto al espaciopuerto y aeropuerto civil (`src/airfield.js`, `src/airfieldGeo.js`)

**Petición**: pistas de aterrizaje funcionales para cazas y un aeropuerto, ampliando el mapa si hace falta (con el planeta futuro no sería problema). **Regla dura**: la ciudad (edificios, calles, props, tráfico) no cambia.

### Ampliación del mapa elegida: periferia (parches de terreno pegados al borde)
- La ciudad sigue siendo el cuadrado de 1800 m (`WORLD_SIZE`, SDF de calles, minimapa de depuración, agua, niebla y cámara aérea no se tocan). Se añaden hasta **dos parches rectangulares** (`terrain.exts`, 1800 m de largo × 420 m la pista de cazas / × 550 m el aeropuerto) pegados al borde de la ciudad, uno por lado distinto. No se escogió un mundo rectangular ni subir `WORLD_SIZE`: cambiaría rejilla de terreno, SDF (1800² / 1,5 m), props, calles y tráfico (hashes de ciudad) y costaría ~+60 % de terreno; los parches añaden solo 218 700 triángulos (≈ +5 % de la escena y solo cuando se miran) y ~0,1-0,3 s de generación.
- **Terreno = función de (semilla, x, z)**: `terrain.js` extrae `baseH(x,z)` (mismo ruido, mismos parámetros, río/lago/mar incluidos) y la periferia la evalúa fuera del cuadrado, fundida (`keep` 0,93, rampa 110 m) hacia una **meseta a la cota del borde en la puerta del aerodromo**; la costura es continua (misma altura en el nodo del borde) y `heightAt` dentro de la ciudad es bit a bit la de siempre (hay una prueba). `flattenRect` nivela la banda del aerodromo (longitud + 20 m, de la valla hacia fuera, transición 55 m) a una cota exacta: **desnivel bajo la pista 0 m (pendiente 0 %)**. Nada depende de que el mapa sea cuadrado: el planeta solo tiene que ofrecer `baseHeight(x,z)`.
- `terrain.inWorld(x,z)` = ciudad o periferia; `heightAt/slopeAt/typeAt` ya cubren la periferia (la ciudad y los modelos de coches/peatones no cambian).
- Todo corre **después** de calles, edificios y props, con su propio RNG (`S('airfield')`), y no se genera en móvil (`world.airfields = []`, ni periferias ni `spawns.runway`; el perfil móvil radio 330-480 m no llega a ningún borde).

### Qué hay (`world.airfields`, `world.airfieldStats`)
Cada aerodromo: `{id, kind:'fighter'|'civil', side, level, patch, runways:[{x,z,length,width,heading,elevation,threshold:[{x,z,heading,number}],corners,ux,uz}], taxiways:[{id,kind:'parallel'|'connector'|'lane'|'link',width,pts}], aprons:[{stands}], tower, hangars/buildings, gates, fence, windsocks, aircraft, bridges, parking, terminal:{style}, access:{pts,width,nodeId}, linkedToPad, padLink, ringHangars, bounds, lights}` y marco local (`a` a lo largo de la pista, `v` hacia fuera del borde).
- **Pista de cazas** (`airfield_fighter`): 700-800 × 42-48 m, calle de rodaje paralela de 16 m + 3 conectores con línea de espera, rampa con 7 puestos, 5-7 cobertizos de cazas, torre (26 m), 2 mangas, cazas aparcados (modelo procedural), valla perimetral con puerta de rodaje y de vehículos, **calle de rodaje de enlace al espaciopuerto** (`twy_f_pad`, Dijkstra en rejilla de 4 m evitando edificios, props, hitos, agua, campos y pendientes; cruza calzadas con coste; niveles de margen decrecientes; `steep:true` si hizo falta pendiente 0,18-0,28) y carretera de acceso (9 m) desde la puerta de vehículos al nodo de calle más cercano. Elige el lado y la posición más cercanos al `landing_pad` penalizando el desnivel del borde. `ringHangars` = hangares del anillo del espaciopuerto a <55 m del rodaje.
- **Aeropuerto civil** (`airfield_civil`, en otro lado distinto): pista 1000-1300 × 45 m, rodaje paralelo 18 m con 4 conectores, rampa con 5 puestos y 3 aviones, **terminal con estilo por facción** (Kurita techo curvo moderno con vigas de madera, Liao pabellón de cubierta verde de varias aguas y columnas rojas, Davion pórtico neoclásico con frontón y cúpula, Steiner vidrio y acero con dientes de sierra, Marik bóvedas terracota), ala de embarque, 5 pasarelas, torre de 36 m, 2 hangares, aparcamiento con ~90 coches y plazas pintadas, carretera de acceso conectada a la red, valla con puerta de servicio. Se prefiere el lado cercano al núcleo.
- **Marcas** (geometría con color por vértice sobre dos mallas con `polygonOffset` distinto, sin z-fighting): bordes, eje discontinuo, rayas de umbral (12), barras de zona de toma de contacto y de punto de mira, **números de cabecera** (cifras de 7 segmentos con el rumbo de brújula, norte = -z: `36/18`, `09/27`...), sobrante, líneas amarillas de rodaje y de puesto. **Luces** emisivas (`InstancedMesh`, una por color, sin luces reales): borde blanco cada 60 m, eje blanco/ámbar cada 30 m, umbral verde y final rojo, rodaje azul; se atenúan de día (`airfieldApi.set(tod.win)`).
- **Funcional**: `onRunway(world,x,z,margen)`, `airfieldAt`, `fencePieces`; `world.spawns.runway = [{airfield, kind:'player'|'fighter'|'vtol'|'mech', where, x,y,z, heading}]` (el resto de `spawns` es idéntico); `viewer.toRunway(kind, airfield?)` (selector de cámara "Pista de cazas / a pie / rampa VTOL" en `dev.html`); colisiones de edificios y valla en `viewer.index`; ninguna calle ni coche pisa una pista (están fuera del cuadrado de la ciudad) y las vallas llevan huecos en las puertas.
- **Corredor de aproximación**: las pistas son paralelas al borde del mundo, así que sus ejes de aproximación quedan fuera de la ciudad: no hay edificios, árboles ni farolas de la ciudad a 300 m de ninguna cabecera (hay una prueba con el cono 1:7,5); en la periferia no se generan árboles y las únicas estructuras son la torre (26-36 m, a >140 m del eje; superficie de transición 1:7), cobertizos (11 m) y hangares (18 m).

### Existencia por facción y semilla
Con la regla "borde seco y con desnivel ≤ 42 m (cazas) / 36 m (civil) bajo la huella (tercer valor más alto de 30 m en 30 m)" **salen las 15 combinaciones (5 facciones × 11, 12, 14) con pista de cazas y aeropuerto civil**. Lo que haría que no saliera: los 3-4 lados libres con agua (marik tiene mar al oeste: se descarta ese lado) o con un borde demasiado escarpado (steiner/liao/kurita tienen montañas en el borde: se resuelve con la meseta, hasta ~15 m de corte/relleno; si el desnivel del borde supera el umbral el aerodromo no se genera y `airfieldStats.<kind>.reason` lo explica). `config.airfield = false` desactiva todo; `'fighter'`/`'civil'` genera solo uno.

### Medidas (`node scripts/airfieldMetrics.mjs [faccion|all] [segTrafico]`, 5 facciones × 11/12/14)
| | resultado |
|---|---|
| pista | 700-800 / 1020-1270 × 42-48 / 45 m; desnivel 0,00 m; pendiente 0 % (<=1 %); dentro del mundo; 0 NaN |
| solapes | 0 con edificios, agua, calles y entre estructuras |
| distancia pista-espaciopuerto | 498-1020 m; rodaje de enlace 491-1208 m (11 de 15 con `steep:false`; 4 con tramos de pendiente 0,18-0,28: steiner 11/12/14 y kurita 12) |
| acceso | 100-642 m de carretera; extremo dentro de la calzada (a <50 m de un nodo) en los 30 aerodromos |
| generación de escritorio | +0,1-0,3 s (kurita 11: 3,4 -> 3,6 s; resto +0-10 %) frente a la ciudad sola (<= +15 %) |
| triángulos | +218 700 (terreno de periferias) + ~37 000 (pistas, estructuras, luces, valla) ≈ +5-6 % de la escena de escritorio y solo cuando hay periferia a la vista; draw calls +~30 |
| tráfico (30 s, `driveMetrics`) | 60-69 % de coches en marcha (>=25 %), 0 solapes <2 m (el tráfico es idéntico al de antes) |

### Prueba de que la ciudad no ha cambiado
- `tests/desktopUnchanged.test.js` pasa **sin regenerar** `desktopHash.json` (15 combinaciones): la huella ignora solo `spawns.runway` (`tests/helpers/worldHash.js`, entidad nueva).
- `tests/viewerMetrics.test.js` mide ahora la ciudad con `{airfield:false}` y la línea base `desktopScene.json` queda **idéntica**; las piezas del aerodromo se miden aparte en `tests/airfieldScene.test.js` (`tests/fixtures/airfieldScene.json`: tris/draws de la escena vista desde la cabecera). `tests/airfield.test.js` comprueba además que la huella de ciudad con y sin aerodromo es idéntica, la altura de la ciudad no cambia al extender el terreno, determinismo, spawns, corredor y móvil.

### Riesgos / no verificado
Sin navegador (regla del entorno): nada se ha visto en pantalla; marcas, números, luces, modelos de caza/avión, estilos de terminal y la costura terreno-periferia están verificados solo por geometría/arnés. Posibles retoques visuales: color de la meseta, tamaño de números, cobertizos (usan el arquetipo `hangar`), rodajes de enlace con pendiente alta en Steiner (están dibujados sobre el terreno, no nivelados porque la ciudad no se puede tocar) y que la carretera de acceso se solapa unos metros con la calzada de destino. El rodaje de enlace cruza calles (0-2 cruces) sin señalizar.

## Pulido 57 — tamaño de la ciudad: pequeña, mediana, grande y metrópolis (`src/citySize.js`)

`config.citySize` = `'small'` (900 m) | `'medium'` (1300 m) | `'large'` (1800 m, **por defecto: la ciudad de siempre, bit a bit**) | `'metropolis'` (2400 m). UI: selector `#size` (Pequeña / Mediana / Grande / Metrópolis) junto a facción y semilla en `dev.html`; parámetro `?tam=small|medium|large|metropolis`; `world.citySize`, `world.size` (= `terrain.size`); el HUD muestra `ciudad <tamaño> <m>`. Móvil (`indexphone.html`): `?tam=small|medium|large`; metrópolis en móvil = large (radio de 480 m siempre).

La clave: **solo large y metrópolis tienen palacio principal** (`PALACE_ARCHETYPES` en `citySize.js`); small y medium reciben un hito emblemático MENOR con otro arquetipo.

### Cómo se hizo
- `WORLD_SIZE` sigue siendo 1800 (valor por defecto de `generateTerrain(seed, F, rng, config, size)`), pero el tamaño es **por mundo** (`terrain.size`). Todo lo que tenía 1800/900/880/860/850/872 fijo lo lee ahora de `T.size`: `terrain.js` (rejilla, lago/canales/costa/cuenco escalados con `kS = (size/2)/900`; relieve `AMP` reducido en ciudades pequeñas para que las pendientes no se disparen), `districts.js`, `landmarks.js`, `roads.js` (coste A*, `classify`, `RMAX`), `props.js`, `farmland.js`, `airfield.js` y `port.js` (`HALF` se fija al entrar en `planAirfields`/`planPort`), `roadMask(graph, size)`, vista aérea del `viewer` (escala con el tamaño). Con 1800 m todas las expresiones valen lo mismo (p. ej. `half - 20 = 880`), así que el hash no cambia.
- `sizeFaction(F, size)` devuelve la **misma** facción en large; en las demás una copia superficial con otra lista de hitos/identidad (las facciones originales no se mutan). RNG: no se consume ningún flujo antiguo en large; los demás tamaños usan los mismos flujos (determinismo por semilla + tamaño).
- `generateBuildings(..., sz)`: `hcap` (altura máxima de parcelas de calle), `mallCap` (centros comerciales garantizados; los aleatorios pasan a `shop_row`); la densidad de torres se normaliza con `T.size/2 - 50`. `generateRoads(..., {widthCap})`: ancho máximo de calzada. `planParks`/`planVenues` reciben topes/tasas.

### Contenido por tamaño
| | small (900 m) | medium (1300 m) | large (1800 m) | metrópolis (2400 m) |
|---|---|---|---|---|
| distritos | 10 | 15 | 22 | 38 |
| palacio principal | no | no | sí | sí |
| espaciopuerto | 1 círculo grande + 1 pequeño (radio 120, 200×130) | normal (180, 280×180) | normal | normal |
| aeródromos | no | no (un aeródromo civil pequeño queda para más adelante) | 2 (cazas + civil) | 2 pistas |
| puerto (si hay mar) | no | sí | sí | sí |
| parques | ≤ 4 | ≤ 8 | 3–12 | hasta 15 (+25 %) |
| locales de ocio | ≤ 14 | ≤ 45 | como antes | tasa ×1,25 |
| centros comerciales | 0 | 1 | 1 por distrito comercial | ≥ 2 |
| altura máx. parcelas | 30 m | 85 m | sin tope | sin tope |
| calzada máx. | 13,5 m (2 carriles, sin autopistas) | 20 m (≤ 4 carriles) | como antes | como antes |
| 2º núcleo cívico (`civic_core2`) | no | no | no | sí |

### Hito emblemático por facción (small / medium; `EMBLEMA_MENOR`)
| facción | small | medium | metrópolis (además del palacio) |
|---|---|---|---|
| Kurita | `shrine_compound` (gran santuario) en el núcleo, templo, torii ×2 | santuario en el núcleo + `jp_castle` en la colina, academia, torii ×4; sin núcleo imperial, sin `jp_palace_compound`, sin avenida imperial | `temple` grande en zona cultural |
| Steiner | `neoclassical` (ayuntamiento 34×24) + complejo industrial menor | ayuntamiento 44×30 + `mountain_fortress` + industria | `gothic_cathedral` en zona histórica |
| Davion | `civic_plaza` + `neoclassical` (ayuntamiento) + `mountain_fortress` de 22 m (fortín); sin castillo/explanada ni catedral | plaza + `gothic` 26×40 (iglesia mayor) + ayuntamiento + fortín + academia/universidad | 2ª `gothic_cathedral` en zona cultural |
| Liao | `ceremonial_square` + `imperial_hall` (sala menor); sin avenida ni palacio | plaza + `imperial_hall` + avenida corta de 22 m con 1 pailou, jardines y cuartel | `imperial_hall` grande en zona cultural |
| Marik | `civic_plaza` + `domed_hall` (ayuntamiento con cúpula) + monumento | plaza + `domed_hall` + bolsa (`commercial_exchange`) + monumento | `domed_hall` grande en zona cultural |
En small y medium los edificios de gobierno corrientes tampoco usan `baroque_palace`/`renaissance_palace` (se sustituyen por `neoclassical`/`domed_hall`).

### Medidas (`node scripts/sizeMetrics.mjs [tamaño|all] [facción|all] [semillas]`, semilla 11, máquina con 2 núcleos)
| tamaño | generación (ms, 5 facciones) | edificios | km de calle | tris escena (aérea / suelo, liao+marik, calidad medium) |
|---|---|---|---|---|
| small | 0,3–1,1 s | 170–400 | 9–15 | 1,1–1,4 M / 1,1–1,3 M |
| medium | 1,4–1,9 s | 270–530 | 25–34 | 2,2–3,2 M / 2,1–2,6 M |
| large | 2,2–4,9 s | 540–1170 | — | 4,6 M / 3,9–4,1 M |
| metrópolis (2400) | 4,4–6,5 s (≈ 1,3–2,1 × large) | 1080–2310 | 88–125 | 6,5–8,6 M / 5,8–7,9 M (2600 m medía 10,2 M / 9,3 M: se limitó a 2400) |
Metrópolis a 2600 m salía a ~2,2 × los triángulos de large (los instanciados de props/árboles no se recortan por chunk) y la carga del visor a ~3 ×; por eso la escala final es 2400 m (área × 1,78).

### Pruebas
`tests/citySize.test.js` (126 tests: 4 tamaños × 5 facciones × semillas 11 y 12 en large/medium; palacio solo en large/metrópolis, hito menor presente, tamaño correcto, sin NaN, dentro del cuadrado, ≥ 99 % de calles en una componente, edificios fuera de agua/calzada, altura y ancho máximos, sin aeródromos en pueblo/mediana, 2 pistas + ≥ 2 centros comerciales en metrópolis, edificios crecientes, tiempos de generación, determinismo, tráfico 60 s ≥ 25 % en marcha sin solapes, y **large == `desktopHash.json`**) y `tests/citySizeScene.test.js` (el visor carga los 4 tamaños y mide triángulos).

### Riesgos / no verificado
- Sin revisión visual (sin capturas): costura terreno-borde, vistas aéreas, el hito menor de cada facción (p. ej. `neoclassical`/`domed_hall` como landmark), pad pequeño, relieve atenuado en pueblos.
- Parques de pueblo/mediana: en Steiner (terreno montañoso) a veces salen 0–2 en vez de 2–4.
- small liao:11 hereda solapes de coches con aparcados en calles de 12–13 m (`traffic.js`, fuera de alcance; el test lo tolera en small).
- El reparador de cabos sueltos de `roads.js` puede dejar algún nodo unos metros fuera del cuadrado (ya ocurría; el test admite +60 m). Las chimeneas de Steiner se acotan al cuadrado solo en tamaños ≠ large.
- Metrópolis en PC: ~7–8 M de triángulos en escena (≈ 1,8 × large) y carga del visor lenta; falta troceado de instanciados por chunk. Aeródromo civil pequeño de la mediana y puerto pesquero de pueblo, no hechos.
- Fallos previos ajenos (`wg-fix4`): `drive liao:12` (solapes), `roundabout` farolas del anillo, `shops steiner:15`, y `port.test` "la ciudad solo cambia en la huella" (falla igual en main sin estos cambios).

## Pulido 54 — locales de ocio y restauración (`src/venues.js`, `src/venueGeo.js`, `src/venueMesh.js`)
Petición: «hemos añadido comercios pero no cafeterías, restaurantes, bares de copas, discotecas, etc».
- **Planificación pura** (`venues.js`, sin three; RNG propio `S('venues')`, al final de `worldSteps`, tras props/calles/edificios y sin consumir el azar antiguo): `world.venues`, `world.venueStats`, `world.venueSitters`. Tres clases: `unit` (sustituye una tienda de una hilera `shop_row`: `b.venueSlots[lado] = [índices]` y `mallGeo.rowPrims` omite esa tienda; ~15–22 % de las tiendas del distrito comercial, máx. 2 por hilera, nunca en industrial/militar/agrícola), `corner` (edificio propio `archetype:'venue'` en solares libres junto a cruces; comercial 50 %, histórico/cultural/residencial 8–10 % de los solares que caben) y `stall` (kiosco/food truck en plazas o solares pequeños). Los edificios propios se añaden a `world.buildings` con id `building_vNNN` y pasan los mismos filtros que las parcelas (calzada+acera `sdf >= 4,3`, agua, hitos, esplanada, props, otros edificios, mobiliario ya colocado).
- **12 tipos**: cafetería, restaurante, bar de copas/pub, discoteca, izakaya/casa de té (kurita), tetería/jiaozi (liao), taberna (davion), cervecería/biergarten (steiner), café-teatro con soportales (marik), kiosco/food truck, cine-teatro y hotel con marquesina (estos dos solo en edificio propio).

| Facción | Tipos propios (peso) | Genéricos compartidos (peso) |
|---|---|---|
| Kurita | izakaya 6, kiosco 3 | cafetería 3, restaurante 3, pub 2, discoteca 2, cine 1, hotel 1 |
| Liao | tetería/jiaozi 6, kiosco 3 | restaurante 4, cafetería 2, pub 1, discoteca 2, cine 1, hotel 1 |
| Davion | taberna 6, kiosco 2 | pub 3, restaurante 3, cafetería 2, discoteca 1, hotel 1, cine .5 |
| Steiner | biergarten 6, kiosco 2 | restaurante 3, pub 3, cafetería 3, discoteca 2, hotel 1, cine 1 |
| Marik | café-teatro soportalado 6, kiosco 3 | cafetería 3, restaurante 3, pub 2, discoteca 2, cine 2, hotel 1 |
- **Fachadas** (`venueGeo.venuePrims`, <= 50 cajas = <= 600 tris, medidas 360–432): se dibujan con las primitivas emisivas de `commercialLights.js` (mismos chunks, material, halos y charcos; en móvil se recortan con los mismos topes): toldos, escaparates con luz cálida, neones rosa/azul/ámbar con parpadeo (pub, discoteca), linternas `chochin` rojas + noren + tatami visible (izakaya), faroles rojos + celosías + alero (tetería), entramado + cartel colgante + barriles (taberna), toldo de madera + lúpulo + bombillas (biergarten), soportales con farolillos (café-teatro), cordón y alfombra de la discoteca, marquesina LED del cine, marquesina y banderas del hotel. Puertas a nivel de calle y en la misma posición que la tienda sustituida (los compradores de `shoppers.js` siguen entrando y saliendo).
- **Rótulos** (`venueMesh.js`): atlas de canvas (icono: taza, cubiertos, copa, nota, linterna, tetera, jarra, camión, claqueta, cama + nombre inventado por facción y subtítulo); un rótulo bajo el friso y, en taberna/pub/izakaya/tetería, otro de bandera. Brillan con `tod.win`.
- **Mobiliario** (<= 400 tris de terraza por local): mesas redondas/cuadradas, sillas, sombrillas, barriles y taburetes, mesas largas con bancos, mesas bajas; se coloca retranqueado <= 2,6 m y cada pieza se filtra contra calzada (`sdf >= 1,7`), edificios, farolas/árboles/semáforos/coches aparcados y la zona de pasos de peatones de cada cruce (`mw/2 + 8,2` m del nudo). Se fusiona por chunk de 150 m y se oculta a más de 260 m (LOD sin mobiliario).
- **Vida**: <= 40 clientes sentados por ciudad en PC (0 en móvil), cola de hasta 8 personas en las discotecas (visible solo de noche) y rayos giratorios aditivos (solo de noche y solo PC).
- **Móvil**: nivel 0 → `venues: { max: 10, corner: 3, furnK: .25, near: 150, cell: 128 }` (<= 25 % de PC, sin clientes, cola ni rayos, luces emisivas sin luces dinámicas); niveles 1–3 no tienen `venues` y quedan idénticos (`mobileBaseline.json` sin cambios).
- **Compatibilidad**: `config.venues=false` reproduce la ciudad de antes (huella idéntica a la de Pulido 50; `tests/fixtures/noVenuesHash.json`). Con locales solo cambian `stats` y `buildings` (los edificios nuevos; los antiguos conservan id y datos): calles, props, spawns, hitos, tráfico y `world.airfields` son idénticos. Regenerados con `WRITE_BASELINE=1` tras comprobarlo: `desktopHash.json`, `desktopScene.json`, `airfieldScene.json`.
- **Medidas** (`node scripts/venueMetrics.mjs 11,12,14`; 5 facciones × 3 semillas): 53–191 locales por ciudad, 5–7 tipos distintos, 15–22 % de tiendas sustituidas, fachada máx. 432 tris, terraza máx. 396, 0 piezas sobre calzada/edificios; `planVenues` ~50–140 ms (~2 % de la generación); escena davion:11 de noche 4,598 M → 4,584 M tris (-0,3 %, las tiendas sustituidas compensan lo añadido) y +16 llamadas de dibujo.
- Tests: `tests/venues.test.js` (variedad por facción, nombres, presupuestos, sin NaN, sin solapes, determinismo, `venues=false`) y `tests/venuesScene.test.js` (<= +6 % tris, noche/día, móvil niveles 0–3).
- **No verificado visualmente** (sin navegador): composición de fachadas, legibilidad de rótulos (fuentes CJK en Android), aspecto de rayos y clientes, solapes de toldos con vecinos.
## Pulido 52 — parques, plazas y fuentes variados (`src/parks.js`, `src/parkGeo.js`)
Antes: un único jardín/plaza/fuente por ciudad. Ahora cada ciudad tiene **5-12 espacios verdes** (`world.parks`) de **9 estilos** y **7 diseños de fuente**, repartidos por distritos residenciales, comerciales, de gobierno, históricos y culturales.

### Cómo se generan
- `planParks(world, S('parks'))` corre **al final de `worldSteps`** (tras los props, antes de los aerodromos) con RNG propio: no consume nada del azar anterior. Candidatos = lotes junto a calles (mismo marco que las parcelas de edificio, `+z` hacia la calle), a >= 3,3 m del borde de calzada (SDF >= 3), sin agua, hitos/zonas, explanada del castillo, espaciopuerto ni calzada de acceso; desnivel máximo 1,4 / 2,2 / 3,4 m (bolsillo / barrio / grande).
- Tamaños: bolsillo 20-34 m, barrio 40-64 m, grande 80-108 m (0-2 por ciudad; solo si hay manzana libre: las calles no se tocan, así que la conectividad y el tráfico son idénticos). Soportales: 32-52 m.
- Sustituyen solares: se retiran los edificios que pisan el lote (no hitos, ni anillo del espaciopuerto, ni piezas de identidad, máx. 5/9/16 por clase) y los props que quedan dentro (árboles, coches aparcados, vallas, garajes). **En distritos comerciales solo en solares libres** (no romper los frentes continuos). Puntuación: un parque por distrito primero, afinidad estilo-distrito, cerca del núcleo, separados >= 22 m.
- Cada parque guarda su `layout` (datos puros: suelo, sendas, agua, parterres, árboles, mobiliario). Los árboles y farolas se añaden como props (`park: id`), las flores salen de `flowers.js` (`planParkBeds`, RNG propio `parkflowers`), el resto es malla propia.
- `config.parks=false` reproduce la ciudad anterior **exactamente** (huella de `desktopHash.json` sin regenerar). `world.stats.parks` solo existe si hay parques.

### Estilos por faccion (pesos base; ±30 % por semilla; cada estilo usado pierde peso para garantizar variedad)
| estilo | qué es | kurita | liao | davion | steiner | marik |
|---|---|---|---|---|---|---|
| `barrio` | sendas curvas, bancos, farolas, zona infantil (columpios, tobogán, arenero de cajas) | 2 | 1,8 | 2,4 | 2 | 2 |
| `plaza_fuente` | plaza dura con fuente central, maceteros y bancos | 1,6 | 1,6 | 1,6 | 2 | 2,6 |
| `parterre` | formal barroco: setos recortados en cruz/estrella/anillo/voluta, fuente, cipreses, estatua u obelisco | 0,35 | 0,3 | **3** | 2,2 | 1,6 |
| `zen` | kare-sansui de grava rastrillada, rocas con anillos, linternas, tsukubai, arces/cerezos, bambú | **3,2** | 0,45 | - | - | - |
| `chino` | estanque, pabellón, puente en zigzag, rocas taihu, lotos, sauces, bambú, faroles rojos | - | **3,2** | - | - | - |
| `estanque` | estanque con puentecito de madera, senda en anillo, bancos, sauces, iris y lirios | 1,8 | 1,6 | 2 | 1,4 | 1 |
| `soportales` | plaza con galerías de columnas en U, quiosco de música octogonal, fuente | - | - | 0,4 | 0,5 | **3** |
| `arboreto` | bosquecillo denso por especies de la facción, senda y claros con banco | 2 | 1,6 | 1,6 | 2 | 1 |
| `deportivo` | pista con líneas, porterías o canastas, grada, bancos y farolas | 1 | 1 | 1 | 1,5 | 1 |

### Fuentes (`parkGeo.fountain`, agua `kind` propio con brillo cian que respira solo en PC; chorros = cintas cónicas semitransparentes estáticas)
`tiered` (pila escalonada de tres niveles con cascadas) · `bowl` (cuenco con surtidor central y arcos) · `statue` (obelisco o estatua de bronce con cuatro caños) · `jets` (chorros en fila, modernista) · `cross` (en cruz con cuatro cabezales) · `rock` (fuente-estanque con rocas y cascada) · `tsukubai` (cuenco japonés con caño de bambú y shishi-odoshi). Cada ciudad usa >= 3 diseños: la elección penaliza los ya usados y, si faltan, los barrios y estanques sin fuente la reciben. Pools por facción: kurita bowl/jets/rock/statue (+tsukubai en zen), liao rock/bowl/jets/cross, davion tiered/bowl/statue/cross, steiner bowl/statue/jets/cross/tiered, marik tiered/cross/bowl/jets/statue.
`islandDecor(kind, rng)` (en `parkGeo.js`) devuelve las piezas de cualquier fuente o monumento centradas en el origen (y=0) para variar el centro de las rotondas; **no está integrada** (`roundabout*.js` es de otro agente).

### Móvil
Solo nivel 0 (`MOBILE_HIGH.parks = {max:6, tris:800}`): <= 6 parques de **bolsillo** de 5 estilos (barrio, plaza_fuente, zen, arboreto, deportivo), `lite` (árboles de pocos triángulos dentro de la malla, sin props ni farolas, sin agua animada, malla única por cubo = 5 draw calls). Niveles 1-3: sin parques y **idénticos a antes** (`mobileBaseline.json` no se regenera).

### Medidas (`node scripts/parksMetrics.mjs [faccion|all] [segTrafico]`, 5 facciones × semillas 11/12/14)
| | resultado |
|---|---|
| parques por ciudad | 6-12 (mediana 8-9); estilos distintos 4-7 (>= 4 en las 15); diseños de fuente 3-5 (>= 3 en las 15), 3-6 fuentes |
| solapes con edificios / calzada / agua / espaciopuerto / otros parques | **0** en las 15 (SDF mínimo 3,0 m) |
| edificios sustituidos | 7-20 por ciudad (1-3 % de los edificios); calles, hitos y nodos idénticos |
| tiempo de planificación | 60-290 ms (2-6 % de la generación; el resto del tiempo es ruido de carga de la máquina) |
| triángulos añadidos | 3 500-7 200 de malla (≈ 0,1 % de la escena aérea, 5,3 M) + 23-93 árboles instanciados; parque de bolsillo 170-1 000, barrio/soportales 1 100-2 100 |
| tráfico (25 s, `driveMetrics`) | 59-74 % de coches en marcha (>= 25 %), 0 solapes (la red es la misma; solo se retiran coches aparcados bajo parques) |
| móvil nivel 0 | 2-6 parques, <= 800 triángulos cada uno (`lite`) |

### Pruebas
`tests/parks.test.js` (cuenta/estilos/diseños por facción, tamaños, 0 solapes, accesibilidad, solo cambian los solares de los parques, props solo dentro de parques, geometría sin NaN y con presupuesto, flores, determinismo, `parks:false` idéntico, aerodromos intactos, móvil), `tests/parksScene.test.js` (malla en la escena de escritorio y móvil). `desktopUnchanged`, `viewerMetrics` y `airfieldScene` generan con `parks:false`: líneas base **sin regenerar**.

### Riesgos / no verificado
- Sin navegador (regla del entorno): **nada se ha visto en pantalla**. Hay que revisar proporciones y colores de cada estilo y fuente, transparencias del agua y los chorros, costura suelo-terreno (el suelo del parque va a +5-18 cm con `polygonOffset`; en pendientes de 1-3 m el brocal del estanque queda más alto en un lado), flores de los parterres y densidad de árboles.
- Presupuesto: los parques de bolsillo `parterre`, `chino` y `estanque` rondan 700-1 000 triángulos (el objetivo era <= 600; los demás estilos de bolsillo están en 170-700). Los parques de barrio y soportales llegan a ~2 100.
- Los peatones y compradores aún no cruzan los parques como zonas verdes (opcional, no implementado). `viewer.parkApi.api.parks` lista estilo, tamaño, triángulos y fuentes de cada parque; el modo de depuración `parcels` dibuja su contorno.
- Con la máquina cargada, `mobileLevels.test.js` (nivel 0, kurita 11: `genMs <= 8000`) puede fallar por tiempo de pared: la generación móvil sin parques ya tardaba 8,4 s en esa máquina; los parques añaden ~0,1 s.
## Pulido 56 — palacio imperial de Liao: complejo palacial emblema (`src/palaceGeo.js`, `src/palaceCompound.js`, `src/palaceLights.js`)

**Petición**: la captura mostraba el hito `imperial_palace` como una sala roja plana con tres puertas negras lisas y dos tejados (≈ 600 triángulos, 12 piezas). Siendo el edificio emblema de la Confederación Capelense debía ser un complejo palacial a escala (Ciudad Prohibida como referencia cultural, versión original), al menos al nivel del núcleo imperial de Kurita.

### Antes / después
| | Pulido 39 (antes) | Pulido 56 (después) |
|---|---|---|
| Huella del hito | radio 52, 62 × 52 m, bloque macizo | radio 100, **120 × 144 m**, `solid` (calzada recortada), muros con vanos |
| Piezas / triángulos (PC) | ~25 / ~480 (+ puerta genérica) | **3 274 piezas / 45 948 tris** (6 466 puerta del Mediodía, 9 770 Gran Sala, 6 290 terraza…) |
| Gran Sala | 1 caja + 2 `hip` | **67 × 36,4 m de tejado (columnata 61 × 30,4 m), 34,5 m de altura total**, 11 vanos, 5 puertas de celosía dorada, ventanas de celosía (`win`, se encienden de noche), arquitrabe pintado, ménsulas (dougong) bajo los dos aleros, cubierta de doble alero con esquinas levantadas, cumbrera con chiwen y figurillas |
| Móvil | igual | versión `lite` de 8 196 tris (**17,8 % del PC**) |

### Composición (coordenadas locales, +z = puerta del Mediodía hacia la plaza/avenida; secciones en `palaceCompound.js`)
- **Muro perimetral rojo** (zócalo de mármol, friso verde-azulado, tejadillo amarillo vidriado con remates dorados) con 4 **torres de esquina** (jiaolou de triple alero), puerta trasera y **2 puertas laterales** (x = ±38) con vano, dintel y pabellón.
- **Puerta del Mediodía**: plataforma de 35 m con **3 vanos abiertos** (6,0 + 2 × 4,4 m, pilares y dintel), pabellón de doble alero de 9 vanos, balaustrada, torres «que» sobre el muro, **leones de piedra** y **columnas huabiao** ante la puerta, banderas jade-oro.
- **Canal de las Aguas Doradas** (arco de 12 tramos con bordes de mármol) y **cinco puentes** de mármol (el central de 7,6 m) con rampas, pilares y balaustrada con remates.
- **Puerta de la Armonía Suprema** (7 vanos, doble alero, leones de bronce, escalinatas con rampa), **patio de losas** en cuadrícula con camino de mármol, **incensarios, tortugas y grullas de bronce**, farolillos y banderas.
- **Galerías laterales** (tejado jade), **torres del tambor y de la campana**, **terraza de mármol de TRES niveles** (80 × 49, 75 × 43, 70 × 36 m; 2,2 m cada una; balaustradas con cabezas de dragón; escalinatas laterales + **rampa central con relieve de dragón y nubes**; escalera trasera) y la **Gran Sala** encima.
- **Salón secundario** (Armonía Preservada) con plataforma, **3 palacios traseros** (el central amarillo, los laterales jade) y **dos jardines imperiales** laterales con estanques, rocas, pabellón de jade y cipreses/pinos/ciruelos.
- Materiales sin texturas nuevas: los tejados llevan **color por vértice** (hileras y columnas de tejas con ±4 % de brillo, alero más claro) bajo la textura de tejas `roof_tiles_14` ya triplanar del material `roof`; paneles rojos con trazos dorados con cajas `plain`; mármol `#e9e6dc`; ventanas de celosía = `kind 'win'`. Paleta: bermellón `#b3262c`, amarillo imperial `#e6b422`, jade `#2f8f6b`, oro `#d8b24a`.
- Instanciado: el generador funde las piezas por chunk y material (1 draw call por tipo), de modo que las ménsulas, columnas, balaustres y leones repetidos **no añaden draw calls**; no hay `InstancedMesh` de geometría de edificio (la tubería de chunks no lo admite), solo los farolillos nocturnos lo son.

### Integración
- **Emplazamiento** (`landmarks.js`, solo el palacio: `rectSite` + `slide`): comprueba 8 puntos de la huella rectangular (no un círculo), puede deslizarse hasta ±100 m a lo largo del eje y, si hay agua, admite hasta 2 puntos mojados (el terreno se nivela). La plaza ceremonial y los dos `cn_admin_mega` van `relTo: 'imperial_palace'` (along 108/116) y la avenida (`identityRoads.js`) arranca a `from 142 + along del palacio`: **eje intacto**: avenida de 28 m → plaza → puerta del Mediodía. Sin acceso lateral desde el centro (`roads.js`) y zona `solid` (calzada recortada a r = 102).
- **Sin puerta genérica** (`IDENTITY_NODOOR`): el recinto es transitable por sus vanos. `viewer.index` usa `palaceColliders` (muros, pilares, terraza, salas, torres) en lugar de un bloque macizo; hay una prueba de que se cruza por la puerta del Mediodía, los vanos laterales y el patio.
- **Noche**: `palaceLights.js` (43 farolillos rojos emisivos `InstancedMesh` + halos aditivos `Points`, ligados a `tod.win`; las posiciones salen de la misma geometría) y ventanas de celosía encendidas. Sin luces reales.
- **LOD1**: `mk` gana `A.raw` (geometría con color por vértice) y `A.noL1`; `viewer.js` excluye del LOD1 las piezas `noL1` (ménsulas, balaustres, columnas, losas finas) y mantiene la regla de hitos (> 5,5 m): LOD1 = 404 piezas / 7 060 tris (15 %) conservando muro, torres, terraza, salones y todos los tejados (prueba en `tests/palace.test.js`).
- **Móvil** (`world.js` marca `b.lite`): 456 piezas / 8 196 tris (muro, torres delanteras, puerta del Mediodía, Gran Sala con columnata frontal, terraza, plaza y puerta de la Armonía; sin ménsulas, balaustres, jardines, galerías ni farolillos). Nivel 1: la línea base de `liao:11` cambia legítimamente (el palacio es otro y la zona libre mayor): tris de paseo 302 317 → 362 304, dentro de 500 k; el resto de casos idénticos. Regenerado con `WRITE_BASELINE=1 npx vitest run tests/mobileLevels.test.js -t liao:11`.

### Medidas (`node scripts/palaceMetrics.mjs`, `--world 11,12,…`)
- Gran Sala: 61 × 30,4 m de columnata, 67 × 36,4 m con aleros, 34,5 m; es la pieza más alta (el resto del recinto ≤ 31 m, la puerta del Mediodía). A 400 m subtiende 4,9° en vertical y 9,6° en horizontal, con tejado amarillo sobre fondo urbano; **no destaca por altura frente a los `cn_admin_mega` (110 m)** que flanquean la plaza (decisión de Pulido 39 que no se toca).
- Emplazamiento sin solapes (edificios a < 6 m del muro, calles sobre el muro, agua) y avenida conectada por el eje en **23 semillas Liao** (11, 12, 14, 15–34). Generación de Liao (semillas 11, 12, 14, 21, 22): 49,5 s → 41,5 s en total (la zona libre mayor reduce edificios; ≤ +10 % cumplido). Geometría: 0,9 s por construcción en PC, 0,13 s en móvil.
- Resto de facciones **idénticas** (`desktopHash.json` solo cambia en `liao:*`; `desktopScene.json` gana `liao:11`).
- Tests: `tests/palace.test.js` (geometría, LOD1, lite, colisiones, luces, 4 semillas Liao), `tests/palaceViewer.test.js` (visor PC y móvil). `imperial_palace` sale de `scripts/antiguosStats.mjs` (el arquetipo antiguo de 52 m se conserva por compatibilidad).

### No verificado visualmente
Nada se ha visto en pantalla (regla del entorno): proporciones de tejados curvos (`cv`, `lift` de `hipRoof`), color de las tejas, legibilidad de las celosías, relieve de la rampa, costura del suelo del recinto con el terreno nivelado y halos nocturnos están validados solo por geometría. Riesgos: el palacio sobrepasa el objetivo de ~45 k triángulos por poco (45,9 k), la calzada de 24 m de las avenidas contiguas queda a ~8 m de las torres de esquina y en las semillas con río el recinto lo sepulta (terreno nivelado bajo la huella, 1 de 23).

### Otros edificios emblema con el mismo problema (sin tocar)
Triángulos actuales (tamaño típico): `baroque_palace` (Steiner) 1 212; `parliament_hall` (Marik) 1 798; `renaissance_palace` (Marik) 680; `norman_castle` (Davion) 2 364; `gothic_cathedral` (Davion) 2 096; `jp_palace_compound` (Kurita, 4 559 tris, ya recinto); `shrine_compound` 2 327. Los de peor relación detalle/importancia son el palacio renacentista y el barroco (cajas y cúpulas sin fachada articulada) y el parlamento de Marik.
## Pulido 55 — puerto maritimo funcional donde hay mar (`src/port.js`, `src/portGeo.js`)
Peticion: "si hay mar que haya puerto" (ciudades costeras, p. ej. Liga de Mundos Libres, semilla 14).

### Que se construye (solo escritorio; modelo en `port.js`, malla en `portGeo.js`)
- Sitio: tramo de costa de 248-376 m de frente, el mejor por puntuacion (edificios/props a retirar, volumen de desmonte, cercania al distrito industrial, relleno al mar). Evita carreteras, hitos, espaciopuerto, aerodromos, agricola y agua interior. Mar de serie solo en Marik; `config.sea=true|false|'auto'` lo fuerza (las otras facciones lo usan en las pruebas).
- Terreno: plataforma a 3,4 m con talud de desmonte (k=2) contra el acantilado y relleno opcional al mar (E = 0/28/56/84 m, primero lo menos posible); calzada de acceso por Dijkstra (rasante <= ~12 %) con banco en desmonte/terraplen (`terrain.gradePlatform/gradeCorridor/levelRect/snapshot/restore`). La puerta esta en un extremo lateral del patio.
- Muelle de cajon + 1-2 espigones (pilotes, defensas de neumatico, norays), 1-3 grues portico (animadas) y grua movil, pilas de contenedores instanciadas (1-4 alturas, paletas por faccion), almacenes (arquetipos de la ciudad), silos, tanques con cubeto, torre de control, capitania, aduana, garita, via de tren con vagones, camiones, valla con puerta, farolas (props `lamp` con `port:true`), faro con haz giratorio de noche, balizas roja/verde, boyas, rompeolas curvo y dique.
- Barcos (4-9 por puerto + 1-3 en bahia + marina), 9 modelos <= 800 tris: portacontenedores, carguero, petrolero, remolcador, pesquero, junco, sampan, velero, lancha. Estilo por faccion: Marik contenedores; Steiner/Davion carguero clasico; Kurita/Liao juncos, sampanes y pesqueros. Cabeceo solo en PC.
- Los edificios del puerto entran en `world.buildings` con `port:true` (misma tuberia de LOD/ventanas/luces); `world.zones` recibe zonas `port:true` (sin flores).

### Decisiones
- RNG propio `S('port')`, consumido al inicio; `planPort` corre al final de `worldSteps` (tras `padAccess`, antes de los aerodromos). `config.port=false` reproduce la ciudad antigua exacta (probado con `desktopHash.json` en Marik); mundos sin mar no llaman a `planPort`.
- Movil: **sin puerto** (`!P`). El radio movil es 480 m y la costa esta a ~560 m del nucleo: no se veria. Nivel 1 intacto; `mobileBaseline.json` no cambia.
- Uso de terreno: `planPort` retira edificios/props afectados (se cuentan en `world.portStats.culled`) y re-nivela solo la huella + acceso.
- `desktopHash.json` y `desktopScene.json` NO se regeneran; el Marik con puerto tiene su propia huella `tests/fixtures/portHash.json` (generada con `WRITE_BASELINE=1` tras comprobar que las diferencias se limitan al puerto: 0 celdas de terreno fuera de la zona, 0 edificios movidos, props retirados solo en la huella).
- `worldDigest` incluye `parts.port` solo si existe el puerto.

### Medidas (`node scripts/portMetrics.mjs all`, 5 facciones x semillas 11/12/14 con `sea:true`)
- Puerto presente en 12/15 (los 3 sin tramo valido: kurita 14, steiner 12, liao 14, por la calzada costera; **Marik 11/12/14 siempre lo tiene**). Estilos: Marik container, Steiner/Davion cargo, Kurita/Liao fishing.
- En los 12: 0 solapes con edificios y calzadas, 0 objetos en el agua, 0 solapes propios, 0 contenedores sobre estructuras, 0 NaN, patio plano (desv. 0), acceso conectado a la red (pendiente media 0,095-0,12, maxima <= 0,20).
- Cuentas tipicas: 1-2 espigones, 1-3 grandes grúas, 4-9 barcos, 160-300 contenedores, 1-5 edificios.
- Escena (`tests/portScene.test.js`): el puerto anade ~28-31k tris (~0,5-0,6 % de la ciudad; presupuesto <= 12 %) y ~+60 draw calls (en `viewerMetrics` los desktopScene de kurita/davion con `{airfield:false}` no cambian).
- Tiempo: `world.portStats.genMs` mide `planPort` aislado: ~1,1-1,7 s en Marik (del orden de +12-15 % de la generacion de la ciudad, en maquina cargada y con mucho ruido). **No se cumple el +8 %** del objetivo; optimizado ya (mascara de edificios en el Dijkstra, `gradeCorridor` con arrays tipados, saltar candidatos vecinos de un fallo). Pendiente: cachear la evaluacion de candidatos.
- Pruebas: `tests/port.test.js` (matriz, determinismo, `port:false`/`sea:false`, la ciudad solo cambia en la huella), `tests/portScene.test.js`, `tests/desktopUnchanged.test.js` (Marik con y sin puerto). `tests/shops.test.js` ignora las zonas `port:true`.

### Riesgos / no verificado
Sin navegador (regla del entorno): no se ha visto en pantalla la orientacion de barcos y grúas, el rompeolas, el faro y su haz, las luces nocturnas, el aspecto del desmonte (taludes de hasta ~70 m de cambio en acantilado) ni los muros laterales del muelle. Una vez fusionado hay que regenerar `index.html`/`indexphone.html` (`npm run build`) y actualizar el artefacto desde la nube.
## Pulido 53 — espaciopuerto a escala de una DropShip Leopard y sin calzadas que lo atraviesen (`src/padLayout.js`)

**Petición** (captura del usuario): "hay una carretera atravesando el espaciopuerto" y "¿la plataforma es lo bastante grande? compárala con una Leopard".

### A) La calle de rodaje atravesaba el pad (corregido)
- Causa: `twy_f_pad` (`airfield.js`, `route`) usaba el pad como destino sin tratarlo como obstáculo, así que Dijkstra iba en línea recta **por encima** de la plataforma hasta la puerta. Ahora `route(..., {pad})` bloquea el rectángulo vallado + `hw+4` m salvo el corredor recto de la puerta (|x local| ≤ 9, +z), y la caja de búsqueda crece (M = 215 m) para poder **rodear** el pad. `padAccess.js` sube sus márgenes a 10/8 m. El enlace acaba en la puerta (`g0`) y coincide con el arranque de la calzada de acceso.
- Medición automática (`tests/helpers/padMeasure.js`, `padIntrusions`): muestrea cada 2 m todas las calzadas (aristas de calles, `padAccess`, taxiways y accesos de aerodromo) y rampas/pista/aparcamiento contra el rectángulo girado del pad (valla + 6 m, menos el corredor de la puerta). **Antes: 15/15 mundos con cruce** (`twy_f_pad`, 52–92 muestras de 2 m dentro; kurita:12 además `padAccess`: 13). **Después: 0/15**, con y sin aerodromo, y 0/115 en 5 facciones × (11, 12, 14 + 21..40) (`scripts/padSeeds.mjs`).

### B) Escala: comparativa con la Leopard
Datos (Sarna): Leopard 65,5 × 51,6 × 22,4 m; Leopard CV 70,2 × 53 × 19,8 m (diagonal 88 m = caso peor con cualquier rumbo). `node scripts/padScale.mjs` imprime la tabla (con `BASE=/ruta/antigua` mide también los cruces "antes").

| | huella | círculos | diámetro anillo | libre entre anillos | a objetos | margen CV (diagonal / eje) | ¿cabe la CV? |
|---|---|---|---|---|---|---|---|
| Antes | 156 × 130 | 2 | 65,5 m | 9,4 m | 14,4 m | −11,2 / −2,3 m | **no** |
| Ahora | **280 × 180** | 2 | **110 m** (radio 55) | **36 m** | **18,4 m** | **+11,0 / +19,9 m** | **sí** |

(Union 100 × 80 y Overlord 127 × 90 solo como referencia: no caben, como se pedía.)
- Diseño en `padLayout(w, d)` (puro, sin THREE; lo usan `buildingGeo.js` y los tests): dos círculos con centros a ±73 m, calle de rodadura central de 12 m con bordes blancos y eje discontinuo de la puerta al fondo, torre/radar/mástiles/depósitos/farolas/conos **a ≥ 15 m del anillo**, anillo de luces escalado (33 luces por círculo), **número de plataforma 1 y 2** pintado (7 segmentos, plano) y **silueta discontinua de una Leopard 65,5 × 51,6 m** en el círculo 1 (13 vértices, ~50 trazos planos de 2 triángulos). Nuevo método `A.flat` en `mk` (decal plano de 2 triángulos) para todas las marcas; la valla pasa de postes cilíndricos + 350 barrotes a postes cuadrados cada 6 m y barrotes cada 2,4 m.
- Hito `dropport`: `radius` 130 → **180**, `w: 280, d: 180` (`factions.js`). El rectángulo vallado (esquina a 168 m) queda dentro del radio nivelado; la zona dura pasa a 190 m (las calles no entran a < 182 m). `landmarks.js` (mínimo, sin consumir RNG): el solar penaliza el borde del mundo (el rectángulo debe caber), evita el entorno de los hitos de eje (castillo/catedral…), los hitos posteriores se excluyen según su tamaño (`curR`) y el pad se **vuelve a nivelar al final** (rampa de 8 m) por si el `flatten` de otro hito lo tocó. Anillo de hangares (`buildings.js`): radios `radius + 55..175`, 72 ángulos, los más cercanos primero.
- **Modular (último recurso)**: si la huella no admite dos círculos grandes, `padLayout` pone 1 grande + 1 pequeño (`padLayout(240, 170)`). **Casos que lo necesitan: 0** (115/115 mundos con solar para 280 × 180 sin agua, sin pendiente (> 0,15), sin edificios y dentro del mundo). Durante el desarrollo fallaron 6/115 (5 steiner por el `flatten` de `mech_factory` y 1 davion por el anillo del castillo): se resolvieron con las reglas de `landmarks.js` de arriba, no con el modo modular.
- Presupuesto del pad (`buildParts`, 280 × 180): **12.202 triángulos** frente a 12.308 del pad anterior (−0,9 %; límite +10 %); LOD1 sigue conservando las 2 primeras piezas (losa y solera). Generación: sin diferencia medible en CPU (±5 % con la máquina cargada, `kurita:11` 4,6 s en ambos).

### C) Qué cambió en la línea base y por qué (regla dura de PC)
- Las huellas de PC cambian en **15/15** combinaciones (`desktopHash.json`; `lm` en 7/15) y `desktopScene.json`, `airfieldScene.json` y `mobileBaseline.json` (3 casos de nivel 1) se regeneraron con `WRITE_BASELINE=1`. Comprobado: **distritos, núcleo, posición del pad (misma zona; se desplaza ≤ ~70 m en 7/15 por la penalización de borde del mundo), tipos de distrito y tablas de arquetipos no cambian**; lo que cambia es el entorno del pad (zona dura 140 → 190 m, nivelado 130 → 180 m + 126 m de fusión, anillo de hangares, calles recortadas: −2 km de calle por mundo) y, **por consiguiente, el sorteo secuencial del resto**: calles, edificios y props usan un único flujo RNG por fase, así que cualquier cambio local desplaza todos los sorteos posteriores (≈ 50 % de los edificios cambian de sitio fuera de 330 m; `lm` cambia en 7/15). Es inevitable con la arquitectura actual (lo evitó Pulido 50 solo porque los aerodromos son un post-paso). Triángulos de la escena de escritorio: kurita:11 aérea 5,31 M → 5,20 M (−2,2 %); no se pierde calidad.
- Tests tocados por ese re-sorteo (no por un defecto): `buildings.test.js` (≥ 4 hangares a `radius + 185` en lugar de < 250 m fijos), `airfield.test.js` (`nodeDist` informativo < 120 m), `shops.test.js` (steiner usa semillas 14 y 15: 11 y 12 ya estaban justas, 2 manzanas continuas con umbral 2, y quedaron en 0 y 1).
- `tests/drive.test.js` steiner:12 falla ahora por **2 solapes de coches en giro en U (`u3`) a 630 m del pad** (defecto latente de `traffic.js`, ver "Pendiente" de CLAUDE.md, no relacionado con el pad; no se toca `traffic.js`).

### Riesgos / no verificado
Sin navegador (regla del entorno): marcas, números, silueta Leopard, anillo de luces y la valla nueva están verificados solo por geometría (sin NaN, escala y huecos). Enlaces `twy_f_pad` de 780–1170 m (antes 520–870 m) porque rodean el pad hasta su puerta (que mira al núcleo). Los tests de generación completos tardan más con la máquina cargada (`mobileLevels` nivel 0 mide tiempo de pared: falla con carga > 8, no por el cambio).
## Pulido 51 — rotonda en todo nudo de grado >= 5 (`src/roundabout.js`, `roads.js`, `roundaboutMesh.js`)
- **Problema** (Kurita 12, atardecer): cruces de 5-6 calles sin rotonda. Diagnóstico con `node scripts/rbDiag.mjs` (3 semillas x 5 facciones; grado = ramas transitables). Antes: de ~490 nudos de grado >= 5 solo 53 eran rotonda (11 %). Causas: `mouths` 184 (bocas solapadas), `short` 124 (tramo vecino corto), `district` 52 (casco antiguo/espaciopuerto), `ring terrain` 38 y `terrain` 36 (pendiente: Kurita tiene colinas de 8-17°), puentes/castillo 4. Los nodos 834/839/879/881/960 del informe eran cruces solo peatonales (no transitables), no cuentan.
- **Criterio nuevo** (hub = >= 5 ramas transitables): admite casco antiguo (`historical`, anillo circular desde 8,5 m); radio hasta **22 m** y, si aún no caben las bocas, factor de solape 0,22 (antes 0,4); pendiente tolerada 0,30 en el nodo y media 0,30/máx 0,5 en el anillo (el anillo sigue el terreno; el agua sigue excluida). Se mantienen puente/castillo, espaciopuerto, zonas de hitos (ahora también la puerta y pailou de Liao, que se reservaban después de detectar) y la separación R1+R2+18. Nuevo rechazo `clearance`: ninguna otra calle puede cruzar el anillo.
- **Prepaso de consolidación** (`detectRoundabouts` repara el grafo en vez de rechazar; `opts.merge=false` lo desactiva): si el hub falla por `short`, contrae al hub el vecino demasiado cercano (o el hub se funde en su vecino); si falla por `mouths`, funde vecinos de grado 2, une vecinos cercanos o, en último caso, quita la boca más estrecha de dos casi paralelas (el hub puede quedar en cruce normal). Cada operación se deshace si no acaba en rotonda; nunca crea cruces, nodos a < 3 m de un tramo, tramos < 8 m, cabos sueltos ni desconecta (`connectedWithout`); no toca puentes, castillo ni la avenida imperial.
- **Otros cambios mínimos**: `roadMask` incluye el disco de cada rotonda (con R 22 m los edificios la invadían); móvil: isla/bordillo/arbustos recortados (`world.mobile`) para no pasar el presupuesto de 700 k tris; `airfield.js`: reintento con caja de búsqueda más ancha si no hay calle de rodaje (solo cuando antes fallaba); `identityBuildings.js`: sin chimeneas en el distrito agrícola; `shops.test.js`: manzanas continuas contadas entre semillas 11 y 12 (el comercial de Steiner es pequeño).
- **Métricas** (semillas 11/12/14): rotondas kurita 7/5/3 → 30/34/21, steiner 3/2/1 → 10/13/29, davion 12/12/14 → 52/46/48, liao 12/3/2 → 32/27/30, marik 22/13/18 → 57/52/40. Nudos de grado >= 5 con rotonda: 11 % → **84 %** (397/476); descontando causas justificadas (pendiente/agua 10, espaciopuerto 15, puente/castillo 4, zona 6, `clearance` 3, absorbidos por otra rotonda 4) → **91,5 %**; sin resolver: `mouths` 17 y `short` 20.
- **Tráfico** (900 s, 180 coches, 15 mundos): en marcha 47-62 %, 0 saltos de rumbo, 0 giros en U en rotondas, 0 solapes en rotondas. Generación: la detección+reparación suma ~3 % del tiempo de `generateWorld` (antes ~0,5 %).
- **Líneas base regeneradas** (cambian calles/nodos/edificios/props/tráfico/granjas/spawns; `lm` y `pad` y el terreno quedan idénticos): `desktopHash.json`, `desktopScene.json` (+2-5 % tris por más rotondas), `mobileBaseline.json`, `airfieldScene.json`. Los edificios se re-sortean en cascada (el RNG de parcelas depende de la máscara), de ahí que casi todos cambien de posición con el mismo recuento (±1,5 %).
- Tests: `tests/roundabout.test.js` (cobertura de hubs >= 85 %, casco antiguo, grafo conexo/sin tramos diminutos, sin solapes, sentido por `world.drive`).

## Pulido 58 — semáforos por fases sin conflicto y reserva de cruce por movimiento (`src/traffic.js`, `tests/signals.test.js`)
Solo cambia la simulación de tráfico: el mundo (edificios, calles, props) es idéntico; en `desktopHash.json`, `portHash.json`, `noVenuesHash.json` y `mobileBaseline.json` solo cambian `t1` y `all` (`t0`, el reparto inicial, queda igual).
- **Causa del doble verde**: la fase de un semáforo dependía solo del eje dominante (x/z) de cada rama (`sigPhase(simT, n, ax)`: 9 s verde/2 s ámbar por eje, con el eje 1 desfasado 11 s). En un T con una rama diagonal (o dos ramas del mismo eje que no son opuestas) dos ramas que se cruzan comparten eje y reciben verde a la vez (210 de 3318 nudos de los 15 mundos, 79 de 1052 T), y los dos ejes pasaban a ámbar a la vez (2 s) y de ahí a verde sin despeje (2729 nudos).
- **Plan de fases por nudo** (`sigPlan`, `groupArms`, `sigOfGroup`): las ramas controladas (ancho >= 6,5 y largo >= mw + 21,2, las mismas que dibujan poste) se agrupan por geometría: pares casi colineales (desviación < 30°) comparten fase, el resto una fase por rama. T de 3 ramas = fase A (las dos colineales: recto + giros) y fase B (la perpendicular sola); T a 120° = 3 fases; cruz = 2 fases (N-S, E-O); 5+ ramas sin rotonda = un grupo por par opuesto + una fase por rama suelta. Cada fase dura verde 8 s + ámbar 2 s + despeje 1,5 s (todo rojo); ciclo = k x 11,5 s (mínimo 2 fases). Las ramas sin semáforo propio (puentes, cortas, estrechas) no esperan: ceden por reserva y copian la fase de la rama más parecida a efectos de peatones/compradores.
- **Una sola fuente de verdad**: `sim.sig.at(simT, nudo, tramo)` (peatones, compradores) y `sim.sig.ofProp(simT, poste)` (el viewer pinta cada poste con la fase de su rama; el poste se asocia a la rama por su `rot`) usan el mismo plan que los coches. `viewer.sigOf(p)` sustituye a `sigState`. Un coche en ámbar que ya no puede frenar antes de la línea sigue (zona de dilema).
- **Reserva por movimiento** (`moveOf`, `conflict`, `resv`): el coche reserva el par (rama+carril de entrada -> rama+carril de salida) con su polilinea nominal del giro; dos movimientos conflictan si sus trayectorias pasan a < 2,3 m (cruzan, se funden o van de frente). Los de la **misma rama y carril de entrada** nunca conflictan (se separan por distancia de seguimiento: el 2.º de la cola entra mientras el 1.º aún gira, el líder dentro del cruce cuenta como líder), los opuestos recto/recto y los giros compatibles entran a la vez. Ya no hay `busy` (un solo coche por nudo) ni `junctionBusy`. Sin hueco de salida no se entra (`blocked`: coches lentos en el tramo de salida contando los que ya van a entrar), tampoco si el de delante en mi carril aún no ha reservado (`ahead`). Sin deadlock: el que lleva más esperando y puede salir (`wq`, `wElig`) tiene prioridad sobre un movimiento que conflicte con el suyo; el recicle por >40 s parado sigue como red de seguridad. Cruces pegados (`adjBoxes`): los giros de la caja vecina cuya trayectoria cruza la mía retienen el inicio del giro (tope 12 s). Giro a la izquierda (o el que cruce) cede por reserva al opuesto, y no entra sin hueco de salida.
- **Rotondas** (tocadas por el mismo bloque): no se entra al anillo si el tramo de salida está atascado, y tras entrar los coches que esperan en la línea de ceda de una rama no cuentan como líderes (interbloqueo de dos coches en la entrada).
- **Métricas** (`node scripts/driveMetrics.mjs 120`, 15 mundos, 180 coches): en marcha 66,4 -> 69,5 %, rendimiento 942 -> 1003 maniobras de cruce/min (liao 12: 64 -> 69,3 %, 983 -> 1098), parada media junto a semáforo 5,6 s -> 5,6 s, coches reciclados por atasco (>35 s parados) 13,5 -> 9,9 por mundo (liao 12: 19 -> 13), cola máxima 5,2 -> 5,7, solapes 0, saltos de rumbo 0, giros en U en rotondas 0, lado de conducción >= 99,9 %, `parkOv` 0. Coste de `stepCars` sin cambio apreciable (~2,9-3,0 ms/paso, antes 3,0-3,6). Quedan atascos de saturación en rotondas con colas que llegan a su salida.
- Tests: `tests/signals.test.js` (agrupación T/cruz/Y/pentágono; sin fases solapadas ni verdes conflictivos en los nudos de los 15 mundos durante 600 s simulados; poste pintado = fase simulada; el 2.º coche de la fila entra < 3,2 s después del 1.º con el 1.º aún girando; opuestos entran a la vez, un giro que cruza espera; T sintéticos sin atascos ni solapes; reservas simultáneas siempre compatibles y solo con verde/ámbar). `scripts/signalAudit.mjs` compara el esquema antiguo y el nuevo. `commercial.test.js` usa `traffic.sig.at`.
- Nota: `tests/phoneBuild.test.js` ("el build de escritorio no crece más de un 5 %") ya fallaba en `main` antes de este cambio (la línea base `desktopBuildSize.json` es anterior a los Pulidos 51-56); este pulido añade ~4 KB.


## Pulido 59 — edificios culturales rehechos: sala imperial, templo, paifang, castillo y palacios clásicos (`hallGeo.js`, `templeGeo.js`, `culturalGeo.js`)
Petición: la `imperial_hall` de Liao (sala roja con dos tejados planos, puertas negras lisas, columnas planas, sin base) se veía simple junto al palacio. Huellas y RNG antiguo intactos: `desktopHash.json` NO cambia.
- **`imperial_hall`** (`hallGeo.js`, RNG propio `stream(seed,'hall')`): sala en la mitad trasera sobre terraza de mármol (1–2 niveles, balaustrada, escalinata con rampa de relieve), columnata, puertas de dos hojas con marco/dintel/tableros/ventana de celosía con luz cálida (kind `win`, horario), ménsulas dougong, tejado curvo `hipRoof` (amarillo con friso rojo o jade con friso verde), leones, linternas; patio delantero de losas con muro bajo, puerta con pabellón y leones, incensario, cipreses, puerta lateral. Proporción sala ~2:1, alero = 1/3 de la columna. Variantes por semilla: 0 un alero, 1 doble alero (+ terraza doble, huabiao, grulla, tortuga), 2 galerías laterales. Gira con `b.door.side` y se eleva 0,6 m si hay cimiento.
- **`temple`** (`templeGeo.js`): hondo sobre zócalo de piedra con engawa y barandilla, shoji con luz, puertas de madera, tejado irimoya (cadera + hastial) de teja gris, rafas bajo el alero, porche karahafu, sendero de losas, torii, tōrō, temizuya, pinos; el templo grande (hito o w >= 30) añade campanario y muro; variantes (rojo bermellón/madera oscura, campanario, avenida de linternas).
- **`cn_gate`** (paifang de 3 vanos con 3 tejados curvos, ménsulas, placa, leones, tambores), **`jp_castle`** (ishigaki inclinado, tenshu de 3 cuerpos con zócalo negro, yagura, muralla, puerta con escalera), **`pagoda`/`cn_pagoda`** (tejados curvos `hipRoof`: el cuerpo de cada piso queda a la vista; balcón, campanillas y remate ya existían), **`jp_house`** (alero curvo) y los siete palacios de piedra (`neoclassical`, `palace`, `university`, `renaissance_palace`, `domed_hall`, `government_palace`, `commercial_exchange`: `classicDress` añade zócalo, cintas, sillares de esquina, capiteles, tímpano, tejado, urnas, linterna de cúpula; en distrito comercial no toca los frentes de tienda).
- **Materiales**: color por vértice con ruido por pieza, degradado vertical (base más oscura) y caras superiores más claras (`weather`), sin texturas nuevas (mismos `kind` y texturas CC0 ya acreditadas). `dedupe` quita postes duplicados (z-fighting) y `mergeRange` fusiona cada edificio en ~15 partes por tipo/LOD (sin pérdida): evita que suba el tiempo de carga del visor. LOD1 automático (`autoL1`: piezas > 5,5 m, sin detalle fino).
- **Móvil**: `world.js` marca `b.lite` en `LITE_ARCH`. `hall/temple/gate/castle` tienen versión `lite` <= 30 % de PC; `pagoda`, `jp_house` y los palacios clásicos usan en `lite` la geometría anterior (idéntica). Línea base móvil nivel 1: solo cambian tris/draws/MB (digest idéntico).
- **Antes -> después** (`node scripts/archStats.mjs`, tamaño medio; piezas = primitivas; tris PC): imperial_hall 53 pzs / 748 -> 459 pzs / 5.9 k (4.4–7.5 k según tamaño); temple 39 / 571 -> 268 / 3.8 k (3.3–5.4 k); cn_gate 109 / 1428 -> 177 / 2.3 k; jp_castle 66 / 790 -> 214 / 3.1 k; neoclassical 37 / 600 -> 171 / 2.4 k; university 41 / 954 -> 3.2 k; renaissance_palace 760 -> 3.3 k; domed_hall 874 -> 3.5 k; government_palace 794 -> 2.5 k; palace 1034 -> 3.7 k; jp_house 375 -> 411; pagoda/cn_pagoda sin cambio de coste (4.1 k / 4.6 k).
- **Escena PC** (`desktopScene.json`/`airfieldScene.json` regenerados): tris aéreos +0,5 / +0,6 / +0,7 % (kurita:11 / davion:12 / liao:11), caminando hasta +1,6 %; draws +6–8; geoMB +1–7 %. Carga del visor: dentro del ruido de la máquina (<= ~+5 %).
- **Arnés**: `scripts/archStats.mjs` (lista cultural/gobierno por facción, marca < 25 piezas o < 1500 tris). Tests: `tests/halls.test.js` (rango de tris/piezas, envolvente, lite <= 30 %, LOD1, determinismo, giro por puerta, sin duplicados, variantes, proporciones) y `tests/antiguos.test.js` (los 4 rehechos pasan a presupuesto propio).
- **No verificado visualmente** (sin navegador): solo con un rasterizador de software desechable. Pendiente de ver en navegador: colores reales de tejas bajo la textura de tejado, luz de las puertas de noche, escalas del patio/leones, campanario y muro del templo grande, posición del paifang. `baroque_palace`, `jp_ministry`, `parliament_hall`, `military_*`, `cn_admin_mega` siguen simples (sin tocar). `tests/citySize.test.js` (tráfico por tamaño) falla en medium:kurita/steiner por tráfico, ajeno a este cambio.
