# RPG · ciudades jugables (en primera persona)

Proyecto independiente dentro del repo; reutiliza `../worldgen/src` (ciudad, interiores, modo `Play`, combate a pie). Diseño completo: [DISEÑO.md](DISEÑO.md).

- `src/character.js` atributos, habilidades, XP/nivel, tiradas · `src/combat.js` escalado por nivel · `src/terminal.js` informática · `src/stealth.js` detección · `src/items.js` tienda/equipo · `src/loot.js` botín · `src/interiorFight.js` + `src/interiorPlay.js` combate en interiores · `src/cityPlan.js` plan de toda la ciudad · `src/rpgPlay.js` enlace con `Play` (HUD, ficha, terminales).
- Tests: `cd rpg && npx vitest run` (usa `node_modules` de worldgen vía enlace simbólico: `ln -s ../worldgen/node_modules rpg/node_modules`).
- Ejecutar: `cd rpg && npx vite` → `/index.html` (o `?auto=1&clase=hacker&semilla=7`). Compilar: `npm run build` (genera `rpg/index.html` autocontenido, que SÍ se commitea: GitHub Pages lo sirve tal cual; el `index.html` NO se edita a mano).
- Controles: WASD/ratón, **Tab** ficha, **E** terminal/coches, **Ctrl/C** agacharse, **V** vista, **M** mapa, **Q** botiquín, **R** recargar, **1-5** arma.
