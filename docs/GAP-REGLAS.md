# Estudio de gap de reglas: juego vs. reglas oficiales de BattleTech

Fecha: 2026-12-14 · Base: código v155 (auditoría de `02-reglas-datos`, `05-citytech-datos`, `07`–`12`, catálogo de 737 mechs).
Nota de método: primera versión con conocimiento de Total Warfare; actualizada en 3b con el Compendium y demás libros subidos (OCR).

## 1. Qué hay hoy (resumen)
- 30 armas de mech (láseres SL/ML/LL, PPC, MG, AC/2-5-10-20, LRM5-20, SRM2-6) + Clan (ER láser S/M/L, ER PPC, pulso medio, LRM10-20, Streak SRM2-6, Ultra AC/10, Gauss, LB 10-X) + 4 armas de infantería.
- 737 mechs, 241 Clan, 28 vehículos, 5 pelotones de infantería.
- Calor: generación por movimiento/armas, disipación con doble disipador (`dh`), modificador de calor al impactar, apagado, reinicio, explosión de munición por calor, lava.
- Combate: TN por piloto + movimiento atacante/objetivo (TMM) + alcance + mínimo + bosque/edificios + altura + sensores + actuadores de brazo; cluster de misiles (tabla CL), Streak, Ultra, pulso.
- Cuerpo a cuerpo: puñetazo, patada, carga, DFA, empujón.
- Daño: localización, transferencia, críticos, PSR/caídas, consciencia del piloto, fuego, múltiples objetivos, aéreo, DropShips, WarShips, AeroTech.

## 2. Hallazgo principal
El catálogo (737 mechs) está **aproximado**: `gen-mechs.py` reduce el equipo real a las ~30 armas que existen. Por eso un mech real con ER láser de IS, ATM, Artemis, TAG, C3, MASC, CASE, etc. pierde ese equipo. El cuello de botella es el **modelo de datos de armas/equipo**, no las reglas de tirada.

## 3. Gap por áreas

### A. Armas que faltan (alta prioridad)
| Familia | Falta |
|---|---|
| Láseres IS | ER pequeño/mediano/grande, pulso pequeño/grande, láseres pesados, láser X-Pulse |
| Láseres Clan | pulso pequeño/grande, ER micro, láseres pesados |
| PPC | ER PPC IS, PPC ligero/pesado/«snub-nose», cañón de plasma, rifle de plasma |
| Balísticas | Ultra AC/2-5-20, LB-X 2/5/20 (IS y Clan), AC rotativas RAC/2-5, AC ligeras LAC, Gauss IS, Gauss ligero/pesado, Hyper-Assault Gauss, Clan UAC/2-5-20, Clan MG y variantes ligera/pesada |
| Misiles | MRM 10-40, SRM Clan no-Streak, LRM5 Clan, Streak LRM, ATM 3-12, iATM, MML, cohetes (RL), **Arrow IV** y artillería (Thumper, Sniper, Long Tom) |
| Otros | Lanzallamas, matriz de MG, mortero, NARC/iNARC, TAG |

### B. Equipo electrónico y especial (alta prioridad, pedido por el usuario)
- **Sonda activa Beagle / Bloodhound / Clan Active Probe**: detecta unidades ocultas y anula ECM/stealth a corto alcance (hoy no existe en el código).
- **Sistema de adquisición de blancos (Targeting Computer)**: −1 al impacto con armas dirigidas, permite disparos apuntados (hoy solo hay `aimed` interno).
- **ECM Guardian / Angel**, anti-ECM; bloquea Artemis, NARC, C3, sondas.
- **Artemis IV/V**, Apollo (MRM), NARC, TAG + munición homing, Semi-guided LRM.
- **C3 / C3i / C3 Boosted**: comparte medición de alcance de la lanza.
- **AMS** (sistema antimisiles, láser AMS Clan), **CASE/CASE II**, **MASC/Supercharger**, **Triple Strength Myomer**, **Stealth armor** / Null-Sig / Void-Sig / Chameleon, **Hardened/Reactive/Reflective armor**, **Partial Wing**, **Jump booster**, **Searchlight**, **Probe de campo**, escudos, hacha/espada/martillo/lanza (armas físicas montadas).
- **Munición especial**: Inferno, Dead-Fire, Swarm/Swarm-I, Thunder (minas), Fragmentation, Semiguiada, Narc-capable; AC: perforante, flechette, precision, tracer; LB-X cluster; Gauss prototipo.

### C. Reglas de ataque/objetivo (media-alta)
- Fuego indirecto (LRM con observador, Arrow IV, artillería con corrección de fuego).
- Disparos apuntados/«called shots» (con TC o piloto), parte de cobertura/«hull-down», agua profunda/media, ataque desde la cobertura parcial.
- Interferencia electrónica (EMI) y ECM como mecánica; mapa de detección (sensores, rango de sondas).
- Quirks de los chasis (Total Warfare opcional, TO).
- Reglas de rendición/moral (BV de bando, retirada forzada oficial).
- Iniciativa por turno (ya hay base) y modificador por unidad auxiliar (apoyo C3, comandante táctico).

### D. Calor y construcción (media)
- Heat-sinks: sencillos vs doble IS vs doble Clan (hoy un solo `dh`). Calor externo (clima, fuego). Coolant pods, RISC heat sink.
- Tonelaje y slots: sin validación de construcción (TM): peso, espacio crítico, estructura Endo-Steel/Ferro-Fibrous, motor XL/XXL/Light/Compact/ICE (hoy los críticos del motor son uniformes).
- Mantenimiento: armas dañadas por críticos de arma específica con efectos oficiales (munición, giro del cañón de AC, etc.).

### E. Otras unidades (media)
- Vehículos: reglas de movimiento (motorizado, tracción, flotante), fuego de vehículos, críticos de vehículo (motive, turret lock, comando, cargo), vehículo anfibio.
- Infantería: tipos de armas, cuerpo a cuerpo con armadura de combate (Battle Armor), enjambre (swarm) y descarga (leg attack), granjeros, ataques con pelotón oficial (ya hay base).
- Aeroespacial: cazas básicos ya presentes; faltan conversiones, SI, desplazamiento, tabla de impacto.
- Fortalezas, minas y terreno (edificios CF/altura ya existen; faltan puentes, agua, hielo, depósito de escombros oficial).

## 3b. Fuente de verdad: libros subidos (OCR, 2026-12-14)
Subidos y pasados por OCR (texto en `/tmp/ocr`, regenerable): **BattleTech Compendium: The Rules of Warfare** (reglas base + equipo, pp. 99-123 = construcción y equipo), AeroTech 2 (aeroespacial), BattleSpace (naves), CityTech 1986 (ciudad, infantería, vehículos) y Battle Force 2 (escala de batallón). Consecuencia: el nivel «oficial» de referencia es el del **Compendium** (era 3050 Clan Invasion), no Total Warfare. Plasma, armas ligeras de Gauss, stealth, quirks, etc. no existen en él → se dejan fuera o como fase opcional.

Reglas oficiales concretas (Compendium) para lo pedido:
- **Beagle Active Probe**: IS radio 4 hex, Clan 5 hex. Detecta mechs/vehículos ocultos (no infantería ni bajo el agua) si al final de la fase de movimiento están en radio y con línea de visión. **Solo tiene efecto con las reglas de «unidades ocultas» (Compendium p. 89), que el juego no tiene** → hay que implementarlas primero (emboscadas, unidades apagadas/camufladas). 1.5 t, 2 slots (IS).
- **Targeting Computer (adquisición de blancos)**: solo Clan en el Compendium. −1 a impactar con armas directas (láser, PPC, Gauss, AC); alternativa de disparo apuntado a una localización: +3 al TN, todas las armas a la misma zona (sustituye al −1). 2 t, 7 slots.
- **Arrow IV** (artillería, 15 IS/12 Clan hex... alcance en mapas): misil estándar 20 de daño en el hex y 10 en los adyacentes, con dispersión; **misil guiado** (Homing) necesita observador con TAG a ≤15 hex y LOS, tirada de TAG, luego 2D6≥4: 20 de daño a una localización y 5 al resto del hex; si falla el impacto, 5 al hex. Llega el turno declarado (fuego fuera del mapa). Munición 5/t, 450.000 C-bills.
- Resto de artillería (Thumper 15/5, Sniper 20/10, Long Tom 30/10; 10-20 mapas de alcance), tabla de dispersión y radio de daño, artillería antiaérea (flak).
- **AMS**: 1D6 (IS) o 2D6 (Clan) misiles derribados por salva, consume 2×1D6 munición, una vez por turno, no vale contra Thunder/Swarm, sí contra Narc y Streak.
- **Artemis IV, Narc (+2 a la tabla de misiles, permanente), TAG, ECM Guardian, C3 (5 t maestro / 1 t esclavo), CASE, MASC** (2D6≥3 corre a 2×andar; umbral sube 4, 6, 10, auto; baja 1 por turno sin usar), **Triple-Strength Myomer** (con calor ≥9: +1 MP, ×2 daño físico, ignora −1 MP del calor 5), **Inferno, LB-X cluster, Ultra (doble disparo, atasco), Thunder/Swarm LRM, hacha, MG ligeras, minas** (convencionales, detonación remota, vibrabombas), **noche, posiciones mejoradas, mapas submarinos/torpedos, hostile environments, reparación y rescate, lifting**.

Discrepancias ya detectadas en datos existentes (verificar tras OCR, pueden ser errores de lectura):
- Clan pulso medio: Compendium 1-4/5-8/9-12 (aprox. 4/8/12), el juego usa [2,4,6].
- Clan Streak SRM: 1-4/5-8/9-12 ([4,8,12]), el juego usa [3,6,9].
- IS ER PPC y láser ER: alcances 7/14/23 y 7/14/19, sin mínimo en el Compendium.
- Pulso IS: grande 3/7/10 (daño 9), mediano 2/4/6 (daño 6). Revisar los 30 valores contra las tablas pp. 105-106 en la Fase 0.

## 3c. Estado de implementación
- Fase 0 (v156): hecha. Valores del Compendium, tabla EQ, CASE funcional, taller con motor XL, endo-acero y ranuras.
- Fase 1 (v157): hecha. ~45 armas nuevas (Total Warfare + Compendium), tabla de clúster completa, catálogo regenerado con equipo real y `eq`. Pendientes de esta fase: RAC y MML reales, plasma, cohetes y armas de un solo disparo, munición especial (Inferno, Thunder, Swarm, perforante) y elección de munición LB-X por el jugador.
- Fase 2: siguiente (electrónica: Beagle y unidades ocultas, ECM, TAG, Artemis, Narc, AMS, C3, adquisición de blancos).

## 4. Plan por fases

**Fase 0 · Contrato de datos (1 sesión)**
- Reestructurar `WPN` con campos: `rangeBands`, `ammo`, `minRange`, `cluster`, `heat`, `critSlots`, `tech`(IS/Clan/Mixed), `flags` (indirect, tag-able, artemis-able, ams-able…).
- Añadir tabla `EQ` para equipo no-arma (Beagle, ECM, TC, AMS, MASC, C3, TSM, CASE…).
- Mantener compatibilidad con los 737 mechs actuales; test que verifica integridad (`tests/smoke.js`).

**Fase 1 · Armas faltantes (1–2 sesiones)**
- Todos los láseres/PPC/balísticas/misiles de la tabla A con sus reglas reales.
- Ultra/RAC/LB-X (cluster y munición), Streak LRM/ATM/MML, cohetes. Daño y calor oficiales.
- Actualizar `gen-mechs.py` para mapear el equipo real de cada mech a las nuevas armas.

**Fase 2 · Electrónica y detección (2 sesiones)**
- Beagle/Bloodhound, TAG, ECM/ECCM, TC, Artemis IV/V, NARC, C3/C3i, AMS, CASE.
- Detección/sensores por hex + alcance de sonda + ocultamiento.

**Fase 3 · Fuego indirecto y artillería (1–2 sesiones)**
- LRM indirecto con observador; Arrow IV (Homing/ADA/Smoke/Illum/Mines), Thumper/Sniper/Long Tom con desvío.
- Apoyo de artillería en el combate y en misiones (ya existe apoyo aéreo).

**Fase 4 · Movimiento y mejoras de mecha (1 sesión)**
- MASC, TSM, Triple-Strength, jump boosters, Partial Wing, armas físicas montadas.
- Armadura especial (stealth, reactiva, reflectiva, ferro-lamellor).

**Fase 5 · Reglas de objetivo y terreno (1–2 sesiones)**
- Called shots, hull-down, cobertura parcial, agua media/profunda, minas, fuego/humo.
- Quirks opcionales.

**Fase 6 · Vehículos, infantería y Battle Armor oficiales (2 sesiones)**
- Críticos de vehículo (motive, torreta), movimiento por tipo, infantería con cuerpo a cuerpo, Battle Armor (swarm/leg attack).

**Fase 7 · Auditoría final (1 sesión)**
- Tablas de BV, verificación cruzada con MegaMek, balance, i18n, README, tests.

## 5. Riesgos
- **Desequilibrio**: nuevas armas y electrónica cambian la fuerza de los mechs existentes → hay que recalibrar BV/precios y el "equilibrio de fuerzas" (jugador prevalece).
- **IA**: la IA (`10-ia.js`) debe aprender a usar ECM, indirecto, TC; si no, será trivial.
- **Rendimiento**: sensores/detección por hex en mapas grandes.
- **i18n**: cada arma/equipo requiere es/en/de.
- **Datos**: la exactitud depende de la fuente; conviene validar contra MegaMek en vez de memoria.

## 6. Decisiones pendientes del usuario
1. (Resuelto: se han subido Compendium, AeroTech 2, BattleSpace, CityTech y Battle Force 2; el estándar es el Compendium.)
2. Orden de prioridad de las fases (propuesta: 0 → 1 → 2 → 3).
3. ¿Quirks y construcción por slots/tonelaje (Fase 0/5/7) entran en alcance, o solo reglas de juego?
4. ¿Nivel de fidelidad: reglas estándar (Total Warfare) o también avanzadas/opcionales (Tactical Operations)?

### 3d. Estado Fase 2 (v158)
Hecho: Beagle (definido), ECM (burbuja 6 hex: anula Artemis/Narc/sonda), TAG (LRM semiguiado), Artemis IV, Narc, AMS (−2 clúster, 1 munición/turno), C3 maestro/esclavo (alcance por el miembro más cercano), computadora de adquisición de blancos (−1 fuego directo).
Pendiente (pasa a Fase 3/5): unidades ocultas + detección con sonda activa (Cat and Mouse, TW p.259).

## 7. Nueva fase: niebla de guerra y unidades ocultas (añadida 2026-12-14)
Alcance (Compendium p.89 + Total Warfare "Cat and Mouse" p.259):
- **Niebla de guerra:** el jugador solo ve enemigos detectados (línea de visión + alcance de sensores del mapa/iluminación); los avistados quedan como "último contacto conocido". La IA actúa con la misma información.
- **Unidades ocultas:** emboscadas, unidades apagadas o camufladas empiezan ocultas; se revelan al moverse/disparar, al terminar un enemigo adyacente o al entrar en su hex, o por sonda activa.
- **Sondas activas (Beagle/Bloodhound/Clan):** radio 4 (IS) / 5 (Clan) con LOS; bloqueadas por burbuja ECM enemiga. Hoy definida pero sin efecto.
- **Dependencias:** dibujo 2D y 3D (ocultar), selección de objetivo, IA, Fase 3 (el observador del fuego indirecto necesita LOS/detección), ECM.
- **Orden propuesto:** Fase 3 → Fase 3b (niebla de guerra + ocultas) → Fase 4 ...

### 3e. Estado Fase 3 (v159)
Hecho: Arrow IV (IS/Clan, con misil guiado si TAG designó al blanco), Thumper, Sniper, Long Tom como armas montadas (daño en el hex y adyacentes, TN base 9, dispersión 1D6 dirección/1D6 hexes, daño a cualquier unidad incluida la propia); fuego indirecto de LRM con observador aliado (+1; sin penalización si el blanco está marcado por TAG); catálogo con artillería real.
Pendiente: artillería fuera del mapa (apoyo del jugador desde la órbita/base), corrección de fuego, munición Smoke/Illum/Mines/Flak, Arrow IV ADA. Siguiente: Fase 3b (niebla de guerra y unidades ocultas).

### 3f. Estado Fase 3b (v160)
Hecho: niebla de guerra (el jugador solo ve enemigos con línea de visión dentro de 20 hex o detectados por sonda; "?" en la última posición conocida; botón ☁ para activarla/desactivarla); unidades ocultas en emboscadas (≈50% del enemigo; se revelan al abrir fuego, al saltar la emboscada con un enemigo a ≤8 hex, si terminas adyacente o por sonda activa); sonda activa Beagle (radio 4 IS / 5 Clan, con LOS, bloqueada por ECM enemigo); no se puede apuntar a lo no detectado.
Pendiente: alcance de sensores por clima/noche, unidades apagadas/camufladas fuera de las emboscadas, niebla también para la IA enemiga, indicador de detección en el registro.

### 3g. Estado Fase 4 (v161)
Hecho: MASC (correr a 2× ODs, activable antes de mover, tirada al terminar con umbral 3/4/6/10/auto, baja 1 por turno sin usar; si falla, daño a las piernas y tirada de pilotaje; la IA lo usa lejos del enemigo), Miómero de triple fuerza (calor ≥9: +1 OD ignorando el −1 de calor, daño físico ×2), hacha (ceil(t/5) con tabla de puñetazo, −1 al impacto, ocupa un brazo; valor del modificador de memoria, verificar), catálogo con MASC/TSM/hacha reales.
Pendiente: impulsores de salto, armadura especial (stealth, reactiva, reflectiva, ferro-lamellor: fuera del Compendium, postergada), TSM en cargas/DFA, MASC en vehículos.

### 3h. Estado Fase 5 (v162)
Hecho: disparo apuntado con computadora de adquisición de blancos (+3 en lugar del −1; 2D6 de 6 a 8 alcanzan la zona elegida; botón en el panel de fuego); cobertura parcial (+1 al impacto y los impactos en piernas se pierden cuando el hex anterior al objetivo es 1 nivel más alto).
Pendiente (aplazado): agua media/profunda, minas, mech agachado (hull-down), quirks.

### 3i. Estado Fase 6 (v163)
Hecho: ataques de infantería anti-mech y armadura de combate (Elementales y pelotones motorizados/de salto): ataque a las piernas (TN por tropas activas, 4 de daño y críticos) y enjambre (se agarra, ataca automáticamente cada fase de fuego con la tabla de localización de enjambre; el mech se sacude con sus brazos +4, falla = se golpea; al caer la suelta con 11 de daño). La IA los usa. Adaptación: se declaran desde un hex adyacente en lugar del mismo hex. TN de enjambre aproximados (OCR ilegible): 7 / 10.
Revisado y sin cambios: críticos y daño motriz de vehículos (ya siguen la tabla de CityTech).
Pendiente: apilamiento real, agitarse al saltar, agua profunda y fuego contra enjambradores.

### 3j. Estado Fase 7 (v164): auditoría final
- Integridad: 738 mechs sin referencias rotas a armas, munición ni equipo; los 738 generan su plantilla de críticos; 318 mechs con armas nuevas pasan 4 rondas de fuego sin errores.
- Simulación IA contra IA (60 batallas con mechs aleatorios del catálogo, incursión/emboscada/defensa, IS y Clan, tres dificultades): 0 excepciones; resultados 32 victorias / 15 derrotas / 13 empates a 30 turnos, frente a 36 / 12 / 12 con la versión anterior a las fases (sin regresión de equilibrio; los empates son mechs sin armas útiles o con un superviviente por bando que no se alcanza, comportamiento ya existente).
- Traducciones: todo nombre de arma y equipo tiene entrada en inglés y alemán; textos nuevos de reglas traducidos.
- Pruebas: 584 pruebas automáticas.
Pendientes conocidos (fuera de las fases hechas): agua media/profunda, minas, mech agachado (hull-down), quirks, impulsores de salto, armadura especial, artillería fuera del mapa y munición especial (Inferno, Thunder, Swarm, Smoke), RAC/MML/plasma reales, niebla de guerra para la IA, apilamiento real de infantería sobre mechs, BV oficial.

## 8. Ronda de mejoras (armas, artillería/equipo, terreno, IA)
### 8a. Armas (v165)
Hecho: AC rotativas RAC/2 y RAC/5 (4 disparos de clúster por salva, atasco con 2 natural), MML 3/5/7/9 reales (modo SRM a ≤6 hex, LRM a ≥7 con la misma munición), rifle de plasma (+1D6 de calor al blanco), SRM Inferno 2/4/6 (+2 de calor por misil, máx. 15); catálogo regenerado (RAC, MML y plasma reales).
Pendiente: cañón de plasma Clan, Inferno como munición elegible en lanzadores normales, tasa de fuego RAC elegible.

### 8b. Artillería de apoyo (v166)
Hecho: artillería fuera del mapa contratable en el despliegue (Thumper 5/2, Sniper 10/6, Arrow IV 20/10, Long Tom 20/10; 8-30 mil C por salva), una salva por turno de fuego sobre un hexágono con observador con línea de visión; TN 9 + habilidad del observador, dispersión 1D6/1D6, tras acertar las salvas al mismo hex aciertan siempre y cada fallo da −1; fuego amigo posible; coste descontado al terminar la misión.
Aplazado: impulsores de salto y armadura especial (fuera del Compendium), humo/iluminación/minas como munición de artillería.

### 8c. Terreno (v167)
Hecho: campos de minas convencionales ocultos (Compendium: 2D6≥7 al entrar, 6 de daño por el frente, tabla de patada en mechs; se descubren al pisarlos y siguen activos; aparecen en el 40 % de incursiones, emboscadas y defensas; la IA enemiga los evita); agua profunda (hexágonos rodeados de agua): +1 coste para mechs, prohibida a vehículos no flotantes e infantería, cobertura parcial (+1, impactos en piernas perdidos), sin armas de piernas, enfría 3/turno (agua normal: 1; reglas de juego, no oficiales). Dibujado en el mapa 2D (azul oscuro y ✕ rojas).
Aplazado: mech agachado (hull-down), minas telecomandadas y vibratorias, limpieza de minas, mina en el mapa 3D, agua profunda en el 3D.

### 8d. IA enemiga (tanda 4) — HECHO (v168)
- Disparos apuntados: la IA con computadora de adquisición de blancos y ≥2 armas de fuego directo apunta a la localización casi destruida del blanco (cabeza, torso central o miembro).
- TAG: las unidades con TAG marcan blanco aunque no disparen, siguiendo al objetivo de los LRM aliados.
- Artillería enemiga fuera del mapa (`B.eart`, dificultad ≥1, probabilidad 20/40/55 %): 3–5 salvas de THUMP/SNIP/ARIV/LTOM desde el turno 3, solo si una unidad enemiga ve a un jugador sin enemigos adyacentes; con dispersión y daño de área.
- Ya existentes: niebla de guerra para la IA (necesita LOS; emboscadores ocultos esperan), evitar minas, uso de MASC.
- Simulación IA-vs-IA (40 batallas): 27 victorias / 8 derrotas / 5 tiempo, 0 excepciones.

### 8e. Pendientes (v171)
Hecho: **agachado (hull-down)** (botón en movimiento, solo sin moverse en hex de nivel ≥1: piernas cubiertas, +1 al impacto, sus armas de piernas no disparan; moverse o caer lo anula); **minas telecomandadas** (el enemigo las detona al entrar un jugador: 10 de daño en grupos de 5, se agotan) y **vibrominas** (ajuste 20-90 t, se disparan si la masa ≥ ajuste entra en el hex o en uno adyacente; daño ajuste/5 en grupos de 5; se agotan) — valores de juego, no oficiales; el bando enemigo no las dispara; **impulsor de salto** (+2 PM de salto, 10 % del tonelaje, 2 ranuras, solo piernas, en el taller); **minas conocidas y agua profunda en el 3D**; traducciones de la artillería enemiga.
Resuelto por diseño: Inferno ya es un lanzador elegible en el taller (INF2/4/6).
Descartado/aplazado (fuera del Compendium o coste alto): armadura especial (stealth, reactiva, reflectiva, ferro-lamellor), cañón de plasma Clan, tasa de fuego RAC elegible, BV oficial, quirks, apilamiento real de infantería sobre mechs (implica rehacer la ocupación de hex), limpieza de minas.
