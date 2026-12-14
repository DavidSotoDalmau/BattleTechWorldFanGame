# Estudio de gap: AeroTech 2 y CityTech frente al juego

Fecha: 2026-12-14 · Base: código v171. Fuentes: AeroTech 2 (FASA 2000, OCR en `/tmp/ocr/aero`) y CityTech (FASA 1986, OCR en `/tmp/ocr/city`).
Método: lectura de las reglas de ambos libros y comparación con `32-aerotech.js`, `39-apoyo-aereo.js`, `34-warships.js`, `64-bombardeo.js`, `05-citytech-datos.js`, `47-bases.js` y el resto del motor terrestre. Las páginas citadas son las impresas en el libro.
Aviso de fidelidad: el OCR de las tablas es parcial (tabla de ataque, tablas de localización, tabla de maniobras); los valores que no se leen bien se marcan «verificar» y se contrastarán con el libro original antes de implementar.

---

## PARTE 1 · AeroTech 2

### 1. Qué hay hoy
- 7 cazas fijos (`AFT`: Corsair, Lightning, Shilone, Slayer, Thunderbird, Stuka, Chippewa) con empuje seguro/máximo, SI, blindaje por 4 arcos (proa, alas, popa), calor, combustible, bombas y armas del catálogo terrestre (alcance ×2).
- Minijuego 2D por vectores (`atStart`…): velocidad (vq,vr), gasto de empuje para girar/acelerar, combustible, calor con penalización a impactar, apagado a 30 de calor, daño a arco → SI → críticos (6 resultados), bombas HE, 4 misiones (superioridad aérea, escolta, interdicción de DropShip, ataque a tierra).
- Apoyo aéreo en combate terrestre (hasta 3 cazas, 2 pasadas, bombas/armas sobre una línea).
- DropShip hostil a escala (misiones especiales), WarShips con bombardeo orbital, flota y astillero; hangar, pilotos, reparación y mantenimiento.

### 2. Hallazgo principal
El juego usa **AeroTech como minijuego propio simplificado**, no las reglas de AT2: no hay tiradas de control, ni maniobras de alta G, ni localización de impactos con tabla, ni umbral de daño, ni la mayor parte de los críticos, ni atmósfera con altitud. Además los cazas se limitan a 7 diseños y no hay construcción aeroespacial. La mayor distancia está en **movimiento y daño**; las armas ya reutilizan el catálogo terrestre (que ahora es fiel al Compendium).

### 3. Gap por áreas

#### A. Movimiento (alta prioridad) — pp. 6-11
| AT2 | Juego |
|---|---|
| Coste de giro por velocidad (tabla de giro: 0-2→1; 3-5→2; 6-7→3; 8-9→4… +1 por punto sobre 10) | giro fijo de 1 empuje |
| Maniobras de **alta G**: si el empuje gastado supera SI hay tirada de control (+exceso); si supera el doble de casillas de piloto sin tachar, tirada de daño al piloto y de consciencia | no existe |
| **Tirada de control** (2D6 contra Pilotaje, +1 por daño de piloto/aviónica/soporte vital, +2 en atmósfera, etc.); fallo por 5+ ⇒ movimiento aleatorio | no existe |
| **Fuera de control**: no gasta empuje, rumbo fijo, riesgo de colisión (10+ al compartir hex), +2 para impactar | no existe |
| «Roll» (1 empuje, intercambia lado izq/der; segunda en el turno exige control) | no existe |
| Debe moverse primero un hex hacia delante; un giro de 1 lado por hex | giro libre |
| Atmósfera: 4 filas de aire + interfaz espacio/atmósfera (reentrada con tirada y 5 de daño por punto de fallo), velocidad segura por altitud, −1 de velocidad automático por turno, +2 de empuje por punto de velocidad, gravedad (cae 1 fila a velocidad 0) | solo un indicador `atm` en la misión de ataque a tierra |
| Altitud (en mapa atmosférico): subir 2 empuje/nivel, bajar gratis, ganar velocidad al bajar | no existe |
| Maniobras especiales (bucle, Immelmann, hammerhead, medio y barril, deslizamiento lateral) con modificadores de pilotaje | no existe |
| Opcional: **movimiento avanzado por vectores A-F**, **iniciativa avanzada** por nave (tirada de control + modificador de clase) | no existe |

#### B. Calor — pp. 12-13
- Hoy: penalización a impactar (+1/+2/+3/+4 a 8/13/17/24) y apagado a 30. 
- Falta: **eventos de calor con tirada de evitación** (movimiento aleatorio a 5/10/15/20/25; apagado a 14/18/22/25/30 con tirada de anulación; explosión de munición; daño al piloto a 21/27), calor por críticos de motor, calor de buques grandes por arco (sistema de «calor neto cero»), disipación de grandes buques.

#### C. Combate — pp. 14-18, tabla de ataque p.42
- Hoy: TN = artillero + alcance (0/+2/+4) + control de tiro + calor + piloto herido + objetivo veloz.
- Falta: **ángulo de ataque** (a popa, a proa, de costado), objetivo a velocidad 0, segundo objetivo y siguientes, atacante que superó empuje seguro, atacante fuera de control, daño a sensores/FCS/aviónica/tripulación, computadora de adquisición de blancos, modificadores por arma (LB-X, pulso, láser pesado, MRM), disparo a través de hex atmosférico; **cuatro bandas de alcance** (corto/medio/largo/extremo) con definición distinta por escala; LOS bloqueada por asteroides/pantallas.
- Escala: armas y blindaje **estándar** frente a **capital** (1 punto capital = 10 estándar; las estándar contra blindaje capital hacen 1 casilla por cada 10; capital contra cazas con penalización de puntería). Hoy los WarShips usan una conversión propia.
- Grandes buques: **baterías (bays)** que se disparan como un arma; seis arcos de fuego (proa, aleta, banda, popa); armas de buque capital (NAC, NPPC, NL, NGauss, misiles capitales).

#### D. Daño — pp. 18-21
- Hoy: arco → SI con el exceso completo; críticos por 2D6 ≥ 9 con 6 resultados.
- AT2: **localización por 2D6 con tabla** según lado de impacto (cada celda indica arco y crítico asociado); misiles estándar en grupos de 5; **umbral de daño** = 10 % del blindaje del arco (redondeado arriba): un impacto que lo supere o que atraviese al SI puede dar crítico (2D6 ≥ 8; dos tiradas si supera el umbral y daña SI); **el SI recibe solo la mitad del exceso**.
- Críticos que faltan: aviónica, control, **CIC**, tripulación (5 casillas de piloto), **tren de aterrizaje**, **motor** (−2 de empuje seguro por golpe, 2 de calor, 3 golpes lo destruyen), **FCS** (+2 por golpe, 3 lo anulan), **combustible** (3D6 y explosión con 10+), **disipador** (−1/−2 o −10 con capital), **soporte vital** (+2 a control), **sensores** (+1 por golpe, +5 si destruidos), **propulsores laterales** (giro más caro), arma, bomba/carga, compuerta, collar de atraque, cubierta de gravedad, botalón K-F.
- Destrucción: SI 0 o crítico fatal; en atmósfera es pérdida total.

#### E. Misiones de apoyo a tierra — pp. 22-27
- Hoy: apoyo aéreo propio de 2 pasadas con bombas y armas sobre una línea; misión de ataque a tierra 2D.
- Falta: **mapa de radar** por zonas (exterior/medio/central) con alcance por empuje seguro (≤10: 1 zona; >10: 2); **línea de vuelo** (primer hex en el borde por el que entró) y **línea de ataque**; **fuego a tierra** por *strafing* (1-5 hexes seguidos, cada arma tira contra todos incluido el fuego amigo), *strike* (+2 al artillero, baja 1 nivel), **bombardeo en picado** (con dispersión 1D6 dirección/1D6 distancia) y **a nivel** (hasta 10 hexes, 1-2 bombas por hex, +3). Cada 5 t de caza = 1 bomba; cada 5 bombas −1 de empuje seguro. Tipos de bomba (HE, racimo, cohetes, guiadas por láser, minas, Arrow IV, TAG pod). Vaciado de emergencia de bombas con tirada de control.
- **Fuego tierra-aire**: cualquier mech/vehículo/instalación (no infantería) puede disparar al caza que termina sobre su mapa: alcance +2 hex por nivel de altitud, 0 si le atacó ese turno, sin mínimo; quien dispara no puede disparar a otra cosa.
- **Cazas en mapas BattleTech** (usar mapas de 9-16 hojas, mover el caza como una unidad más), combate aire-aire abstracto, tabla de regreso del caza, pasadas máximas = empuje seguro.
- **Combate atmosférico** (pp. 28-31): niveles de altitud, vuelo a ras de suelo (NOE), choques, aterrizaje y despegue.

#### F. Reglas opcionales — pp. 32-43 (prioridad baja salvo indicación)
Movimiento y iniciativa avanzados, defensa antimisiles avanzada (AMS/punto de defensa por arma), gasto de munición de cazas, asteroides, ataque a la vela de salto, escombros, **atraque**, descarga de mechs y armadura de combate, **escuadrones de cazas**, **consumo de combustible** (táctico y estratégico), viaje hiperespacial (salto y daño a naves cercanas), aterrizaje y despegue, lanzamiento y recogida de naves pequeñas, **fuego órbita-superficie y superficie-órbita**, reparación, lanzadores de pantalla, misiles teleoperados.

#### G. Construcción, costes y catálogo — pp. 44-98
- Hoy: 7 cazas fijos con precios propios; sin diseñador.
- Falta: construcción de cazas y naves pequeñas (peso de casco, motor, SI, componentes de control, combustible, blindaje por arco, armas y munición, disipadores, tripulación, carga), cazas convencionales, DropShips y JumpShips/WarShips por clase de casco (el juego tiene un puñado fijo), **valores de batalla (BV)**, costes, tablas de armas aeroespaciales (todas las armas con valores estándar y capital) y catálogo de TRO (decenas de cazas ligeros, medios y pesados). Reglas de rol (rasgos, habilidades, puntos de salto, compraventa de naves).

### 4. Qué NO es un hueco
Armas y munición (reutilizan el catálogo ya alineado con el Compendium), mapa estelar y flota de naves de juego (diseño propio), historias y cuerpos de piloto.

### 5. Plan por fases (AeroTech)
| Fase | Contenido | Sesiones |
|---|---|---|
| A1 | **Daño y combate**: tabla de localización por lado, umbral de daño, mitad del exceso al SI, 12 críticos reales, tabla de ataque (ángulo, velocidad 0, daños en sensores/FCS, TC), 4 bandas de alcance | 1-2 |
| A2 | **Movimiento**: tabla de giro, alta G, tirada de control, fuera de control y movimiento aleatorio, «roll», colisiones | 2 |
| A3 | **Calor**: eventos con evitación, explosión de munición, daño al piloto, apagado escalonado | 1 |
| A4 | **Apoyo a tierra**: línea de vuelo/ataque, strafing, strike, bombardeo en picado y a nivel con dispersión, tipos de bomba, fuego tierra-aire con altitud, retorno de caza | 2 |
| A5 | **Atmósfera**: filas de aire, interfaz y reentrada, velocidad segura, gravedad, altitud, aterrizaje/despegue | 2 |
| A6 | **Cazas en el mapa BattleTech** (movimiento por vector sobre el mapa táctico, mapas grandes) | 2-3 |
| A7 | **Construcción y catálogo** (diseñador de cazas/naves pequeñas, BV, decenas de diseños de TRO) | 2-3 |
| A8 | Grandes buques: baterías, escala capital, seis arcos, calor neto cero, opcionales (atraque, combustible, escuadrones) | 2-3 |

---

## PARTE 2 · CityTech

### 1. Qué hay hoy
- Edificios con FC y altura (`BLD`), derrumbe con daño a los ocupantes, entrada de mechs/vehículos que resta FC, escombros, daño colateral.
- 9 vehículos terrestres (tanque, aerodeslizador, transportes) con tabla de localización, críticos y daño motriz propios; infantería (pelotones y armadura de combate); radar; torretas fijas (`47-bases.js`); ciudades jugables a pie (`36-ciudad`/`44-ciudad-mapa`), incursiones urbanas, niebla de guerra y unidades ocultas (fase 3b).

### 2. Hallazgo principal
CityTech es el libro que **define el combate urbano**. El juego tiene la estructura (edificios, vehículos, infantería) pero con reglas **simplificadas y a menudo distintas**: los edificios no tienen tirada de pilotaje ni protegen a quien está dentro; **no hay fuego** (humo, viento, incendios de bosques y edificios), ni sótanos, ni emplazamientos construidos dentro de edificios, ni pistas de aterrizaje, ni diseñador de vehículos. Los mechs y reglas generales de CityTech (1986) ya están superados por el Compendium.

### 3. Gap por áreas

#### A. Edificios (alta prioridad) — pp. 27-29
| CityTech | Juego |
|---|---|
| Tipos: ligero FC 15, medio 40, pesado 90, reforzado 120; PM de entrada 2/3/4/5; **modificador de pilotaje 0/+1/+2/+5**; modificador de fuego 0/+1/+2/+3 | ligero 20, pesado 80 (valores propios); sin modificadores |
| Cruzar un muro exige **tirada de pilotaje** (al entrar, al salir y entre hexes del edificio); fallo = daño por el frente igual a FC/10; el edificio recibe tonelaje/10 por muro | solo resta FC; sin tirada ni daño al mech |
| Un mech de tonelaje mayor que el FC cae al entrar o saltar encima (daño de caída según nivel) | colapsa el edificio si pesa más (sin caída del mech) |
| Disparar a un edificio: −4 al impacto; adyacente impacta siempre; misiles desde adyacente impactan | sin −4 especial |
| **Blanco dentro de un edificio**: sin modificador, pero el edificio absorbe FC/10 por atacante antes de dañar al blanco | no absorbe |
| Unidades en **niveles distintos del mismo edificio**: alcance = diferencia de niveles, +3 por no verse, tablas de localización especiales | no existe |
| **Derrumbe**: daño a los ocupantes = FC/10 × niveles; infantería ×3; en planta alta, daño de caída | daño fijo `máx(5, FCmáx/5)` a todos |
| **Infantería dentro de un edificio**: no se le puede disparar directamente; el daño al edificio le pasa 3/4, 1/2, 1/4, 0 según el tipo | sin trato especial |
| Los edificios bloquean LOS; cuentan como una unidad para el apilamiento | parcial |

#### B. Fuego y humo (opcional del libro, alto interés de juego) — pp. 37-38
Fuegos accidentales (despejar un bosque con tirada < 6; tras un disparo fallido 2-3 prende, 11-12 despeja), fuegos intencionados (lanzallamas automático; energía −4 al impacto y 7+; misiles −4 y 9+; MG/AC no), **viento** (dado por partida), **propagación** cada turno (7+ a favor del viento, 9+ a los lados), **calor para mechs** (5 al acabar en fuego, 2 al salir), **humo** (3 hexes a sotavento, +2 a impactar), **incendios urbanos** (según arma y tipo de edificio, −2 FC por turno, propagación que cruza calles). El juego no tiene fuego salvo la lava y los lanzallamas como arma.

#### C. Sótanos, pistas de aterrizaje y emplazamientos — pp. 39-40
- **Sótanos**: 2D6 con 12 resultados (doble sótano, cae 1-2 niveles con daño a piernas, cabeza primero…); solo si el mech pesa más que el FC; vehículos atrapados. No existe.
- **Pistas de aterrizaje**: estructura de hormigón con torres, hangares y emplazamientos reforzados; cráteres de DropShip. No existe (hay bases en `47-bases.js`, sin ese tipo de mapa).
- **Emplazamientos**: cualquier arma en un edificio (ligero a reforzado), con o sin torreta (la torreta tiene blindaje, puede atascarse), munición o fuente de energía, tabla de daño propia. El juego tiene torretas sueltas (TMG, TAC5, TSRM, TLL) sin edificio ni tabla de daño de emplazamiento.
- **Movimiento oculto con disparo a quemarropa**: unidades colocadas en edificios disparan a 1 hex con TN 4 fijo al pasar un enemigo (sin movimiento, terreno ni alcance; sin físicos). La niebla de guerra existe, el disparo a quemarropa no.

#### D. Vehículos — pp. 29-35
- Falta el tipo **con ruedas** (tonelaje máx. 80, no cruza rocoso/escombros/bosque/agua); el aerodeslizador usa **factor de suspensión** (SF) y 1 t de elevación por cada 10 t; límites de tonelaje por tipo.
- **Tabla de críticos de CityTech** (aturdido 2 turnos, arma principal atascada, motor, tripulación muerta, depósito/planta explota): el juego usa una tabla propia de 6 resultados distinta.
- Acciones de movimiento: crucero/flanco; un vehículo no cambia de nivel; **un vehículo puede compartir hex con otra pieza**; tripulación «todo o nada»; no dispara a su mismo hex salvo dentro de un edificio.
- **Diseñador de vehículos**: tonelaje, motor (tabla de cilindrada), control, estructura, blindaje, armas y munición, hoja de registro. El juego tiene un catálogo cerrado y sin taller de vehículos.

#### E. Infantería — pp. 36-37
- Modelo oficial: **pelotón de 28 (a pie/mecanizado) o 21 (salto)** con 5 armamentos (fusil, MG, lanzallamas, láser portátil, SRM); daño máximo por tipo y **tabla de reducción de potencia al perder bajas**; alcances por tabla (fusil 1-3, MG hasta 4, SRM hasta 6); daño en grupos de 5 contra el blanco; **el daño recibido se duplica a cielo abierto**; arco de 360°; 1 PM para entrar/salir de edificios y 1 PM por nivel por escaleras; puede disparar al mismo hex.
- El juego modela bajas por daño/2 (reducido por cobertura) y pelotones de otros tamaños; es un sistema distinto (más cercano al Compendium y a la armadura de combate).

#### F. Resto
Reglas generales de CityTech (iniciativa, calor, munición, físicos, pilotos): ya cubiertas y superadas por las fases 0-8. «Vida en la gran ciudad» (ambientación) alimenta las historias y la ciudad del juego; no es mecánica.

### 4. Plan por fases (CityTech)
| Fase | Contenido | Sesiones |
|---|---|---|
| C1 | **Edificios fieles**: valores de FC 15/40/90/120, tirada de pilotaje con modificadores, daño al mech, tonelaje/10 al edificio, absorción de FC/10, derrumbe por niveles, infantería ×3, infantería protegida y paso de daño 3/4-1/2-1/4-0 | 1-2 |
| C2 | **Fuego y humo**: viento, propagación, incendios de bosque y edificios, calor en fuego, humo +2, armas que inician fuego | 1-2 |
| C3 | **Sótanos, disparo a quemarropa de ocultos, niveles dentro de un edificio** | 1 |
| C4 | **Emplazamientos y pistas de aterrizaje**: emplazamientos con tipo de edificio, torreta/fijo, tabla de daño; mapa de pista de aterrizaje con DropShip | 1-2 |
| C5 | **Vehículos**: tipo con ruedas, SF/aerodeslizador, tabla de críticos de CityTech como alternativa, apilamiento vehículo+pieza, diseñador de vehículos | 2 |
| C6 | **Infantería oficial**: pelotón de 28/21, tabla de reducción, daño duplicado a cielo abierto, dentro de edificios | 1 |

---

## PARTE 3 · Orden recomendado y decisiones

**Orden sugerido (valor/coste):** C1 → A1 → C2 → A2 → A3 → C3 → A4 → C4 → C5 → A5 → C6 → A6 → A7 → A8.
Razón: C1 y A1 corrigen reglas que ya se juegan a diario (edificios y daño aeroespacial); C2 añade un sistema nuevo muy visible; el resto crece desde ahí.

**Riesgos**
- **Equilibrio:** edificios con tirada de pilotaje y absorción de daño cambian las misiones urbanas; el daño aeroespacial más duro (umbral/críticos) puede desequilibrar las misiones de cazas.
- **UI:** el minijuego 2D de cazas no tiene mapa táctico; A5/A6 implican decidir si se mantiene el radar o se pasa al mapa de hexes.
- **Datos:** el OCR de las tablas de AT2 es parcial (tabla de ataque, localización, maniobras); hace falta verificación contra el libro.

**Decisiones pendientes**
1. ¿Mantener el valor propio de FC de edificios (20/40/80/120) o adoptar el de CityTech (15/40/90/120)? (Propuesta: adoptar CityTech y reajustar las misiones.)
2. ¿Aplicar AT2 estricto en el minijuego de cazas, o conservar la versión simplificada como modo «rápido» y añadir el modo fiel?
3. ¿Entra el fuego (C2) como regla siempre activa o con interruptor, como la niebla de guerra?
4. ¿Prioridad: combate urbano (C) o aeroespacial (A) primero?

---
## Estado de implementación
### C1 · Edificios (v172) — HECHO
FC 15/40/90/120 con modificador de pilotaje 0/+1/+2/+5; tirada de pilotaje al entrar, salir y pasar entre hexes de un edificio (fallo = FC/10 de daño por el frente; el edificio recibe tonelaje/10 por muro); el edificio absorbe FC/10 (FC al inicio de la fase) del daño dirigido a quien está dentro; −4 y impacto automático adyacente al disparar a un edificio; derrumbe con daño FC/10 × niveles (infantería ×3); infantería dentro: no se le dispara directamente y recibe 3/4, 1/2, 1/4 o 0 del daño al edificio.
Aplazado: unidades en niveles distintos del mismo edificio (+3 y tablas especiales), caída del mech cuyo peso supera el FC (hoy: derrumbe con daño).

### A1 · Daño y combate aeroespacial (v173) — HECHO
Cazas: cuatro bandas de alcance (6/12/20/25 hexes, +0/+2/+4/+8) con banda máxima por arma; tabla de ataque de AT2 (ángulo de ataque 0/+1/+2, objetivo a velocidad 0 −2, objetivo secundario +1, sobreempuje +2, fuera de control +2, FCS +2 por golpe, sensores +1 por golpe o +5, calor, piloto herido, LB-X −1, pulso −2, láser pesado/MRM +1); localización por 2D6 con tabla de morro/popa/costado (p.17); misiles en grupos de 5; umbral de daño (10 % del blindaje del arco) y críticos con 2D6 ≥ 8 (dos tiradas si supera el umbral y daña el SI); **el SI solo recibe la mitad del exceso**; 11 críticos reales (arma, sensores, disipador, combustible con explosión 10+, aviónica, control con tirada, FCS con destrucción al tercero, tren, tripulación con consciencia y muerte a la sexta herida, motor −2 empuje seguro/+2 calor y destrucción al tercero, bomba).
Pendiente de esta área (pasa a A2/A8): computadora de adquisición de blancos para cazas (no hay equipo en el hangar), tabla de localización de DropShips/WarShips, escala capital, el crítico de «propulsores laterales».
Equilibrio: en 24 misiones con piloto automático (sin maniobrar) el jugador pasa de 16/8 a 9/13 victorias/derrotas porque el combate fiel es más letal; las cifras se reevaluarán tras A2.

### C2 · Fuego, humo y viento (v174) — HECHO
Viento por batalla (dirección registrada en el log); incendios de bosque por lanzallamas que impacta, por disparo fallido con arma incendiaria (2-3 prende, 11-12 despeja) y de edificios por impacto (lanzallamas 4+, energía 7+, misiles de 3+ tubos 9+, más 0/+1/+2/+3 según el edificio); propagación cada turno (7+ a sotavento, 9+ a los lados; no entra en roca/agua); 5 de calor al terminar el turno en un hex en llamas y 2 por hex atravesado o abandonado; humo a 3 hexes a sotavento con +2 a impactar; edificio en llamas −2 FC por turno y derrumbe al agotarse; bosque en llamas dura 3+1D6 turnos y queda despejado (regla de juego, no oficial); dibujo en 2D y 3D; interruptor 🔥 en la barra de unidades; la IA evita ocupar hexes en llamas.
Aplazado: fuego accidental al despejar bosque, propagación entre edificios cruzando calles (+3 por hex de calle), fuego intencionado dirigido a un hex (el juego dispara a unidades), efecto del fuego sobre vehículos e infantería.

### A2 · Movimiento aeroespacial (v175) — HECHO
Observación: el minijuego ya usa el **movimiento avanzado por vectores** de AT2 (rumbo ≠ orientación, giro de 1 lado = 1 de empuje), así que la tabla de coste de giro por velocidad (movimiento básico) no aplica; se mantiene el modelo de vectores.
Nuevo: **tirada de control** (2D6 ≥ pilotaje + heridas + aviónica, +2 en atmósfera, + modificador) para todos los cazas; **alta G** (empuje del turno > SI: control con el exceso como modificador, fallo = −1 SI; empuje > 2 × casillas de piloto libres: tirada de daño al piloto 2+2×heridas+exceso y consciencia); sobreempuje = control +1; fallo = **fuera de control** (no gasta empuje, rumbo fijo, +2 a impactar) y fallo por 5+ = **movimiento aleatorio** (tabla 1D6: giro 2I/1I/0/0/1D/2D); el piloto intenta recuperar el control cada turno; **colisiones accidentales** (cruzar el hex de otra nave estando fuera de control: 10+, daño masa/10 × velocidad neta, 1D6=6 roce, impacto único con destrucción si supera el doble del blindaje); maniobra de **«roll»** (1 de empuje; invierte babor/estribor en arcos y localizaciones; el segundo en el turno exige control).
Aplazado: colisión deliberada (embestida), maniobras especiales (bucle, Immelmann…), efectos de calor sobre el movimiento (A3).

### A3 · Calor aeroespacial (v176) — HECHO
Fase final de cada turno (`atHeatEnd`): motor dañado +2 calor/golpe, disipación y eventos con tirada de evitación contra el umbral más alto alcanzado: apagado (14/18/22/26 → 4+/6+/8+/10+, 30 automático; el reactor se reinicia con tirada al bajar), explosión de munición (19/23/28 → 4+/6+/8+; daño = daño por disparo × munición restante a la SI, vacía el arma, Gauss inmune, tripulación herida), daño al piloto (21/27 → 6+/9+) y movimiento aleatorio por fallo de navegación (5/10/15/20/25 → 5+…10+). La recuperación de control pasa a esta fase. La IA aeroespacial limita su calor neto (~8) salvo un arma. Simplificaciones: TN leídos de una hoja de registro con OCR parcial; CASE no modelado.

### C3 · Sótanos y quemarropa (v177) — HECHO
Sótano: 1/3 de los edificios lo tienen; si un mech más pesado que el FC lo hunde, cae a él (2D6: 2-4 doble daño a las piernas, 5-9 tonelaje/10, 10+ aterriza de pie; después cae al suelo). Disparo a quemarropa: la unidad oculta que ve terminar a un enemigo adyacente dispara una descarga (TN 4 fijo, sin movimiento/terreno/alcance, solo armas de daño directo) antes de revelarse.
Aplazado: niveles distintos dentro del mismo edificio (alcance = diferencia de niveles, +3), sótano doble, vehículos atrapados.

### A4 · Apoyo a tierra (v178) — HECHO (parcial)
Cuatro modos de pasada: ametrallado (3 hexes de la línea de vuelo, g+4), ataque puntual (1 hex, g+3, vuela bajo), bombardeo en picado (1 hex, hasta 2 bombas, g+2; fallo = dispersión 1D6 dirección × ½·1D6 hexes) y bombardeo a nivel (1 bomba por hex de la línea, g+3; fallo = hex vecino). Tipos de bomba: HE (10), racimo (5 al hex y a los 6 contiguos) e incendiaria (5 + fuego, C2). Fuego tierra-aire: cualquier unidad enemiga visible con armas (máx. 6) dispara a su mejor arma al caza, alcance largo +2 por nivel de altitud (1 en strike/picado, 2 en el resto), TN artillero+5. Pasadas máximas = empuje seguro/2 (2-4). Interfaz: selector de modo y de bomba.
Aplazado: línea de ataque en 1-5 hexes, mapa de radar por zonas, bombas guiadas/minas/Arrow IV, vaciado de emergencia, coste de empuje por bombas.

### C4 · Emplazamientos (v179) — HECHO (parcial)
En las bases defendidas ~40 % de las torretas interiores se construyen dentro de un edificio (ligero a reforzado según dificultad): el edificio absorbe FC/10 del daño dirigido a la torreta (C1) y la sepulta si se derrumba.
Aplazado: torretas atascables, emplazamientos con armas de infantería, tabla de daño de emplazamiento propia, mapa de pista de aterrizaje de hormigón con hangares y cráteres de DropShip (la nave ya ocupa una huella en las bases).

### C5 · Vehículos (v180) — HECHO (parcial)
Nuevo tipo con ruedas (Swift Wind, Mula blindada): no cruzan rocoso/escombros/agua, penalizan en bosque y cuestan más en colinas; entran en las fuerzas enemigas de desierto y llanuras árticas. Crítico de CityTech «tripulación aturdida»: no actúa durante 2 turnos (sustituye al de sensores). Modelo 3D de reserva para tipos sin modelo propio.
Aplazado: factor de suspensión del aerodeslizador, apilamiento vehículo + pieza, diseñador de vehículos, tabla completa de críticos de CityTech como alternativa.

### A5 · Atmósfera (v181) — HECHO (parcial)
En misiones con atmósfera (ataque a tierra): rozamiento de −1 de velocidad por turno, a velocidad 0 el caza entra en pérdida y baja un nivel de altitud (3 niveles; a 0 se estrella), volar a ≥3 recupera un nivel, y superar el doble del empuje seguro exige tirada de control. La IA evita quedarse por debajo de velocidad 2. La altitud se muestra en el panel.
Aplazado: interfaz espacio/atmósfera y reentrada, subida/bajada por empuje, velocidad segura por altitud, aterrizaje y despegue.

### Referencia de huellas de DropShips en tierra (aportada por el usuario)
Imágenes en `docs/ref-dropships/huellas-1..3.png` (siluetas sobre malla hexagonal): Seeker/Intruder/Union = círculo (~3,5 hex de diámetro); Excalibur/Fortress/Overlord = elipse mayor; Fury/Condor/Gazelle = flecha/aeroplano; Triumph/Buccaneer = lanzadera alada; Achilles y Vengeance = cohetes alargados; Avenger y Leopard/Leopard CV = formas compactas; Mammoth y Behemoth = círculos muy grandes (Mammoth con 4 patas); Mule = círculo medio; Monarch = gota/cuña. Uso previsto: sustituir la huella circular actual de las bases (`B.dsf`, LEO/UNI/OVL) y los renders 2D/3D por la silueta real de cada clase (pendiente, ligado a A6/A7).

### C6 · Infantería oficial (v182) — HECHO (parcial)
El daño a la infantería a pie se duplica a cielo abierto (claro, carretera, hielo); la armadura de combate no lo sufre y la cobertura de edificio/bosque lo reduce como antes. Los pelotones ya usan el tamaño oficial (28 a pie, 21 con salto).
Aplazado: tabla escalonada de reducción de potencia de fuego, 1 PM por nivel de escalera, apilamiento.

### Manuales aportados para el futuro
- BattleTech Field Manual: ComStar (189 págs., escaneado sin texto; requiere OCR/lectura de imágenes).
- Mercenaries Rulebook (1.ª edición).
Pendiente de estudiar en un gap específico (contratos, pago, reputación, reparaciones, ComStar).

### A6 · Cazas sobre el mapa BattleTech (v183) — HECHO (mínimo)
El apoyo aéreo ya actúa sobre el mapa táctico; se añade la **línea de ataque de 1 a 5 hexes** (ametrallado y bombardeo a nivel) con selector en la interfaz y marcado en el mapa. Un caza todavía no es una unidad que se mueva por el mapa: sigue siendo una pasada por turno.
Aplazado: caza como unidad sobre el mapa con movimiento vectorial, línea de vuelo desde el borde, combate aire-aire abstracto, mapas grandes.

### Manual aportado: Maximum Tech (revisado)
Pendiente de estudio: equipo y armas avanzadas (relevante para A7 y las reglas de tecnología).
