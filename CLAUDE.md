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
- README.md es el diario "Pulido N" (hasta el 49). `IDENTIDAD.md` audita la identidad por facción.
- Identidad por facción: Davion castillo normando con explanada y carretera perimetral irregular + catedral gótica en eje; Kurita recintos ceremoniales, núcleo imperial `jp_palace_compound` y avenida con torii, terrazas; Steiner barroco y ejes industriales; Marik barrios con estilo dominante distinto y parlamento; Liao avenida ceremonial de 28 m con pailou. Puentes por facción (`bridgeGeo.js`: madera Kurita, piedra Liao/Davion, cercha Steiner, colgante Marik).
- Móvil: `src/mobileProfile.js`, `mainPhone.js`, `phone.html`, `vite.phone.config.js`; niveles 0 (alto, por defecto), 1 (seguro = perfil de Pulido 47, debe quedar idéntico), 2 y 3; escalado dinámico; objetivo Redmi 13 (Mali-G52): 30 fps. Parámetros `?movil=1&nivel=&fps=1`. En Chrome Android con "Sitio para ordenadores" activado falla WebGL: desmarcarlo.
- LOD de edificios por chunk de 200 m: la versión LOD1 conserva solo las 2 primeras piezas + `A.l1` + (hitos) piezas grandes >5,5 m.
- Publicar los artefactos (solo desde Claude en la nube con la herramienta de artefactos): `publish_files` con `as: index.html` y la ruta de `worldgen/index.html` (PC) o `worldgen/indexphone.html` (móvil), mode patch, base_version = última versión (`get_artifact`). Decir "he actualizado/creado el artefacto", nunca "publicado". Si trabajas en local sin esa herramienta, haz commit/push y avisa de que hay que actualizar el artefacto desde la nube.
- Repo: `DavidSotoDalmau/BattleTechWorldFanGame`, rama `main`. Trabajo en paralelo con `git worktree add -b wg-<tarea> /home/claude/wt-<tarea> main` + enlace simbólico de `worldgen/node_modules`; fusionar con `git merge --no-edit`; conflictos habituales solo en `README.md` (conservar ambos lados) y a veces `viewer.js`/`world.js`/`buildings.js`; regenerar `index.html` con `npm run build` tras fusionar.

## Decisiones de diseño ya tomadas (no las deshagas)
- Puertas a nivel de calle; ventanas con horario; sin ventanas en techos; vallas continuas con hueco de puerta; caminos de losas hasta la acera.
- Coches: modelos variados (8), giros en U con tres puntos, semáforos antes del paso de peatones, aparcamiento solo en calles >= 9 m, el coche de cabeza reserva el cruce, rotondas sin semáforos y sin giro en U dentro, conducción por `world.drive`.
- Puentes solo de orilla a orilla (con ambos extremos en tierra y conectados).
- Espaciopuerto (`landing_pad`, Pulido 53): hito `dropport` radio **180**, huella **280 x 180 m** (`w`/`d` en `factions.js`), disposicion pura en `src/padLayout.js` (`padLayout`, `padMetrics`): DOS circulos de aterrizaje con anillo de radio 55 m (diametro 110; una DropShip Leopard CV 70,2 x 53 m, diagonal 88 m, cabe con >= 10 m por lado), >= 20 m libres entre anillos (calle de rodadura central de 12 m), torre/radar/mastiles/depositos/farolas a >= 15 m del anillo, numeros de plataforma 1 y 2 pintados y silueta discontinua de una Leopard (65,5 x 51,6 m) en el circulo 1. Si la huella no da para dos circulos grandes, `padLayout` pone 1 grande + 1 pequeno (modular; hoy no se usa). Valla con puerta y garita (+z local), zona dura sin carreteras, anillo de hangares/almacenes a `radius+55..175` (los mas cercanos primero), calzada de acceso (`padAccess.js`, margen 10 m). **Ninguna calzada, taxiway, acceso ni rampa pisa el rectangulo vallado + 6 m** (salvo el corredor recto de la puerta): `twy_f_pad` (airfield.js `route`) lo trata como obstaculo; medido con `tests/helpers/padMeasure.js` (`padIntrusions`) y `tests/padScale.test.js`. Arneses: `scripts/padScale.mjs` (antes/despues y cruces), `scripts/padSeeds.mjs` (solar en 5 facciones x 23 semillas). Presupuesto: <= 12.308 triangulos (el pad anterior).
- Calles: fuera del casco antiguo en cuadrícula con diagonales; mallas de ejes ceremoniales por facción.

- Aerodromos (Pulido 50): la ciudad (cuadrado 1800 m) NO se toca; los aerodromos viven en **periferias** (`terrain.exts`, parches pegados al borde, terreno = `baseHeight(seed,x,z)` fundido a una meseta, `terrain.inWorld`) generadas al final de `worldSteps` con RNG propio `S('airfield')` y nunca en móvil. `world.airfields`, `spawns.runway`, `config.airfield=false` = ciudad sola. `worldDigest` ignora `spawns.runway`; `viewerMetrics.test.js` mide la ciudad con `{airfield:false}` (línea base intacta) y `airfieldScene.test.js` mide las piezas nuevas. No alteres `heightAt` dentro de la ciudad ni consumas RNG antiguo.

## Pendiente
- Aerodromos (Pulido 50, hecho en `wg-aeropuerto`): falta revisión visual (marcas, números, luces, terminales por facción, costura terreno-periferia) y fusionar a main (regenerar `index.html`/`indexphone.html`). Siguiente: pilotar cazas/VTOL sobre `world.airfields` (`onRunway`, `spawns.runway`, `viewer.toRunway`).
- Planeta completo con generación al acercarse (la ciudad se incrusta en el terreno global, no al revés): prototipo del planeta primero.
- Revisión visual de rotondas multicarril, puentes, núcleo Kurita, avenida Liao, tiendas, edificios antiguos, luces comerciales móvil.
- Tráfico: atascos en cruces (liao 12), peatones no cruzan calles anchas, 79 solapes de aparcados davion 15.
- Hito posterior: mecánicas del trozo jugable (300×300 m: jugador, vehículo, VTOL, mech, edificio destruible).
