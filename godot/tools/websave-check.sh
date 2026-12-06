#!/bin/bash
# Compatibilidad de partidas web <-> Godot. Uso: godot/tools/websave-check.sh
#  1) web -> Godot: regenera las partidas web (node) y las importa en la prueba game (t_websave).
#  2) Godot -> web: la prueba game escribe /tmp/godot-save-for-web.json; aquí la carga la web (migrate, genContracts, addDays) sin errores.
set -e
D="$(cd "$(dirname "$0")/.." && pwd)"; R="$D/.."
cd "$R"
for a in "3025 1 240" "3025 2 360" "3050 3 300" "3050 4 120"; do set -- $a; node godot/tools/export-websave.js --era $1 --seed $2 --days $3 | tail -n 1; done
"$D/tools/gtest.sh" game res://tests/game/run.tscn | tee /tmp/game-test.txt | grep -E "✗|fallos|TODO OK"
node godot/tools/export-websave.js --roundtrip /tmp/godot-save-for-web.json
