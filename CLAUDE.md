# CLAUDE.md — Contexto del proyecto (léelo entero antes de tocar nada)

## Quién y cómo
- El usuario habla **español**: responde SIEMPRE en español, también en commits y comentarios.
- Si vas a tardar, manda un mensaje corto de estado al empezar: se queja cuando pasa mucho rato sin avisos.
- **La versión de PC NO puede perder calidad** (regla dura). Todo recorte va solo en el perfil móvil. Tests: `tests/desktopUnchanged.test.js` (huella del mundo) y `tests/viewerMetrics.test.js` (escena); si un cambio legítimo los altera, regenera con `WRITE_BASELINE=1`.
- **Los agentes NO hacen capturas ni lanzan Chrome/Playwright** (máquina saturada): verifican con vitest + arneses Node + `npm run build`. Las capturas las hace/mira el asistente (o el usuario en su navegador).
- Procesos en segundo plano de larga duración mueren cuando la sesión en la nube se reinicia: lanza los tests por tandas en primer plano.
- Dirección de trabajo: **primero pulir el mundo real, luego mecánicas** (trozo jugable 300×300 m: jugador, vehículo, VTOL, mech, edificio destruible; opcionalmente enlazar con el juego).
- Al terminar un bloque pregunta si seguir puliendo o pasar a mecánicas.

## Reglas duras
- **NUNCA hacer commit de `godot/`** (carpeta sin seguimiento). Usa `git add -A worldgen ':!worldgen/worldgen-standalone.html'` o añade rutas concretas.
- Los mensajes de commit terminan con dos líneas:
  `Co-Authored-By: Claude <noreply@anthropic.com>` y la línea de sesión si existe.
- **Solo recursos CC0** para modelos/texturas de terceros (acreditar autor en README). No generar modelos con IA. No iniciar sesión en Meshy en nombre del usuario. Excepción: logos de facciones aportados por el usuario.
- Todo lo demás se hace de forma procedural (geometría propia).

## Qué hay en el repo
1. **Juego BattleTech** (un único HTML, artefacto de Claude): campaña FASA con smoke tests (763/763). Artefacto "BattleTech" (slug `c0edb258-89a3-4324-a70c-a2478d1717b9`). No tocar sin que lo pida.
2. **BattleTech WorldGen** (`worldgen/`): generador independiente de mundo 3D, Vite 5 + vitest 2 + three ^0.160, ES modules. **Es el foco actual.** Dos artefactos: "BattleTech WorldGen" (slug `9990d8c8-e042-4b84-b21f-270cbf7e04b4`, PC) y "BattleTech WorldGen (móvil)" (slug `b67222d2-da1b-441b-8ceb-be35fb4d44f8`, `indexphone.html`).
3. `godot/` (no versionar).

## WorldGen: cómo trabajar
- Comandos (en `worldgen/`): `npm install`, `npm run dev` (abre `/dev.html`), `npx vitest run` (~25 ficheros, ~370 tests; tarda ~10 min en 2 núcleos), `npm run build` (genera `worldgen/index.html` y `worldgen/indexphone.html`, ambos autocontenidos de ~3,1 MB; son artefactos generados: no editar a mano; se commitean en main).
- Pruebas visuales: Playwright + Chrome (swiftshader, ~20 fps, ~4 min por captura con la máquina cargada). Globales de página: `world`, `viewer` (`viewer.setCamera('fly',true)`, `viewer.pos.set(x,y,z)`, `viewer.yaw`, `viewer.pitch`, `viewer.lodK=8`). Selectores: `#faction`, `#tod`, `#quality`, `#seed`, botón "Generar".
- Mundo determinista por semilla, 1800 m, 5 facciones. `world.drive` = 'right'|'left' (derecha: steiner, marik, liao; izquierda: kurita, davion). Distritos Voronoi; carreteras por A*; ~60 arquetipos en `src/buildingGeo.js` (+ `antiguosGeo.js`, `identityGeo.js`, `mallGeo.js`, `bridgeGeo.js`); rotondas (`roundabout.js`, criterio A: >=4 ramas/3 calles; criterio B: cruces de dos vías multicarril); tráfico con carriles, sentidos únicos, aparcamiento, puentes, rotondas, giros en U de tres puntos; tiendas en todos los lados con calle; compradores; farmland/río opcional; flores.
- README.md es el diario "Pulido N" (hasta el 54). `IDENTIDAD.md` audita la identidad por facción.
- README.md es el diario "Pulido N" (hasta el 52). `IDENTIDAD.md` audita la identidad por facción.
- README.md es el diario "Pulido N" (hasta el 55). `IDENTIDAD.md` audita la identidad por facción.
- Identidad por facción: Davion castillo normando con explanada y carretera perimetral irregular + catedral gótica en eje; Kurita recintos ceremoniales, núcleo imperial `jp_palace_compound` y avenida con torii, terrazas; Steiner barroco y ejes industriales; Marik barrios con estilo dominante distinto y parlamento; Liao avenida ceremonial de 28 m con pailou. Puentes por facción (`bridgeGeo.js`: madera Kurita, piedra Liao/Davion, cercha Steiner, colgante Marik).
- README.md es el diario "Pulido N" (hasta el 56). `IDENTIDAD.md` audita la identidad por facción.
- Identidad por facción: Davion castillo normando con explanada y carretera perimetral irregular + catedral gótica en eje; Kurita recintos ceremoniales, núcleo imperial `jp_palace_compound` y avenida con torii, terrazas; Steiner barroco y ejes industriales; Marik barrios con estilo dominante distinto y parlamento; Liao avenida ceremonial de 28 m con pailou y palacio imperial como complejo palacial de 120x144 m (Pulido 56: `src/palaceGeo.js`, `palaceCompound.js`, `palaceLights.js`; ~46 k tris en PC, versión `lite` móvil con `b.lite`, `A.raw`/`A.noL1` en `buildingGeo.mk`, arnés `scripts/palaceMetrics.mjs`, tests `palace*.test.js`; `imperial_palace` solo cambia los hashes de Liao). Puentes por facción (`bridgeGeo.js`: madera Kurita, piedra Liao/Davion, cercha Steiner, colgante Marik).
- Móvil: `src/mobileProfile.js`, `mainPhone.js`, `phone.html`, `vite.phone.config.js`; niveles 0 (alto, por defecto), 1 (seguro = perfil de Pulido 47, debe quedar idéntico), 2 y 3; escalado dinámico; objetivo Redmi 13 (Mali-G52): 30 fps. Parámetros `?movil=1&nivel=&fps=1`. En Chrome Android con "Sitio para ordenadores" activado falla WebGL: desmarcarlo.
- LOD de edificios por chunk de 200 m: la versión LOD1 conserva solo las 2 primeras piezas + `A.l1` + (hitos) piezas grandes >5,5 m.
- Publicar los artefactos (solo desde Claude en la nube con la herramienta de artefactos): `publish_files` con `as: index.html` y la ruta de `worldgen/index.html` (PC) o `worldgen/indexphone.html` (móvil), mode patch, base_version = última versión (`get_artifact`). Decir "he actualizado/creado el artefacto", nunca "publicado". Si trabajas en local sin esa herramienta, haz commit/push y avisa de que hay que actualizar el artefacto desde la nube.
- Repo: `DavidSotoDalmau/BattleTechWorldFanGame`, rama `main`. Trabajo en paralelo con `git worktree add -b wg-<tarea> /home/claude/wt-<tarea> main` + enlace simbólico de `worldgen/node_modules`; fusionar con `git merge --no-edit`; conflictos habituales solo en `README.md` (conservar ambos lados) y a veces `viewer.js`/`world.js`/`buildings.js`; regenerar `index.html` con `npm run build` tras fusionar.

## Decisiones de diseño ya tomadas (no las deshagas)
- Puertas a nivel de calle; ventanas con horario; sin ventanas en techos; vallas continuas con hueco de puerta; caminos de losas hasta la acera.
- Coches: modelos variados (8), giros en U con tres puntos, semáforos antes del paso de peatones, aparcamiento solo en calles >= 9 m, el coche de cabeza reserva el cruce, rotondas sin semáforos y sin giro en U dentro, conducción por `world.drive`.
- Puentes solo de orilla a orilla (con ambos extremos en tierra y conectados).
- Espaciopuerto (`landing_pad`): radio 130, valla con puerta y garita, zona dura sin carreteras, cerca de hangares/almacenes, calzada de acceso.
- Calles: fuera del casco antiguo en cuadrícula con diagonales; mallas de ejes ceremoniales por facción.

- Aerodromos (Pulido 50): la ciudad (cuadrado 1800 m) NO se toca; los aerodromos viven en **periferias** (`terrain.exts`, parches pegados al borde, terreno = `baseHeight(seed,x,z)` fundido a una meseta, `terrain.inWorld`) generadas al final de `worldSteps` con RNG propio `S('airfield')` y nunca en móvil. `world.airfields`, `spawns.runway`, `config.airfield=false` = ciudad sola. `worldDigest` ignora `spawns.runway`; `viewerMetrics.test.js` mide la ciudad con `{airfield:false}` (línea base intacta) y `airfieldScene.test.js` mide las piezas nuevas. No alteres `heightAt` dentro de la ciudad ni consumas RNG antiguo.

- Locales de ocio (Pulido 54): `src/venues.js` (planificación pura, RNG `S('venues')`, `world.venues`), `venueGeo.js` (fachadas y edificio `venue`), `venueMesh.js` (mobiliario, rótulos, clientes, rayos); fachadas emisivas dentro de `commercialLights.js`. `config.venues=false` = ciudad de antes (`noVenuesHash.json`). Móvil: solo nivel 0 (`MOBILE_HIGH.venues`).
- Parques y fuentes (Pulido 52): `world.parks` (3-12 por ciudad, 9 estilos: barrio, plaza_fuente, parterre, zen, chino, estanque, soportales, arboreto, deportivo; 7 fuentes: tiered, bowl, statue, jets, cross, rock, tsukubai) los planifica `src/parks.js` (RNG propio `S('parks')`, al final de `worldSteps` tras los props y antes de los aerodromos; sustituyen solares retirando edificios y props que tocan) y los dibuja `src/parkGeo.js` (`buildParksGroup`, `islandDecor(kind, rng)` para rotondas: aun sin integrar). `config.parks=false` = ciudad de antes exacta: `desktopUnchanged`, `viewerMetrics` y `airfieldScene` usan `parks:false` (lineas base SIN regenerar). Movil: solo nivel 0 (`MOBILE_PROFILE` no tiene `parks`), <=6 parques de bolsillo `lite` (arboles dentro de la malla, sin props). En distritos comerciales solo en solares libres (no romper frentes continuos).

## Pendiente
- Palacio imperial de Liao (Pulido 56, rama `wg-palacio`): falta revisión visual (tejados curvos, color de tejas, celosías, rampa de dragón, halos nocturnos) y fusionar a main (regenerar `index.html`/`indexphone.html`; conflictos posibles en `viewer.js`, `world.js`, `landmarks.js`, `factions.js`). Emblemas de otras facciones con poco detalle (sin tocar): Marik parlamento/renacentista, Steiner barroco, Davion castillo/catedral.
- Puerto (Pulido 55): si hay mar (`terrain.coastX`; Marik de serie, `config.sea=true|false|'auto'`) `planPort` (`src/port.js`, malla en `src/portGeo.js`, RNG `S('port')`) nivela terreno, retira lo afectado y construye muelle, grúas, contenedores, naves, faro y acceso. Nunca en móvil. `config.port=false` = ciudad antigua exacta (`desktopHash.json` de Marik); Marik con puerto tiene `tests/fixtures/portHash.json`. No toques `heightAt` fuera de la huella ni el RNG antiguo. Medidas: `node scripts/portMetrics.mjs`.

## Pendiente
- Puerto (Pulido 55): falta revisión visual (barcos, grúas, faro, rompeolas, desmonte) y fusionar a main (regenerar `index.html`/`indexphone.html`); `planPort` cuesta ~+12-15 % de generación (objetivo 8 %): cachear evaluación de candidatos; 3/15 combinaciones con `sea:true` sin tramo válido.
- Aerodromos (Pulido 50, hecho en `wg-aeropuerto`): falta revisión visual (marcas, números, luces, terminales por facción, costura terreno-periferia) y fusionar a main (regenerar `index.html`/`indexphone.html`). Siguiente: pilotar cazas/VTOL sobre `world.airfields` (`onRunway`, `spawns.runway`, `viewer.toRunway`).
- Planeta completo con generación al acercarse (la ciudad se incrusta en el terreno global, no al revés): prototipo del planeta primero.
- Revisión visual de locales de ocio (Pulido 54: fachadas, rótulos, rayos de discoteca, clientes).
- Parques (Pulido 52): falta revisión visual (todos los estilos, fuentes, agua/chorros, costura terreno-parque, flores de parterres, pockets de movil) e integrar `islandDecor` en las rotondas (`roundaboutMesh.js`, otro agente); peatones/compradores aun no cruzan parques.
- Revisión visual de rotondas multicarril, puentes, núcleo Kurita, avenida Liao, tiendas, edificios antiguos, luces comerciales móvil.
- Tráfico: atascos en cruces (liao 12), peatones no cruzan calles anchas, 79 solapes de aparcados davion 15.
- Hito posterior: mecánicas del trozo jugable (300×300 m: jugador, vehículo, VTOL, mech, edificio destruible).
