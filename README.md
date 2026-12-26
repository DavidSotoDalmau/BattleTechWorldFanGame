# BattleTech FASA — campaña mercenaria en el navegador

Juego de un solo archivo (`index.html`), sin instalación ni dependencias.

## Ejecutar en local
**Opción 1 (la más simple):** haz doble clic en `index.html`. Funciona offline; solo la tipografía usa Google Fonts si hay internet (si no, usa una fuente del sistema).

**Opción 2 (servidor local, recomendado para móvil/LAN):**
- Windows: doble clic en `iniciar.bat`
- macOS/Linux: `./iniciar.sh`
Abre luego http://localhost:8000. Desde el móvil, en la misma wifi: `http://IP-DE-TU-PC:8000`.

Requiere Python 3 solo para la opción 2.

## Incursiones en la ciudad
Con cierta probabilidad (unos pocos % por día en planetas habitados) la ciudad donde estás sufre una incursión pirata o una ofensiva de otra Casa. Cruzas a pie un mapa urbano aleatorio, esquivando patrullas (combate a pie por turnos), hasta uno de tres puntos: el hangar (pilotas tus mechs), tu DropShip (despliegas tu lanza) o el centro de control (despliegas tu apoyo CityTech). Alguna calle puede estar cortada; siempre hay ruta a al menos dos de los tres.

## AeroTech (cazas aeroespaciales)
Compra cazas en la pestaña Mercado (hasta las bahías de cazas de tu DropShip) y vuela misiones desde Contratos: patrulla de superioridad aérea, escolta de convoy, interdicción de DropShip y ataque a tierra con bombas. Movimiento vectorial por turnos (velocidad, empuje, sobreempuje, combustible), arcos de fuego, calor y daños críticos. Los pilotos mejoran y los cazas se reparan en el hangar.

## WarShips (3050+)
Desde el año 3050 el **Astillero** (pestaña Mercado) vende WarShips —corbeta Fox, destructor Lola III y crucero Avalon— y, tras derrotar buques enemigos, puede ofrecerte su **casco capturado** (también Clan: Whirlwind, Aegis) a precio reducido. Solo puedes tener uno. En Contratos aparecen las **operaciones navales** (escolta de convoy, interceptar flotilla, ruptura de bloqueo Clan), que se juegan con el motor de BattleSpace pilotando tu WarShip; si es destruido, lo pierdes. Además escolta tu nave en las emboscadas piratas como aliado controlado por la IA. Las estadísticas son simplificadas.

## Escenarios y biomas
Las misiones en campo abierto usan un bioma según el planeta (con una variante secundaria): llanuras, desierto, tundra, campo volcánico, pantano y tierras altas. Terreno nuevo: colinas (nivel 1) y montañas (nivel 2) que bloquean la visión y dan ventaja de altura, ríos de lava (+5 de calor por turno), hielo (tirada de pilotaje al correr), pantano y terreno blando (frenan a los vehículos) y poblados con edificios y carretera. El calor ambiental cambia la disipación.

## Pruebas de habilidad en misiones
Antes de cada combate, tu mejor Percepción hace un reconocimiento (±iniciativa en el primer turno) y, en biomas hostiles o misiones de Supervivencia, tu mejor Supervivencia protege a la compañía del calor o del terreno. Tras ganar, tu mejor Técnico puede hacer reparaciones de campaña y subir la probabilidad de recuperar mechs. Misiones nuevas: Supervivencia y Recuperación tecnológica. Cada prueba da experiencia al personaje, y el informe de misión muestra la XP ganada.

## Rescate y almacén
Tras una victoria, cada mech enemigo abatido con el torso central y la cabeza enteros puede recuperarse: si conserva al menos el 60 % de estructura pasa a tu hangar; si no, va como chasis al almacén. El resto aporta piezas (blindaje, estructura, secciones de chasis, armas y componentes). El almacén tiene capacidad según las bahías de tu DropShip (lo que no cabe se vende al 40 %). Las reparaciones usan primero las piezas guardadas. Los vehículos enemigos se capturan (si conservan la mitad del blindaje y tienes sitio) o aportan piezas; la infantería abatida deja equipo que abarata reponer tus bajas; y tus propios mechs destruidos pueden dejar chasis o piezas. Las piezas también rebajan la fabricación en el Taller. Los chasis se restauran (5 % del precio), se fusionan (dos del mismo modelo dan uno mejor) o se desguazan.

## Aspecto
Todo el apartado gráfico es procedural (sin imágenes externas): losetas texturizadas para cada terreno (césped, bosques, rocas, agua, asfalto, solares), ciudad de las incursiones, fondo de nebulosa con rejilla holográfica en el espacio, siluetas de naves y **retratos SVG generados a partir del nombre** (cada persona siempre tiene la misma cara; el casco neuronal, las vendas y las cicatrices cambian de una a otra). El código está en `src/js/ui/19-gfx.js`.

## Idiomas
Español, English y Deutsch. Cambia con el botón ES/EN/DE de la barra superior, en la pestaña «Más» o en la pantalla de inicio. La elección se recuerda. El idioma por defecto sigue al del navegador.

## Partidas
Se guardan en el `localStorage` del navegador (clave `bt_fasa_campaign_v1`). Van ligadas al origen (`file://` y `localhost:8000` son almacenes distintos) y se pierden si borras los datos del sitio. Usa siempre la misma forma de abrirlo.

## Dónde publicarlo gratis
GitHub Pages, Cloudflare Pages, Netlify, itch.io (HTML5), GitLab Pages: sube `index.html` tal cual.

## Licencias y créditos
Los datos de sistemas estelares proceden de MegaMek Data © The MegaMek Team (CC BY-NC-SA 4.0, adaptados): uso **no comercial** y las adaptaciones se comparten con la misma licencia. Naves: BattleTechWiki (Sarna.net). BattleTech es marca de sus propietarios; proyecto de fans sin afiliación ni ánimo de lucro. No lo vendas ni lo monetices.

## Desarrollo / arquitectura

El juego se distribuye como **un único `index.html`**, pero se desarrolla en `src/`:

```
src/index.template.html   esqueleto (head, body, huecos {{CSS}} {{JS_CORE}} …)
src/css/main.css          estilos
src/data/*.json           diccionario i18n (ES/EN/DE) y datos de sistemas estelares
src/js/core/*.js          reglas, datos, IA, resolución, campaña, MechWarrior  (script 1)
src/js/ui/*.js            interfaz y módulos: hub, taller, mapa, BattleSpace,
                          trabajos locales, mapa de ciudad, CityTech, AeroTech, incursiones, motor i18n (script 2)
src/manifest.json         orden de carga de los ficheros JS
tools/build.js            une todo en index.html (sin dependencias)
tests/                    pruebas de humo con jsdom
```

Comandos: `node tools/build.js` (o `npm run build`) genera `index.html`; `npm install && npm test` construye y ejecuta las pruebas.

Son *scripts clásicos concatenados* (no módulos ES): comparten ámbito global, así que el orden de `manifest.json` importa (el motor i18n va siempre el último).

Los módulos se enganchan al núcleo con `HOOK` (`src/js/core/01-utils.js`) en lugar de reasignar funciones:
`HOOK.on('days', n=>…)`, `'hub:before'`, `'hub:after'`, `'view:company|contracts|market'` (filtran el HTML),
`'fc:finish'` y `'battle:result'` (pueden interceptar devolviendo `true`).

## Ciudad y trabajos locales (novedades)

- **Salir a la ciudad** abre un mapa del distrito con ~15 lugares (cafetería, discoteca, bar de copas, casino, callejón del mercado negro, chatarrería, armería…). Un día fuera da 3 franjas (mañana, tarde, noche); algunos sitios solo abren a ciertas horas y cada visita lanza un evento propio con tiradas de habilidad.
- Los eventos pueden dar rumores, reclutas, piezas, equipo y **trabajos especiales** que se añaden al tablón.
- Nuevos trabajos a pie: **Infiltración y robo de datos**, **Sabotaje** (ambos con sigilo: guardias dormidos, detección por tirada de Sigilo, ruido, alarma y refuerzos; +25 % si no saltas la alarma) y **Defensa de instalación** (9 rondas de oleadas).
- Nueva habilidad **Sigilo** (DES).

## Combate de mechs en 3D

- La batalla usa **three.js** (incluido en el propio HTML, `src/vendor/three.min.js`, licencia MIT) con terreno en relieve por altura, bosques, rocas, lava, agua y edificios con ventanas, sombras y cámara orbital (arrastrar = girar, rueda o pellizco = zoom, dos dedos o botón derecho = desplazar).
- Todos los chasis tienen un modelo procedural propio (`src/js/ui/37-mechs3d.js`, tabla `ARCH`): patas humanas o de ave, torso, cabeza y armas según su equipo real; los miembros destruidos desaparecen, los caídos se tumban y los destruidos quedan carbonizados. También hay vehículos e infantería.
- **Modelos glTF** (`src/js/ui/58-modelos3d.js`, `models/`): mechs, vehículos terrestres y torretas usan modelos con textura en lugar de cajas. `models/map.json` asigna unidad → archivo. Hay dos niveles: **full** (`models/full/*.glb`, se cargan al abrir el juego con `iniciar.bat`/`iniciar.sh` o cualquier servidor) y **light** (`models/light/*.glb`, ~5,7 MB, incrustados en el HTML al compilar con `tools/build.js`; funciona también en el artefacto publicado). Si un modelo falta o falla se usan las cajas de siempre. Se puede desactivar desde el menú de batalla («Modelos 3D»). En el diseñador de mechs custom hay un selector **Aspecto 3D** (también en cada tarjeta de la lista, para mechs ya fabricados) (los 11 modelos de mech + Custom 100; la lista está en `skins` de `models/map.json`). Las unidades sin modelo (infantería, aerotech, naves) siguen con cajas.
- El botón **3D/2D** de la esquina alterna con la vista clásica; sin WebGL se usa 2D automáticamente. La preferencia se recuerda.

## Apoyo aéreo en combate terrestre

- En el despliegue puedes asignar hasta 3 cazas operativos de tu hangar (con piloto y sin daños graves) como apoyo. Cada salida cuesta 300 C por tonelada.
- En la fase de fuego, cada caza puede lanzar una **pasada de ataque** sobre un hexágono: ametralla ese hexágono y los dos contiguos en línea (tirada de artillería del piloto) y suelta hasta 2 bombas con riesgo de desvío. El enemigo responde con fuego antiaéreo, y el fuego amigo es posible. Tras 2 pasadas el caza vuelve a repostar.
- Los daños, las bajas de pilotos y la experiencia se guardan en el hangar al terminar la misión; un caza derribado puede perderse con su piloto o salvarse eyectado.

## Ataques físicos
Además de puñetazo y patada (ahora también contra vehículos), los mechs pueden **empujar** (quietos, −1), **cargar** (tras correr: daño = tonelaje/10 × hexágonos recorridos, el atacante recibe tonelaje del objetivo/10) y **Muerte desde el cielo** (tras saltar: tonelaje/10 × 3, el atacante recibe tonelaje/5 en las piernas; si falla, cae). Los botones aparecen en la fase de cuerpo a cuerpo según cómo se haya movido el mech, y la IA enemiga también carga y salta.

## Modo carrera e historias
- **Carrera: recién graduado** (menú principal): creas tu MechWarrior con los caminos de vida y eliges entre tres ofertas de empleo (unidad mercenaria con 2 mechs, regimiento de una Casa con una lanza completa o milicia planetaria con un mech viejo). La unidad paga mantenimiento y reparaciones, cobras un sueldo mensual y una parte del pago de cada misión, y subes de rango por puntos (Cadete → Alférez → Teniente → Capitán → Mayor). Cuando reúnas el precio de tu mech más 400.000 C puedes dejar el servicio y fundar tu compañía: pasas al modo mercenario independiente con la Junta.
- **Historias** (se ofrecen como rumores al salir a la ciudad, con un 30 % de probabilidad en cada visita; la tarjeta de la Sala de control solo muestra la historia en curso): módulos de campaña con escenas, pruebas de habilidad, decisiones con marcas que cambian el desenlace y misiones encadenadas que se despliegan desde Contratos. Incluye *Primera sangre* (solo en carrera), *El último contrato de Kestrel*, *Fuego en la frontera* y *Eco de acero*, más cuatro secuelas que se desbloquean según lo que hayas completado y decidido (marcas compartidas entre historias): *La sombra de Dorsen*, *La deuda de Amara*, *Cuentas con Kaplan* y, a partir de Capitán o ya independiente, *La novia del lord*. Los guiones están en `src/js/ui/42-historias-datos.js` (texto en ES/EN/DE) y el motor en `41-historias.js`.

## Solaris VII: las arenas
En el sistema Solaris, la Sala de control ofrece las **Arenas**: duelos 1 contra 1 en una arena cerrada (con vista 3D/2D). Eliges tu mech (o **alquilas** uno si no tienes o es prestado) y entre tres rivales generados según tu mech y tu clase. Hay **combate de liga** (inscripción del 10 %, bolsa, daños permanentes y puntos de clasificación; si tu mech cae, la arena recupera los restos sin blindaje), **exhibición** (sin inscripción, bolsa del 40 %, el mech vuelve intacto y no hay puntos) y **apuesta por ti** (25.000 o 100.000 C a doble o nada). Subes de Clase D a A por puntos, ganas **fama** (sube las bolsas), a Clase B te ficha un **patrocinador** (paga mensual, se va tras 3 derrotas seguidas) y con 36 puntos puedes retar al **campeón** en el combate por el título. También hay **apuestas** sobre combates entre pilotos ajenos (una al día). La historia *Sangre en la arena* (promotor corrupto, desde Clase C) se ofrece como rumor en Solaris. Código en `src/js/ui/43-solaris.js`.

## Lanza en servicio (modo carrera)
Mientras sirves a una unidad, las misiones no te sueltan solo: te acompaña la lanza (hasta 3 compañeros; si la unidad no tiene mechs suficientes, se asignan compañeros temporales que no se guardan). Como **Cadete** solo mandas tu mech y el resto lo lleva la **IA** (movimiento, fuego y cuerpo a cuerpo, marcados en verde azulado); con el **primer ascenso** mandas toda la lanza y a partir de Teniente completas hasta 4 mechs.

## Mech de reserva por rango
Si pierdes tu mech en servicio, eliges el de reserva tú mismo: el peso máximo sube con el rango (Cadete 25 t, Alférez 35, Teniente 50, Capitán 65, Mayor 80).

## Órdenes, guarnición y patrulla
En el modo carrera **no eliges contratos**: tu unidad te da una **orden** (1–2 misiones) y solo puedes cumplirla o desobedecer (−reputación y −puntos de carrera). Hay dos misiones de rutina nuevas, que también aparecen en los contratos normales:
- **Guarnición**: al desplegar se tira por si hay ataque. Si no pasa nada, cobras la paga base y la misión se cierra sin combate; si suena la alarma, defiendes la posición contra una fuerza enemiga cercana.
- **Patrulla**: 3 puntos de control (⚑, visibles en 2D y 3D) en el mapa; basta con que cualquiera de tus mechs llegue a cada uno (14 turnos). Empiezas sin enemigos y en cada punto puede surgir un contacto (25 % el primero, 40 % los siguientes). Pagan como mínimo la mitad del pago base aunque no haya combate.

## Ciudad caminable
«Salir a la ciudad» abre ahora un **mapa de calles** por el que caminas con tu personaje (toca un edificio o una calle). La ciudad se genera de forma determinista para cada sistema habitado como una red de calles irregular (no una cuadrícula): manzanas de forma libre, parques, un río con puentes en las grandes urbes, plaza central en las capitales, y el avatar camina suavemente por las calzadas; las más grandes tienen más manzanas, y todos los lugares de siempre (cafetería, mercado, armería, taberna, puerto…) son edificios con puerta y horario; cada visita sigue ocupando una franja del día. Las cinco **capitales** (New Avalon, Sian, Luthien, Tharkad y Atreus) añaden lugares singulares con escenas propias —el Paseo de los Grifos y el Palacio Real, el Palacio de Liao, los Jardines Kurita, el Castillo de Tharkad, el Palacio Marik…— y los más prestigiosos exigen **reputación o prestigio** (la fama de Solaris y el título de campeón suman); si no llegas, puedes intentar colarte con una prueba de Calle y contactos. Los ríos varían por ciudad (verticales u horizontales, serpenteantes, con 2–3 puentes) y al caminar pueden surgir **encuentros casuales** que no gastan franja: un admirador, un informador (trabajo nuevo o timo), un carterista, un veterano que quiere unirse, una pelea callejera, una cartera olvidada, o un rumor que abre una de las misiones de historia. Cada lugar singular (capitales y Solaris: Distrito Ishiyama, Black Hills, Cathay, Salón de los Campeones y la arena) tiene su **ilustración vectorial** acorde a la descripción, en `src/js/ui/45-lugares-arte.js`. Código del mapa en `src/js/ui/44-ciudad-mapa.js`.

## Bases defendidas
Cuatro misiones nuevas con torretas fijas y objetivos destruibles (★): **Sabotaje industrial** (el generador alimenta las torretas; al caer se apagan), **Incursión de comunicaciones** (derribar torres, torretas autónomas), **Voladura de depósitos** (las explosiones dañan alrededor) y **Asalto a base fortificada** (torre de mando). Inspiradas en BattleTech (HBS), MechWarrior 4 «Industry Raid», MechCommander «Night Ops» y MW5. Código en `src/js/ui/47-bases.js`.

Las bases usan un mapa grande (25×29). El recinto está rodeado por un muro de edificios de resistencia variable (FC 20/40/80/120 según la dificultad) con accesos, hay una explanada despejada y el jugador empieza a unas 20 casillas, para poder aproximarse. Los muros se pueden derribar a disparos.

## Naves de descenso en tierra
- **Ataque a nave de descenso:** el DropShip tiene blindaje a escala de nave (≈260–380 por lado, más estructura), así que solo una lanza muy pesada (4 mechs de 70 t o más) puede abatirlo; la misión no se ofrece a lanzas más ligeras. Cuenta atrás de 12–16 turnos (⏱) y escolta de torretas.
- **Impedir la carga del DropShip:** misión para lanzas normales. La nave es prácticamente indestructible y dispara, pero el objetivo son los contenedores de carga (★) que hay a su alrededor: destrúyelos antes del despegue.

## Lanzas y campaña planetaria (BattleForce)
- **Lanzas:** en Compañía > *Gestionar lanzas* asignas cada mech a una de hasta 5 lanzas, eliges comandante y modo. **Auto**: la lanza sigue su orden permanente sin tu intervención y, en un combate táctico, la lleva la IA. **Manual**: la diriges tú.
- **Desbloqueo:** con dos lanzas de al menos dos mechs, el tablón ofrece **Campañas planetarias** (pagan unas 3 veces más).
- **Mapa de regiones** (14 nodos, 18 turnos): empiezas en el puerto espacial y debes tomar la capital enemiga. Hay guarniciones fijas, fuerzas móviles que te buscan y refuerzos que llegan a la capital. La niebla oculta la fuerza enemiga fuera de tu alcance.
- **Órdenes:** mantener, defender (−1 al enemigo que ataca), buscar y atacar (solo Auto), ir a una región y retirada al puerto. Una lanza Auto con menos del 35 % de integridad se retira sola.
- **Choques:** si solo hay lanzas Auto se resuelven con reglas **BattleForce** (conversión de cada mech a ataque corto/medio/largo, blindaje, estructura, TMM y puntería; 2d6 contra 4 + habilidad + TMM + alcance). Si hay una lanza Manual eliges entre autorresolver o **jugar el choque en el mapa táctico** con las reglas completas; los daños, bajas, experiencia y chatarra se trasladan a la compañía.

## Política
- **Reputación por facción:** además de la fama general hay un marcador (−100…100) con cada gran Casa, estado y los clientes independientes. Completar un contrato sube la de tu empleador (y un poco la de sus aliados), y baja la de sus rivales y la del bando enemigo; fallarlo la baja. Tramos: Enemigo, Hostil, Desconocido, Conocido, Respetado, Honrado, Leal y Héroe.
- **Efectos:** con reputación positiva el contrato paga más (hasta +40 %); desde 30 el transporte se paga entero; desde 50 aparecen *contratos de confianza* (+35 % de paga, más chatarra). Una facción con reputación −30 o menos deja de ofrecerte contratos.
- **Honores:** medallas (Mérito 30, Valor 55, Honor 80), títulos nobiliarios (Caballero, Barón, Conde; exigen reputación y contratos cumplidos para esa facción) con estipendio mensual, y a partir de Barón con reputación 80 un **feudo** (planeta pequeño) con ingresos mensuales. Si la facción te da la espalda los pierdes.
- **Conquista:** con **tres regimientos** (un regimiento = 9 lanzas = 36 mechs; 108 mechs en lanzas) puedes elegir un mundo cercano (de 50.000 a 8 millones de habitantes), pagar los suministros y lanzar una campaña planetaria contra su guarnición. Si ganas, el mundo es tuyo y fundas tu propio estado: impuestos mensuales, el antiguo dueño y sus aliados te odian y sus rivales te aplauden. Código en `src/js/ui/49-politica.js`.

## Liga Estelar
Con reputación 75 con las cinco grandes Casas (Steiner, Davion, Kurita, Liao, Marik) y 70 de reputación general puedes **convocar el Consejo de la Liga Estelar** (300.000 C). Cada Casa vota con una probabilidad que crece con tu reputación (y un poco con tus mundos conquistados); con 3 votos de 5 eres **Primer Señor** y la Esfera Interior queda reunificada: +10 con las cinco Casas, tributo de 250.000 C al mes y contratos de mandato (+25 %). Si el Consejo te rechaza, esperas 60 días. Si alguna Casa cae por debajo de 20, la Liga se rompe y pierdes el cargo. Para subir la reputación hay **donaciones** diplomáticas (+3, hasta 60) en la ventana de Política. Código en `src/js/ui/50-liga.js`.

## Órdenes en combate
Botón **Órdenes** en la cabecera de la batalla: todo lo que no sea tu mech (otros mechs, vehículos e infantería de apoyo) puede ponerse en **Manual** o en **Autónomo** con una orden: *Agresivo* (ataca al enemigo más cercano, usa más la carrera), *Defensivo* (se mantiene a ≤ 3 hexágonos de ti, aprovecha la cobertura y no embiste), *Apoyo* (se coloca a ≤ 4 de ti con tiro a quien te amenaza y prioriza esos objetivos) y *Retirada* (huye al borde del mapa). Se retiran solos con poca integridad los defensivos y de apoyo. Las unidades autónomas muestran la letra de su orden; siempre queda al menos una unidad bajo tu mando, y como Cadete tus compañeros siempre van por IA. Código en `src/js/ui/51-ordenes.js` y `src/js/core/10-ia.js`.

## Frentes de guerra y preludio de la invasión
- **Capa Frentes** del mapa estelar (`src/js/ui/52-frentes.js`): anillo naranja en los sistemas que cambian de manos entre Casas y rojo en los que lo hacen contra los Clanes. Usa `warOf` (hasta 5 meses atrás o 3 por delante). La leyenda cuenta los frentes activos.
- **Preludio de la invasión Clan** en la cronología: rumores en la Periferia (3047), Batalla de The Rock (agosto de 3049) y caída del último mundo periférico (octubre de 3049), según Sarna.net. Se añaden al final de `TL` para no desplazar los índices de las noticias guardadas y la Crónica las ordena por fecha.
- La mecánica histórica previa (dueños mes a mes con datos de MegaMek, cronología, noticias, contratos de frente) está descrita en la guía.

### Órdenes permanentes por mech
Cada mech que no es el tuyo recuerda su orden (`m.sord`, Manual por defecto). Se elige con un selector junto a cada mech en la pantalla de despliegue, o desde la ficha de la unidad seleccionada en combate (sin abrir la ventana de Órdenes), y se aplica sola al empezar cada batalla, también en los choques tácticos de la campaña planetaria. Código en `src/js/ui/53-ordenes-previas.js`.

## Flota de DropShips
Además del DropShip principal (`S.ds`) se pueden comprar DropShips auxiliares (`S.fleet`) en el Astillero de la vista de mapa. Sus bahías de mechs se suman (viaje, almacén, apoyo CityTech y cazas), el mantenimiento mensual suma el de cada nave, el combustible depende de la masa total y el convoy viaja al empuje de la nave más lenta. Con JumpShip propio cada DropShip ocupa un collar; sin él, la flota admite hasta 4 naves y el pasaje comercial se paga por nave. Las naves auxiliares se venden por el 50 % de su valor. Código en `13-universo.js` (`fleetKeys`, `fleetBays`, `fleetCap`) y `26-mapa-estelar.js`.

## Equilibrio de fuerzas: el jugador prevalece sobre la historia
Los dueños de cada sistema siguen la historia mes a mes, salvo en los mundos donde tus contratos inclinan la balanza (`src/js/ui/54-equilibrio.js`, estado en `S.bal`):
- **Victoria de la Casa que te contrata en un mundo que no es suyo:** gana influencia (1 + dificultad, +1 si el contrato tiene varias misiones, +5 si es una campaña planetaria). Al llegar al umbral, que depende de la población (4, 6, 9 o 13), el mundo pasa a su bando y la historia deja de moverlo (solo otra conquista tuya puede revertirlo, nunca la historia).
- **Victoria de la Casa que ya lo posee:** el mundo queda protegido de cambios históricos durante 24 meses.
- **Derrota:** la influencia va al enemigo si es una Casa o un Clan.
- Sin acciones tuyas en un mundo todo sigue la historia. La conquista de un reino propio (`S.conq`) tiene prioridad sobre todo lo demás. Un mundo fijado no genera contratos de frente ni anillo de guerra. El panel del sistema muestra tu influencia y la protección.
- **Contraofensivas:** en cada generación de contratos un mundo que conquistaste puede recibir una oferta de su antiguo dueño (o de un rival del nuevo) para recuperarlo. Si la aceptas y ganas, suma influencia; al llegar al umbral el mundo vuelve a cambiar de manos. Nada se revierte sin un contrato tuyo.

## Fuego a varios objetivos

En la fase de fuego cada arma puede apuntar a un objetivo distinto. Al elegir un objetivo se marcan solo las armas que aún no están asignadas a otro; las que ya apuntan a otro objetivo lo indican en la lista. Las armas de cada objetivo se fijan con "Declarar" y se pueden quitar por objetivo con ✕.
El primer objetivo declarado es el principal. Los secundarios sufren +1 a impactar si están en el arco frontal y +2 si no. El calor de todas las armas declaradas se suma.
La IA también reparte las armas sobrantes (por calor, alcance o arco) entre otros objetivos con el mismo penalizador. No lo hacen los Clanes en zellbrigen ni las unidades que no son mechs.

## Almacén: venta selectiva y mercado de repuestos

- **Vender lo que quieras:** en el almacén cada pieza tiene su cantidad y su precio (% del valor de catálogo). Hasta el 40 % se vende todo al instante; más caro, solo compra una parte (a 65 % ronda la mitad, a 90 % nadie) y solo hay un intento por día y pieza. "Vender todo al 40 %" sigue disponible.
- **Mercado de repuestos** (pestaña Mercado): cada sistema ofrece blindaje, estructura, secciones de chasis, equipo de infantería, armas y componentes con existencias limitadas, renovadas cada mes (persisten si vuelves en el mismo mes). Precio ~115-160 % del valor; las armas Clan solo aparecen desde 3051 y cuestan 2,5 veces más. La compra respeta la capacidad del almacén (se compran solo las unidades que caben).
- Lo que compras rebaja las reparaciones y la fabricación en el taller, como cualquier pieza del almacén.

## Dirección de la pasada aérea

Al ordenar una pasada, tocas el hexágono objetivo y eliges una de las seis direcciones de vuelo (↑ ↗ ↘ ↓ ↙ ↖). Los tres hexágonos afectados (objetivo y los dos contiguos en esa línea) se marcan antes de atacar. Toca de nuevo el objetivo o pulsa "Atacar" para confirmar; "Cancelar" lo anula.

## Pestaña "Mi unidad"

Todo lo que posees vive en la pestaña **Mi unidad** (entre Personal y Mercado), separado del mercado:
- **Mechs:** pilotos, reparaciones, "Reparar todo", detalle y venta (la venta de mechs ya no está en Mercado).
- **Vehículos e infantería:** cabida, reparar/reponer bajas y vender.
- **Aeroespacial:** cazas, pilotos (contratar/asignar), reparar y vender.
- **Naves:** DropShips, flota auxiliar, JumpShip, acceso al Astillero y almacén.

**Mercado** queda solo para comprar (mechs, repuestos, apoyo CityTech y cazas). La Sala de control muestra un resumen de tu unidad con un acceso directo.

## Si cae tu mech, el combate sigue

La misión ya no termina en derrota mientras quede cualquier unidad tuya en pie (mechs de tu lanza con órdenes automáticas, vehículos, infantería). Si tu mech cae, tus pilotos restantes siguen luchando por su cuenta: avanzas las fases con los botones de siempre y la IA mueve y dispara por ellos. Es derrota cuando caen todos, y si te retiras tú se cuenta como retirada aunque queden aliados.

## Movimiento por etapas
Al seleccionar un mech en la fase de movimiento se muestran sobre el mapa las casillas alcanzables: **verdes** (andar) y **azules** (correr). Ya no hay botones andar/correr/quieto: tocas casillas y giras (⟲/⟳) mientras queden puntos de movimiento; solo queda el botón **Saltar** y **✓ Listo** para terminar. Al acabar se decide si ha caminado o corrido (calor y hielo incluidos).

## Nave principal nueva
Al comprar una DropShip superior, la anterior pasa a la flota auxiliar si hay hueco (precio completo); si no, se entrega a cambio al 50 %.

## Guardado en misión
El combate en curso se guarda con la partida (al empezar, cada turno y con "Guardar misión" / "Guardar y salir" en el menú de batalla). Al volver aparece una tarjeta para **Reanudar** o **Descartar**; se borra al terminar la misión.


### Nombres de piloto y protagonista en cazas
- Los nombres (guerreros, reclutas y pilotos de caza) salen de listas de ~125 nombres × ~115 apellidos (`FIRST`/`LAST` en `src/js/core/14-mechwarrior-rpg.js`) y `uniqueName()` evita repetir los que ya hay en la compañía.
- En el hangar (Mercado) cada caza tiene **Pilotar tú**: el protagonista ocupa la cabina de un caza (solo uno a la vez, gratis; usa sus habilidades de la ficha). Si el caza cae, el protagonista siempre se eyecta y sobrevive. Los demás cazas siguen necesitando un piloto contratado (30.000 C).

### Libreas y cazas con modelo
- **Libreas** (`src/js/ui/58-modelos3d.js`): un shader repinta las texturas de los modelos con un patrón (manchas, rayas, digital, franjas, chevron, moteado) y dos colores, conservando el detalle. Tu librea se edita en el Taller («Librea de la compañía», con vista previa). Los enemigos usan la de su facción (tabla `LIVF`; el resto se genera a partir del color de la facción) y `B.efac` guarda la facción del combate.
- **Cazas**: las misiones de AeroTech siguen siendo 2D, pero los cazas se dibujan como sprites generados del modelo 3D (con la librea correspondiente); si no hay WebGL o modelo se usa el dibujo clásico.

### DropShip hostil a escala (misiones «Ataque a nave de descenso» / «Impedir la carga»)
- La nave es un **Leopard** (dificultad 0–1, 65 m), **Union** (2, 81 m) u **Overlord** (3, 99 × 131 m), con su modelo 3D en metros reales (1 hex = 30 m).
- Ocupa **19 (Leopard), 37 (Union) o 61 (Overlord) hexágonos** (`B.dsf`; la escala visual es 1 unidad = 8 m para que quepan mechs dentro): no se puede entrar ni saltar sobre ellos, y el alcance (y el cuerpo a cuerpo) se mide desde su borde (`hdistE`, campo `fp` de la unidad).
- El mapa de estas misiones es mayor (31×35), el recinto defensivo se ajusta al tamaño de la nave y la cuenta atrás sube a 18 turnos.

### Relieve en pendiente
- En 3D la tierra es una malla continua (`buildLand3` en `src/js/ui/38-batalla3d.js`): cada casilla tiene su altura en el centro y las esquinas promedian a las vecinas, con colores mezclados; colinas (nivel 1) y montañas (nivel 2) suben en pendiente suave. Marcadores, anillos y casillas alcanzables se adaptan al terreno (`drape`).
- **Regla:** a pie solo se sube o baja un nivel de una vez (0↔1↔2); para ir de 0 a 2 hay que saltar. Toda montaña se genera rodeada de colinas para tener rampa; las carreteras ya no cortan colinas.
- Libreas enemigas: piratas y enemigos sin facción llevan una librea distinta por banda (contrato); las Casas y los clanes, la suya.


## Organización (Mi unidad)
- Estructura **lanza (4 mechs) → compañía (3 lanzas) → batallón (3 compañías) → regimiento (3 batallones)**, con grupos propios de mechs, vehículos, infantería y cazas (`S.org`, `src/js/ui/59-organizacion.js`).
- **Auto-organizar toda la fuerza**: reparte mechs por peso (los más pesados en las primeras lanzas, el comandante en la primera) y el apoyo y los cazas entre las lanzas. También se pueden crear, renombrar, disolver grupos y mover unidades (a otro grupo o a la reserva).
- **Subir de nivel con un clic** (por unidad, grupo o toda la fuerza): gasta la XP en pilotaje y artillería empezando por la peor habilidad. Los pilotos de caza ganan 6 XP por misión.
- **Auto-asignar pilotos** (rellena los mechs vacíos con los mejores libres) y **Optimizar** (los mejores pilotos a los mechs más pesados; el comandante conserva el suyo).
- **Bajas**: al perder una unidad queda una vacante con su clase (mech del mismo peso, vehículo del mismo tipo y peso, infantería del mismo tipo, caza del mismo peso). **Reponer** usa material equivalente de la reserva; **Reponer comprando** compra el equivalente más barato (mercado de mechs, apoyo, hangar) si no queda reserva.
- **Usar para desplegar**: al abrir el despliegue de un contrato se preseleccionan hasta 6 mechs (comandante incluido) y 4 de apoyo de ese grupo.

- **Cazas**: la capacidad del hangar suma las bahías de todos los DropShips (principal + auxiliares) y del JumpShip propio (Scout 1, Merchant 2, Invader 2, Star Lord 4).
- **JumpShips**: puedes comprar varios (el primero es el principal); collares y bahías de cazas se suman, y cada uno se puede vender por el 50 %.
- **Lanzas**: las lanzas de las campañas planetarias son los grupos de nivel «lanza» de la Organización (comandante y modo Auto/Manual se editan ahí). Las partidas antiguas migran sus lanzas a la Organización.
- **Fuerzas estáticas**: torretas, depósitos e instalaciones nunca se capturan ni se despliegan; las que hubiera en partidas antiguas se descartan del apoyo.
- **Muros de las bases**: los tramos del recinto (`bd.wall`) se dibujan como muros de piedra con almenas (2D y 3D), no como edificios.
- **Campaña planetaria**: barra «Enviar varias lanzas» (seleccionar lanzas sueltas o por compañía/batallón/regimiento, y mandarlas al nodo elegido o darles Mantener/Defender/Retirada de una vez).

## Colonias (gestión integral de mundos conquistados)
Cada planeta conquistado se gestiona desde **Mi unidad → Colonias**: nº de bases según población (más grande, más bases), editor hexagonal sobre el terreno real de cada base (muros, torretas, depósitos, viviendas, comercio, ocio, talleres, fábricas, puerto, cuartel), impuestos/lealtad/población, producción de mechs/vehículos/cazas en fábricas, guarniciones desde la organización y ataques periódicos que se defienden en batalla jugable sobre la base diseñada (o se autoresuelven al vencer el plazo). Dos derrotas seguidas pierden el planeta. Código: `src/js/ui/60-colonias.js`.

Gestión masiva de colonias: lista colapsable, **Base estándar** (trazado automático: núcleo civil, torretas en anillo, muros alternos; por base, por colonia o en todas) y **Guarniciones automáticas** (reparte las lanzas libres, nunca la del jugador, hasta 2 por base, empezando por las bases menos defendidas).

Pilotos: en **Personal**, los pilotos y los reclutas se agrupan por combinación Artillería/Pilotaje (grupos plegables, de élite a novato) y hay **reclutamiento masivo** (perfil + cantidad, o «cubrir los mechs sin piloto» con asignación automática, y «contratar todos»). Código: `src/js/ui/61-reclutas.js`.

Flota: en el **Astillero** hay selector de cantidad (×1…×10) para comprar DropShips auxiliares, JumpShips y WarShips en bloque (se detiene al faltar fondos o collares). Los WarShips cuentan como naves de salto (collares, bahías de cazas, viaje sin pasaje comercial): el primero es el buque insignia de las misiones navales y los demás quedan en reserva. Código: `src/js/ui/62-flota.js`.

Bahía de mechs: en **Mi unidad** se agrupa por categoría de peso y modelo, con grupos plegables (por defecto plegados si hay más de 12 mechs), colapso de toda la bahía y «Reparar» por grupo. Código: `src/js/ui/63-bahia.js`.

«Reparar todo» (Mi unidad y mapa) cubre mechs del sistema, fuerzas de tierra (vehículos e infantería) y cazas; un solo botón con el coste total.

Bombardeo orbital: con un WarShip (3050+) aparece «Apoyo orbital» en el despliegue. Durante la misión, una salva por turno sobre un hexágono y sus seis contiguos (daño según la clase de nave, necesita un observador a ≤14 hexágonos, puede desviarse y causar fuego amigo). El buque insignia da 2 salvas y cada WarShip de reserva 1 (máx. 4); cada salva cuesta ~0,1 % del valor de la nave. Código: `src/js/ui/64-bombardeo.js`.

## Catálogo de mechs (BattleMech completos hasta Dark Age)
- `tools/gen-mechs.py` genera `src/js/core/02b-mechs-extra.js` (~685 chasis, uno por chasis, sin variantes legendarias ni superpesados >100 t) a partir de los datos MTF de MegaMek (mm-data, CC BY-NC-SA 4.0).
- Cada chasis lleva `y` (año de introducción): `mechAvail(k)` filtra tienda, mercado, producción de colonias, enemigos, botín y Solaris. El juego llega hasta ~3150.
- `src/js/ui/65-catalogo.js`: Mercado → «Catálogo de fábrica» (filtros por clase, tecnología y búsqueda; pedidos +35 %) y filtro por clase en el selector inicial.
- Los chasis sin modelo propio usan el genérico por tonelaje (Esfera Interior) o las cajas de siempre.
- **Superpesados** (Ares, Poseidon, Omega, Orca; 125–200 t, Dark Age): tabla de estructura ampliada hasta 200 t (valores aproximados; el Taller sigue limitado a 100 t).
- **Motores** (`en` en cada chasis): XL (EI), XL Clan, ligero, XXL, compacto, combustión, pila de combustible. XL y XXL de la Esfera Interior destruyen el mech al perder un torso lateral; XL Clan y ligero suman un impacto de motor (3 = destruido). Los torsos laterales llevan ranuras de motor (3 XL, 2 Clan/ligero, 6 XXL) que reciben críticos. El resto de tipos solo se muestran en el catálogo.

## Depósitos perdidos de la Liga Estelar (`src/js/ui/66-deposito.js`)
- **Rumores:** al «escuchar rumores» (ciudad, café, mercado…) hay ~22 % de que sea un rumor del depósito. Se crea una cadena de 2–4 sistemas habitados (`S.cache`); cada pista nombra el siguiente. La pista actual aparece en **Contratos**.
- **Seguir el hilo:** en el sistema de la pista, «Hacer preguntas aquí» (1 día, 5.000 C, tirada de Calle y contactos de tu mejor guerrero). Cuatro fallos seguidos enfrían la pista. Al final de la cadena el depósito es real (65 %) o el rumor era falso (se acaba sin hallar nada).
- **Batalla (mapa de cañón 17×33):** paredes de montaña infranqueables, 8–14 torretas automáticas (hasta 3 pesadas: PPC, AC/20 o cañón pesado) en lo alto de las paredes y una puerta blindada al fondo. Sin enemigos móviles al empezar.
- **Puerta:** tirada de Técnico del piloto de un mech pegado a ella (si falla, alarma) o a fuerza bruta: su blindaje se calibra para aguantar ~10 turnos de fuego de la lanza desplegada. Al forzarla (o fallar la cerradura) salta la alarma y llegan defensas automáticas (dron, autómata, autómata pesado) cada 2 turnos, con tope. Con la puerta abierta, un mech junto a ella gana la misión.
- **Botín:** C-bills y al menos dos categorías entre BattleMechs intactos, cazas, fuerzas de tierra y un DropShip (si no hay sitio, se venden al 60 %). Derrota o retirada: el depósito sigue ahí.

## Modelos 3D propios de los mechs ligeros
- 27 modelos (Baboon, Butcherbird, Celerity, Chaffee, Cossack, Dasher, Exo, Fireball, Flea, Guard, Gùn, Hornet, Kabuto, Locust, Mercury, Patron, Piranha, Pompier, Porcupine, Prey Seeker, Red Shift, Roadrunner, Shugosha, Snow Fox, Snow Fox (Omni), Stinger, Stinger IIC) asignados en `models/map.json` a su chasis (el Locust y el Stinger sustituyen al modelo genérico que tenían).
- `tools/opt-glb.py origen.glb full.glb light.glb [tris] [textura]` genera las dos versiones: **full** (geometría intacta, textura de color a 1536 px) y **light** (malla decimada con meshoptimizer respetando UV, ~2.400 triángulos, posiciones cuantizadas a int16, textura de 288 px, ~90 KB). Los 27 light suman 2,5 MB y `index.html` queda en ~14,8 MB (límite del artefacto: 16 MiB; hay una prueba que lo vigila).
- `58-modelos3d.js` entiende posiciones cuantizadas (`normalized` + escala/traslación en el nodo).
- Se añadieron al generador de chasis los industriales con modelo propio: Celerity, Patron, Pompier y Shugosha (con su variante armada más antigua) y Chaffee y Exo, que no tienen variante armada en los datos y llevan una ametralladora improvisada.
- Los 27 modelos están además en `skins` (selector «Aspecto 3D» de los mechs custom).
- **Fichero aparte para los modelos ligeros:** `node tools/build.js` genera `index.html` (~2,2 MB) y `models-light.js` (~12,6 MB, `MODEL_MAP` + `MODELS_LIGHT` en base64) y el HTML lo carga con `<script src="models-light.js">`. Ambos deben ir juntos (también al publicar el artefacto). `node tools/build.js --embed` los incrusta en un solo HTML como antes (límite de 16 MiB). Los tests inyectan `models-light.js` en jsdom.

## Campaña planetaria sobre un planeta

La campaña planetaria se muestra sobre un globo 3D (`src/js/ui/67-globo.js`): terreno y paleta según el bioma del mundo, regiones de colores por dueño (azul tuyas, rojo enemigas), nubes y atmósfera. Es solo una vista: tocar una región selecciona su nodo y las reglas no cambian. Sin WebGL, o con el botón «Mapa plano», se usa el mapa de nodos de siempre.

### Conquista total y guarnición

Para ganar una campaña planetaria hay que tomar **todas** las regiones (36 turnos). Cada planeta tiene una guarnición enemiga finita (en «lanzas equivalentes» a las tuyas, según dificultad/población): una parte está desplegada en el mapa y el resto son reservas que llegan como refuerzos (cada 3 turnos desde la capital, 4 desde otra ciudad/fábrica, o en desembarcos si ya no tiene nodos). Cuando se agotan las reservas el enemigo ya no puede contraatacar, y al caer la capital pierde la mitad de lo que le queda. El contrato y la lista de conquista muestran una estimación (±20 %) que se afina al avanzar. Tus lanzas se reparan en el puerto (30 % del blindaje por turno) y en fábricas propias (15 %).

### Edificios, ruinas y radar con modelos 3D

- Los edificios (ligero, medio, pesado, reforzado) y las casillas de ruinas del mapa 3D usan modelos `bld-*.glb` (`src/js/ui/69-edificios3d.js`): se ajustan a la casilla y se estiran según el nivel del edificio; sin modelos (o con los modelos 3D apagados) vuelven los bloques de siempre. La torre de comunicaciones (`COM`) usa `communication-tower.glb`.
- **Vehículo radar** (`RDR`, `src/js/ui/68-radar.js`, modelo `radar-installation.glb`): mientras esté operativo, los disparos de su bando contra mechs enemigos a ≤14 casillas del radar cuentan 2 casillas menos de distancia efectiva (el alcance mínimo se mide con la distancia real). Se compra como vehículo de apoyo y también puede aparecer en las fuerzas enemigas.
- `tools/bake-glb.py` reduce modelos de millones de triángulos (suelda, decima, desenvuelve con xatlas y hornea la textura): `python3 tools/bake-glb.py origen.glb salida.glb [tris=12000] [tex=512]`.

## Bosques y muros con modelos 3D (`70-bosques3d.js`, `71-muros3d.js`)
- Las casillas de bosque (`lw`/`hw`) usan los GLB de árboles (abedul, pinos, bosquecillo, árbol pelado, pantano…) según el bioma; sin modelo cargado se mantienen los conos de siempre.
- Los muros de las bases usan modelos según el tipo (`bl`/`bm`/`bh`/`bx`): ladrillo con alambrada, piedra, hormigón, barricada y fortaleza; se orientan siguiendo el muro. La compuerta (`wall-gate.glb`) es la puerta blindada del depósito.
- Los GLB originales de Meshy se reducen con `tools/bake-glb.py` (p. ej. `python3 tools/bake-glb.py in.glb out.glb 6000 384`).

## Carreteras en 3D (`72-carreteras3d.js`)
Cada casilla de carretera dibuja su loseta (asfalto, aceras y raya discontinua) según los bordes por los que llega carretera, como en un juego de losetas de hexágonos: dos bordes del mismo lado forman una recta horizontal en zigzag y los bordes sueltos salen del centro (final, curva, Y, cruce). Las explanadas y las casillas sin vecina de carretera no llevan nada.

## Trabajos locales: combate a pie hexagonal en 3D
- La lógica del combate a pie usa la rejilla hexagonal (`fd`, `fNb`, `hexLine` sobre coordenadas axiales).
- `75-pie-escenarios.js`: un escenario por tipo de trabajo (calle, cantina, mansión, almacén, búnker, oficina, planta, recinto) con su paleta y un generador de mapa que garantiza conectividad.
- `76-pie3d.js`: renderer Three.js propio (suelo con texturas procedurales, muros instanciados, props, soldados, trazadoras y daños). Sin WebGL cae al DOM.

## Mapa de la ciudad hexagonal en 3D
- `45-ciudad-hex.js`: el distrito es una rejilla de hexágonos (calles radiales + anillo, río con puentes, parques, plaza y edificios junto a una calle; la puerta es la calle vecina). Respaldo SVG hexagonal sin WebGL.
- `77-ciudad3d.js`: renderer propio (losas de asfalto reutilizan `rd3Canvas`, casas instanciadas, árboles, farolas, edificios singulares con rótulo, personaje que camina). La franja del día cambia luz, ventanas y farolas. Toque = ir a ese edificio o calle.

### Modelos de personas y atrezo (combate a pie)
`models/light/people_*.glb` (soldados y soldadas con pistola, fusil y subfusil) y `prop_*.glb` (contenedores, cajas, farolas, poste) se incrustan en `models-light.js`. `fc3Model` los normaliza por altura o anchura y los clona; `fc3Soldier` elige uno por bando y unidad, y `fc3Prop` los mezcla con el mobiliario de primitivas. Sin modelos se usan las primitivas.

## Arenas de Solaris (mapas reales)
`tools/extract-arenas.py ruta.pdf` lee el PDF *XTRO Royal Fantasy* (Catalyst) y genera `tools/arenas.json` y `src/js/ui/78-arenas-datos.js` con 8 arenas: Alcance Boreal, La Jungla, El Coliseo, Jardines de Hartford, Rey de la Montaña, El Pozo de Barro, La Piscina y El Desguace. Cada hexágono impreso aporta su altura (`lv`, `sub` = foso), terreno (bosque, agua, rugoso, escombros, ácido) y edificios (CF). `solArenaMap` los convierte al mapa del juego (con `M.lv` para alturas, usadas por `lvlAt` y el 3D) y `solArenaStarts` busca dos salidas conectadas en bordes opuestos. Cada oferta de combate de arena lleva su arena. Faltan las arenas de varias hojas (La Fábrica y los mapas de las páginas 66-73), que son imágenes sin datos por hexágono.

### Reglas propias de cada arena (XTRO Royal Fantasy)
`src/js/ui/79-arenas-reglas.js` implementa, por arena y según la época de la campaña (antes/después de la Yihad):
- **Ishiyama** (mapa de túneles generado, el PDF sólo trae imágenes): logos Kurita con obstrucción (1D6: 1/6), minas, fosos de 2 niveles (+3) y, tras 3071, más trampas y desprendimientos; sin saltos; caída en túnel con +1 de daño por cada 10 t.
- **Jungla**: cascada (pilotaje, caída a mitad de daño, −/+ al disparar, sin balística ni misiles bajo ella), minas/fosos ocultos y, tras 3082, ruinas con cobertura.
- **Coliseo de Steiner**: muros (FC 100) y pilonas (FC 50) que suben cada turno, caída/tirada de quien está encima, modo caos.
- **Hartford Gardens**: minas (7/10 pts), torretas láser/SRM (8/16 de blindaje, destruibles) y arenas movedizas.
- **King of the Mountain**: +1 PM por cambio de nivel, vibrobombas y, tras 3097, deslizamientos desde el nivel 5.
- **Scrapyard**: escombros que bloquean, pozos de ácido (calor, 4D6 a las piernas) y piscina de ácido.
- **Mud Pit**: +1 PM, +1 a pilotaje, atasco en el barro (−2 para disparar al atascado) y resbalón hacia el centro.
- **The Pool**: 5 PM por casilla y tirada de pilotaje por casilla.
- **Salidas**: esquinas, alcobas o borde según la arena.
- **Ishiyama**: los 8 sub-mapas se leen del PDF (`tools/extract-ishiyama.py`: OCR + color; datos en `80-ishiyama-datos.js`) y cada partida combina 4 al azar en una rejilla 2×2, probando combinaciones hasta que los túneles conectan y hay salidas en lados opuestos. Paul el Minotauro (tras 3080, opcional).
- **Opciones acordadas** (`arOp`, se ven en la oferta): participación del público (iniciativa y puntería; torretas del techo del Coliseo tras 3095), campo reducible de la Jungla, corrientes y nivel de agua de The Pool, inundación del Mud Pit; luces apagadas en el modo caos del Coliseo.
- **The Factory** (3 pisos): planta baja, nivel 2 de ambas naves, nivel 3 de la nave pequeña, puente de nivel 2 (CF 110 / 50 tras 3085 con tirada al correr o saltar encima), rampa, ascensores de 125 t que se llaman solos (fuera de servicio tras 3084), fosos que caen al piso de abajo, muros FC 160, depósitos que explotan tras 3063 (escombros tras 3084) y muelle de nivel 1. Las posiciones interiores de los muros de los pisos superiores están aproximadas.
- **Mapas de varios pisos** (`zproj`, `M.floors`, `M.links`, `M.pit`, `M.elev` en `79-arenas-reglas.js`): cada piso es una región de la rejilla (como en la hoja impresa) proyectada sobre el suelo. `hdist` suma la diferencia de altura entre pisos, `losInfo` sólo deja ver entre pisos a través de un foso y los saltos entre pisos sólo valen por fosos. Las casillas `vd` (vacío) no se dibujan ni se pisan.
No implementado: cabinas de apoyo del Factory (tras 3095), foso tóxico del King of the Mountain, interferencia de sensores, rendición, desplazamiento por las paredes de las arenas cerradas, ni «sacar un garrote» de los escombros del Scrapyard.

## Habilidades de A Time of War y Encargos

- La ficha del MechWarrior pasa de 13 a 45 habilidades (lista maestra de la pantalla del GM de *A Time of War*: Informática, Criptografía, Demoliciones, Investigación, Interrogatorio, Conducción, Cirugía, Gravedad cero, etc.). Las no entrenadas se muestran aparte y su prueba es +1 más difícil.
- **Encargos de habilidad** (botón en Trabajos locales): 13 misiones de 3 fases (hackeo, subasta, sabotaje, contrabando, minas, rastreo, escolta, persecución, rescate, milicia, torre de comunicaciones, reparación orbital, bestia). En cada fase eliges enfoque (habilidad) y quién actúa; 3 éxitos = prima del 25 %, 2 = pago completo, 1 = 40 %, 0 = fracaso. Archivos `81-encargos-datos.js` y `82-encargos.js`.
- En los contratos, antes del combate hay pruebas extra: Estrategia, y según el tipo Demoliciones, Navegación (urbano) o Sensores (emboscada), que dan +1 de iniciativa.
- En la historia «Primera sangre» hay opciones nuevas con Investigación e Interrogatorio.

## Embargo aduanero
Al aterrizar en un planeta habitado nuevo hay un 14 % de probabilidad (no si allí tienes el contrato activo) de que retengan tus naves. Tus fondos se congelan y entras con 0 créditos. Mientras dure: no puedes viajar ni combatir con mechs; los gastos periódicos salen de los fondos congelados; los créditos que ganes (trabajos locales, encargos, escenas de la ciudad) son «locales». Para liberarlo pagas las tasas y sobornos (60.000 C + 14.000 por mech, hasta 8) con créditos locales, o esperas 14–21 días. En el Puerto aparece la «Ventanilla de la aduana»: negociar, sobornar, buscar un defecto en el expediente o falsificar un sello rebajan (o encarecen) las tasas. Archivo `83-embargo.js`.

Esperar: el botón «1 semana» se desactiva mientras tengas menos de 4 mechs o haya un embargo (solo se avanza día a día).

## Archienemigos, guarnición por días y variedad urbana
- **Archienemigos** (`84-nemesis.js`): nacen de tus decisiones (tras un combate, encargos fallidos, finales de historia como Vance o Dorsen). Hasta 3 a la vez, con nivel de amenaza 1–5. Cada pocas semanas te envían un mensaje (reto, rumores, sabotaje, aviso de embargo, extorsión, trampa, robo de contrato, combate cara a cara, ajuste de cuentas final) que se resuelve con habilidades. Éxito baja su amenaza (a 0 queda neutralizado); ignorarlo o fallar la sube. Los combates reales son un contrato especial.
- **Embargo evitable**: reputación, contactos y habilidades (Calle, Administración, Protocolo) reducen la probabilidad; cada archienemigo la aumenta.
- **Guarnición por días** (`85-guarnicion.js`): una misión de guarnición dura 2–4 semanas; cada día recorres la ciudad en 3 franjas, con probabilidad de alarma (combate) en cada una. Las escaramuzas pagan la mitad y no cuentan como misión; al terminar cobras la paga proporcional a la duración.
- **Variedad urbana** (`86-ciudad-variedad.js`): 26 escenas nuevas repartidas por los lugares; algunas dependen de tu situación (archienemigo) y no se repiten las últimas 12 vistas. Los textos nuevos están en español e inglés.

## Historias nuevas (`87-historias-nuevas.js`)
- **Cara a cara**: tu archienemigo propone hablar en una capilla. Tregua (pagando o ayudándole), emboscada o perdón/entrega; puede neutralizarlo. Vuelve a estar disponible con cada archienemigo nuevo. Requiere amenaza ≥ 2.
- **Carga sin papeles**: Lena Voss te contrata para cruzar un bloqueo; papeles falsos, disfraz, conducción, demoliciones o sigilo. Si inspeccionas la carga descubres armas y puedes denunciarla o vendérsela (y ganar un enemigo).
- **La clínica sin nombre**: cirugía, suministros y una banda que cobra protección; la defensa de la ciudad es el combate. Da un recluta médico.
- **Silencio en la estación**: estación orbital tomada por piratas; gravedad cero, informática, seguridad y demoliciones; negociar o pelear.
- **La campeona retirada** (Solaris, `88-historias-mundo.js`): una ex campeona arruinada y un sindicato de apuestas; pagar, plantar cara, combate en arena o investigar y denunciar. Da fama de Solaris y experiencia.
- **El pozo de la discordia** (en una colonia propia): mineros contra agricultores por el agua; mediar, buscar un acuífero o imponer; la lealtad de la colonia sube o baja según el desenlace.

## Reglas oficiales: Fase 0 (Compendium) — `core/02c-compendium.js`
Plan y estudio de gap en `docs/GAP-REGLAS.md`. Fase 0: valores corregidos frente al Compendium (láser pequeño 3 de daño; pulsos medios Clan y Streak SRM Clan a 4/8/12), campo `tech` (is/clan/both) en las armas, tabla `EQ` de equipo con pesos/ranuras/coste por tecnología, y **CASE** funcional (los Clan lo llevan gratis; en la Esfera Interior solo en torsos): una explosión de munición no se transmite y el exceso sale por el blindaje trasero. El taller añade motor XL, endo-acero, ranuras de blindaje/disipadores/saltos y la sección de equipo (solo lista lo ya implementado: `EQ[k].ev`).

## Reglas oficiales: Fase 1 (armas y catálogo real) — `core/02d-armas-fase1.js`
Añade ~45 armas con los valores de Total Warfare (calor, daño, alcances, munición por tonelada), peso y ranuras del TechManual y costes del Compendium: ER láseres, láseres de pulsos y PPC (ligero, pesado, ER) de la Esfera Interior; láseres pesados y micro de los Clan; Rifles Gauss (normal, ligero, pesado), Ultra AC y LB-X de las dos tecnologías, MRM 10-40, Streak SRM de la Esfera Interior, SRM/LRM/MG Clan y ATM 3-12; ametralladoras ligera y pesada y lanzallamas. Tabla de clúster completa (calibres 3, 7, 9, 12, 30 y 40).
Reglas nuevas en combate: MRM +1 al impacto, Heavy Gauss con daño por banda de distancia (25/20/10), Ultra AC que se atasca con un 2 natural al disparar doble, LB-X con munición de clúster contra infantería y vehículos (−1 al impacto) y proyectil sólido contra mechs, lanzallamas (+2 de calor al objetivo mech), ATM en paquetes de 5 puntos.
El catálogo (`tools/gen-mechs.py`) usa ahora el equipo real de cada chasis (antes se aproximaba a 30 armas) y guarda también su equipo no-arma (`eq`: CASE, TAG, Artemis, ECM, sonda Beagle, C3, MASC, adquisición de blancos…); los Clan llevan CASE de serie. Aproximaciones que quedan: las armas de un solo disparo se omiten, las AC rotativas se tratan como Ultra (RAC/2→UAC/5, RAC/5→UAC/10), los MML como LRM y la plasma como PPC.

## Reglas oficiales: Fase 2 y 3
Fase 2: TC, Artemis IV, Narc, AMS, ECM, C3, TAG. Fase 3: artillería montada (Arrow IV, Thumper, Sniper, Long Tom) con dispersión y daño de área, LRM indirecto con observador. Ver `docs/GAP-REGLAS.md`.

Fase 3b: niebla de guerra, unidades ocultas (emboscadas) y sonda activa Beagle.

Fase 4: MASC, TSM y hacha.

Fase 5: disparos apuntados y cobertura parcial.

Fase 6: ataque a las piernas y enjambre de infantería/Battle Armor.

## Reglas oficiales: resumen del pase (Fases 0-7)
Base: BattleTech Compendium (+ Total Warfare para equipo posterior). Hecho: modelo de datos con tecnología IS/Clan, ~45 armas nuevas y artillería, tabla de clúster completa, construcción con ranuras (XL, endo-acero, ferro), CASE, electrónica (TC, Artemis IV, Narc, AMS, ECM, C3, TAG, sonda Beagle), fuego indirecto y artillería, niebla de guerra y unidades ocultas, MASC, TSM, hacha, disparos apuntados, cobertura parcial y ataques de infantería a las piernas/enjambre. Estado y pendientes: `docs/GAP-REGLAS.md`.

## Ciudad realista de WorldGen (novedad)
Si junto a `index.html` está `city-embed.js` (se genera con `node tools/build.js` cuando existe `worldgen/indexcity.html`), **Salir a la ciudad** abre la ciudad 3D de BattleTech WorldGen dentro de un iframe: lugares de interés, hitos, trabajos locales (📄) y encargos de habilidad (❗, con su 🎯) se colocan en edificios reales; con **E** entras al edificio (interior caminable) y el evento se dispara dentro. El reloj, las tiradas y las escenas son las de siempre. Sin WebGL, en móvil o con el botón «Ciudad clásica» se usa la ciudad hexagonal. Detalles: `worldgen/README.md` (Pulido 74).

