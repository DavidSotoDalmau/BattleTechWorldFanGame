# BattleTech HD (Godot 4) · versión Windows

Rama `windows-hd`. Reescritura del juego en **Godot 4.4** (Forward+, Vulkan/D3D12) con gráficos 3D reales a alta resolución. El juego web (carpeta raíz) sigue intacto y es la referencia de reglas.

## Estado (v0.1, base técnica)
- `data/*.json`: reglas del juego web exportadas (47 mechs, armas, vehículos, infantería, DropShips, biomas). Se regeneran con `npm run build && node godot/tools/export-data.js`.
- `scripts/hex.gd`: cuadrícula hexagonal axial idéntica a la web (distancia, vecinos, conversión mundo↔hex).
- `scripts/terrain.gd`: terreno 3D con relieve por ruido, agua, rocas, bosque instanciado (MultiMesh) y paleta por bioma.
- `scripts/mech_builder.gd` + `mech_rig.gd`: mechs articulados generados por código desde los datos (tonelaje → escala y proporciones, armas reales por localización, materiales PBR, paletas de casa/camuflaje) con ciclo de marcha.
- **Modelos propios (mezcla):** si existe `models/mechs/<CLAVE>.glb` (p. ej. `LCT1V.glb`) o `models/mechs/<Nombre>.glb` (`Locust.glb`), se usa en lugar del procedural.
- `scripts/battle.gd`: escena de demostración con iluminación HDR (sol con sombras en cascada, SSAO, SSR, SSIL, glow, niebla, ACES), cámara orbital, selección y movimiento.

## Cómo probar
```
godot --path godot                                   # jugar la demo (Windows/Linux/Mac)
godot --headless --path godot res://tests/selftest.tscn    # pruebas sin ventana
```
Exportar: preset "Windows Desktop" en `export_presets.cfg` (necesita las plantillas de exportación de Godot 4.4).

## Hoja de ruta
1. Portar el motor de reglas (movimiento, fuego, calor, daño, localizaciones) de `src/js/core` a GDScript, con las mismas pruebas.
2. HUD de combate y hoja de unidad; animaciones de disparo, impactos, humo y explosiones (GPUParticles3D).
3. Campaña: mapa estelar, contratos, almacén, Mi unidad, política, ciudad.
4. Assets: modelos glTF de artista, texturas 4K PBR, terreno con splatmaps, sonido.
5. Instalador Windows y guardado compatible con la versión web.
