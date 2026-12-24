# CLAUDE.md — Contexto del proyecto (léelo entero antes de tocar nada)

## Quién y cómo
- El usuario habla **español**: responde SIEMPRE en español, también en commits y comentarios.
- Si vas a tardar, manda un mensaje corto de estado al empezar: se queja cuando pasa mucho rato sin avisos.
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
2. **BattleTech WorldGen** (`worldgen/`): generador independiente de mundo 3D, Vite 5 + vitest 2 + three ^0.160, ES modules. Artefacto "BattleTech WorldGen" (slug `9990d8c8-e042-4b84-b21f-270cbf7e04b4`). **Es el foco actual.**
3. `godot/` (no versionar).

## WorldGen: cómo trabajar
- Comandos (en `worldgen/`): `npm install`, `npm run dev` (abre `/dev.html`), `npx vitest run` (32/32 deben pasar), `npm run build` (= `vite build && node scripts/standalone.mjs`, genera `worldgen/index.html` **autocontenido de ~2,8 MB**, es el que sirve GitHub Pages; es un artefacto generado: no editar a mano).
- La entrada de desarrollo es `dev.html` (antes `index.html`; se renombró por un error de GitHub Pages que servía el fuente sin compilar).
- Pruebas visuales: Playwright + Chrome. Globales de página: `world`, `viewer` (`viewer.setCamera('fly',true)`, `viewer.pos.set(x,y,z)`, `viewer.yaw`, `viewer.pitch`, `viewer.lodK=8` para forzar LOD0, `viewer.simT`, `viewer.sim`). Selectores: `#faction`, `#tod` (morning/noon/sunset/night), `#quality`, `#seed`, botón "Generar". Tras mover la cámara espera ~6 s antes de capturar. En una máquina con GPU irá fluido; en renderizado por software (swiftshader) va a ~20 fps.
- Para medir simulación de tráfico no esperes tiempo real: llama `viewer.sim.stepCars(.1, t)` en bucle dentro de `page.evaluate`.
- Mundo determinista por semilla, 1800 m, 5 facciones: davion (Federated Suns), kurita (Draconis Combine), marik, liao (Capellan Confederation), steiner. Distritos Voronoi ponderados; carreteras por A*; ~40 arquetipos de edificio en `src/buildingGeo.js` con API `A.box(x,y,z,w,h,d,color,kind,ry)`, `A.cyl`, `A.cone`, `A.hip`, `A.gable`, `A.pyramid`. Kinds: `plain|win|glass|roof|wood|metal|floor|plank`. `topDark` oscurece las caras superiores de `plain`/`win` (por eso existe `floor` para suelos planos). `plank` = listones de madera con UV en metros.
- Módulos: `terrain.js`, `districts.js`, `roads.js`, `roadSdf.js`, `landmarks.js`, `buildings.js`, `buildingGeo.js`, `props.js`, `traffic.js`, `viewer.js`, `materials.js`, `factions.js`, `world.js`, `main.js`. README.md tiene el diario de "Pulido N" (hasta ahora 1–28+).
- Publicar el artefacto (solo desde Claude en la nube con la herramienta de artefactos): publicar `worldgen/index.html` con `as: index.html` sobre el slug de arriba y decir al usuario "he actualizado/creado el artefacto", nunca "publicado". Si trabajas en local sin esa herramienta, haz commit/push y avisa de que el artefacto hay que actualizarlo desde la nube.
- Repo: `DavidSotoDalmau/BattleTechWorldFanGame`, rama `main`. Para trabajar en paralelo usa `git worktree` (una carpeta/rama por tarea) y fusiona después; el único archivo que siempre entra en conflicto es `worldgen/index.html` (regenéralo con `npm run build` tras el merge, no lo resuelvas a mano).

## Decisiones de diseño ya tomadas (no las deshagas)
- Puertas: a nivel de calle; con desnivel se ponen escalones o se elige otro lado de fachada (`b.door={side,drop}`); naves industriales con portones grandes; edificios en hilera alineados; vallas continuas con hueco de puerta y cierres laterales; caminos de losas de la puerta a la acera.
- Ventanas: horario por ventana (encendido, hora de dormir, TV parpadeante); sin ventanas en techos.
- Coches: modelo con carrocería/ruedas; giros en U con maniobra de **tres puntos** (estado `u3`), nunca dar la vuelta de golpe; semáforos **antes** del paso de peatones (stop del coche en `nw/2+9.2` del nodo; poste en `mw/2+7.6`); aparcar solo en calles de ancho ≥ 9 m, carriles de circulación desplazados para no solaparse con los aparcados; coches atascados >40 s reaparecen en otro sitio; los coches no deben atravesar coches aparcados.
- Semáforos de peatones (rojo/verde/verde parpadeante), puentes solo si cruzan agua de orilla a orilla, nubes y sombras con snap de texel, siheyuan chino (muro perimetral, sala norte, alas, tres estilos de patio: zen/jardín/tatami; paredes de listones de madera).
- Espaciopuerto (`landing_pad`): radio 130 (156×130 m), pistas de ~65 m para dropships, valla con puerta y garita, **zona dura sin carreteras**, tiene que estar **cerca de hangares y almacenes** (zona industrial/militar).

## Pendiente / peticiones recientes del usuario
- Espaciopuerto Capela semilla 12 queda lejos de hangares/almacenes: obligatorio colocarlo junto a ellos; calzada de acceso hasta su puerta.
- Plantas bajas de bloques/torres: locales comerciales (frutería, ropa, telefonía…) con carteles y toldos; sin ventanas en techos de plataformas.
- Distrito comercial: tiendas, centros comerciales, muchos más peatones con bolsas entrando/saliendo de los comercios, calles con mucha más luz.
- Calles: fuera del casco antiguo rectas o con ligeras curvas, en cuadrícula con alguna diagonal; calles anchas con aparcamiento a ambos lados, de un solo sentido, o de varios carriles; recorribles de extremo a extremo.
- Río opcional (según semilla); zona agrícola fuera del núcleo urbano con granjas de animales y campos de cultivo.
- Flores realistas en parques y jardines zen; vallas de madera para casas de madera chinas/japonesas.
- Kurita: la red de coches es pequeña (20 coches tras vallar el espaciopuerto; antes 105).
- Sin verificar visualmente: monumentos tipo obelisco/estatua, puerta lateral vs hueco de valla, sombras de nubes.
- Hito posterior: mecánicas del trozo jugable.
