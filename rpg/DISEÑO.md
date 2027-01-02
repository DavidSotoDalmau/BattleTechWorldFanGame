# RPG · Diseño (v0)

Juego 3D en primera persona, centrado en **el personaje**. Sin unidades, sin campaña táctica: ciudades enteras jugables (generadas por `worldgen`), con misiones y encuentros hostiles y amistosos. **Las habilidades sirven para interactuar con el mundo**, no son solo números de combate.

## 1. Pilares
1. **Personaje primero**: atributos + habilidades + nivel deciden qué puertas se abren (literal). Todo encuentro debe tener al menos dos soluciones (pelear, sigilo, informática, persuasión...).
2. **Vida propia para todos**: el jugador y cada enemigo tienen su vida, armadura y daño. **A más nivel, más cuesta matarlo** (y más pega).
3. **El mundo existe sin ti**: guardias con rutinas, alarmas que los movilizan, civiles que huyen, facciones con identidad (worldgen).
4. **Se reutiliza worldgen** (ciudad, interiores, modo FPS `Play`, combate a pie, tiendas/dependientes, órbita y viaje por el planeta). Este proyecto añade solo la capa RPG (`rpg/src`).

## 2. Personaje
- **Atributos (1-10, base 4):** Fuerza, Destreza, Constitución, Intelecto, Percepción, Carisma.
- **Habilidades (rango 0-10):** Informática (INT), Sigilo (DES), Cerrajería (DES), Armas de fuego (DES), Cuerpo a cuerpo (FUE), Persuasión (CAR), Mecánica (INT), Medicina (INT).
- **Tirada:** `d20 + atributo + rango (+ bonos)` contra una **dificultad (CD)**. 20 natural = éxito, 1 = fallo (doble penalización en terminales). El juego muestra el **% de éxito** antes de intentarlo.
- **Vida:** `40 + 6·CON + 8·(nivel-1)`. Regenera despacio fuera de combate; botiquines (Medicina los mejora).
- **Nivel (1-30):** XP para pasar del nivel L al L+1 = `100·L^1.6`. Cada nivel: +2 puntos de habilidad; cada nivel par: +1 de atributo. Subir de nivel cura.
- **Clases iniciales** (solo reparten puntos, no limitan): Hacker, Infiltrado, Soldado, Negociador.

## 3. Habilidad = verbo del mundo
| Habilidad | Qué hace en el mundo |
|---|---|
| Informática | **Terminales**: abrir puertas, leer correos y pistas, apagar cámaras y torretas, vaciar cuentas. |
| Sigilo | **Medidor de detección** de cada guardia; ataque por la espalda (×3 + rango/2). |
| Cerrajería | Puertas y cajas con llave en interiores. |
| Armas de fuego | +6 % de daño por rango, menos dispersión. |
| Cuerpo a cuerpo | +6 % de daño en melé; derribar puertas débiles. |
| Persuasión | Diálogos con PNJ: evitar un combate, rebajar precios, sacar información. |
| Mecánica | Arrancar coches sin llave (ya enlazado con `play.skill`) y reparar. |
| Medicina | Botiquines más potentes; curar aliados. |

## 4. Combate y escalado por nivel
- Enemigo nivel L: **vida** `base·(1+0,35·(L-1))`; **armadura** 2,5 % por nivel (tope 60 %); **daño** `base·(1+0,10·(L-1))`; puntería `+3 %` por nivel de ventaja sobre el jugador.
- Daño del jugador: `arma · (1+0,06·rango) · (1-armadura) · penalización` donde la penalización es hasta −25 % contra enemigos mucho más fuertes. Cabeza ×2, crítico ×1,5.
- Ejemplo (fusil 18 de daño, sin habilidad): soldado nv 1 = 7 disparos; nv 10 = 44; nv 20 = 132 → **un nv 20 no se mata a tiros con un personaje bajo: hay que esquivarlo, hackearlo o dejarlo en paz**.
- Daño recibido: `base·(1+0,10·(L-1))`, reducido por chaleco (hasta 50 %) y Constitución (hasta 30 %).
- **XP** por muerte: base×(1+0,25·L) con bonus si el enemigo es más fuerte y casi nada si es mucho más débil (no se farmea basura). Hackear y completar misiones también da XP.
- **Etiqueta de amenaza** sobre cada enemigo: nivel, barra de vida y color (trivial / fácil / igual / peligroso / mortal).
- **Nivel de zona:** `1 + distancia al punto de partida / 28 m`, ±1,5 de ruido. Núcleos de facción y complejos militares suben el nivel.

## 5. Sigilo y detección
- Cada guardia tiene un **medidor 0-1** (inocente → sospecha → alerta). Se llena a `visibilidad × cono × cercanía`; baja solo si no te ve.
- **Visibilidad:** quieto 0,35 / andando 0,7 / corriendo 1,2; agachado ×0,5; luz (noche hasta ×0,35); cubierto ×0,4; cada punto de DES+rango por encima de 4 resta 5 % (tope 55 %).
- **Cono:** frontal 100 %, periferia 45 %, lateral trasero 12 %, espalda 3 %. Las paredes bloquean la vista (raycast de worldgen).
- **Ruido:** un disparo sin silenciador deja en sospecha (medidor .65) a todos en 38 m. Cámaras apagadas → la vista del guardia baja un 40 %.
- Alerta = el guardia entra en su IA de combate (`enemies.js`).

## 6. Terminales
- Tipos: **Control de acceso** (puerta), **Correo** (pistas), **Consola de seguridad** (cámaras, torretas, puertas), **Cuenta corporativa** (dinero). Nivel de seguridad 1-10: **CD = 7 + 1,5·seguridad**.
- 3 intentos; cada fallo cuenta, una pifia (1 natural) cuenta doble. **Tres fallos = ALARMA** (todos los guardias en alerta) y bloqueo de 30 s.
- Éxito da XP (15 + 5·seguridad). Un hacker de nivel bajo abre seguridad 1-3; para seguridad 8+ hace falta rango alto, equipo o suerte.

## 7. Misiones y encuentros (diseño; siguiente fase)
- **Hilos de misión** con dos o tres vías: ejemplo *"Copiar datos del edificio X"*: (a) hackear la puerta, (b) pasar en sigilo por la azotea (ya existe la infiltración aérea de `missions.js`), (c) entrar a tiros, (d) persuadir al recepcionista.
- **Encuentros hostiles:** patrullas de pandilleros/pistoleros/soldados por distrito (nivel de zona), emboscadas en callejones, control militar en puentes.
- **Encuentros amistosos:** comerciantes y dependientes (los `shops` con mostrador de worldgen), informantes que piden Persuasión, heridos que piden Medicina, mecánicos que pagan por chatarra.
- **Reputación por facción** (ciudad del planeta): matar a su policía baja la reputación y sube el nivel de las patrullas.
- **Bucle:** ciudad → encargo (tablón / PNJ) → vía elegida por habilidades → XP y C-bills → mejor equipo / más puntos → ciudades más peligrosas (órbita y viaje por el planeta ya existen).

## 8. Esqueleto jugable de esta fase (v0)
Implementado y probado (`rpg/tests`, 23 tests):
- Ficha (Tab): atributos, habilidades (con su `uso`), puntos por gastar, XP y nivel.
- Vida del jugador enlazada al motor FPS (`foot.hp/maxHp`), daño recibido escalado.
- 8 guardias con **nivel** (vida/armadura/daño escalados, etiqueta de amenaza).
- **Sigilo:** los guardias empiezan sin verte; medidor visible (❓/❗); agacharse (Ctrl/C), luz y Sigilo cuentan; los disparos hacen ruido.
- **Informática:** 3 terminales en la calle (correo, seguridad, banco) con %, intentos, bloqueo y alarma.
- **Mecánica** ligada al robo de coches (`play.skill`).
- XP, subida de nivel, curación y sincronización de vida.

## 8b. Botín, tienda y combate interior (v0.2)
- **Botín (`loot.js`):** cada enemigo lleva su botín (C-bills por nivel, botiquines, munición, chalecos, armas, decks, trajes, ganzúas; lo raro exige nivel). El cadáver **se queda hasta registrarlo** (E). **Registrar a fondo** = tirada de Percepción (CD 9 + 0,6·nivel): +50 % de C-bills y una segunda tirada de objetos. Un arma repetida se convierte en dinero.
- **Armero (`items.js`):** puesto junto al punto de partida (E). Compra/venta (venta al 40 %), nivel mínimo por objeto, **descuento por Persuasión** (2 % por punto sobre 4, tope 30 %).
- **Equipo:** chalecos (−15/−30/−45 % de daño), decks de intrusión (+2/+4 Informática), trajes de sigilo (+2/+4 Sigilo), ganzúas (+2 Cerrajería). Armas de la tienda: escopeta, fusil, katana. **Q = botiquín** (40 de vida +8 % por rango de Medicina).
- **Combate en interiores (`interiorPlay.js`):** al entrar en un edificio *hostil* (almacén, fábrica, búnker, hangar, centro de investigación, terminal…) aparecen 1-5 guardias (1 por ~150 m² de planta) en salas lejos de la entrada, con nivel de zona +1. Paredes y muebles altos tapan vista y tiros; IA de worldgen con colisión de muros, sigilo igual que fuera (ruido de disparo a 30 m) y botín. Clic = disparo/golpe, R recarga, 1-5 arma. Morir dentro te saca del edificio y reaparece como fuera.

- **Guardado (`save.js`):** personaje, equipo, armas, terminales abiertos, facción y semilla en `localStorage` (al cambiar algo y cada 20 s). "Continuar" en el menú; "Borrar partida guardada". Los guardias de interior mueven piernas y brazos al andar.

## 8c. Toda la ciudad (v0.3)
- El modo jugable ya no es el trozo de 300×300 m: se juega en **toda la ciudad** (pequeña 900 m, mediana 1300 m o grande 1800 m).
- **Niveles por distrito (`cityPlan.js`):** base del tipo (residencial bajo 1, residencial alto 2, comercial/cultural 2, histórico 3, industrial 4, espaciopuerto 5, gobierno 6, militar 8) **+ hasta 4 con la distancia al punto de partida**. Los distritos más duros tienen más guardias, más soldados y grupos de 2.
- **Puestos de guardia** repartidos por todos los distritos (decenas); aparecen al acercarte (< 130 m) y se retiran si siguen tranquilos a > 210 m; los muertos no vuelven. Máximo 45 vivos a la vez.
- **Terminales** por distrito según su tipo (gobierno: seguridad/correo/banco; industrial: puerta/seguridad; comercial: banco; militar: seguridad) con seguridad según el nivel de la zona; **armeros** en comercial y espaciopuerto (+ uno junto al inicio).
- **Mapa (M):** distritos coloreados por amenaza respecto a tu nivel, armeros ($), terminales y tu posición. El HUD muestra la zona y su nivel. Los guardias de los interiores heredan el nivel de su distrito (+1).

## 9. Pendiente
Misiones de varias vías con tablón, diálogos (Persuasión), cerrajería en interiores, equipo en las tiendas de los edificios (dependientes de worldgen), guardias que patrullan dentro, reputación, PNJ amistosos, persecución entre distritos, dificultad de zonas por facción. **Sin verificar visualmente** (regla del proyecto: sin capturas).
