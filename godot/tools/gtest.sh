#!/bin/bash
# Uso: godot/tools/gtest.sh <modulo> <escena de prueba res://tests/...tscn>
# Copia el proyecto a /tmp/work-<modulo> (así varios agentes no se pisan la caché .godot), importa y ejecuta la escena sin ventana.
set -e
ulimit -c 0  # sin volcados de memoria (un fallo al cerrar llegó a llenar el disco)
MOD="$1"; SCENE="${2:-res://tests/core_test.tscn}"
SRC="$(cd "$(dirname "$0")/.." && pwd)"
W="/tmp/work-$MOD"; GODOT="${GODOT_BIN:-/tmp/godot/Godot_v4.4.1-stable_linux.x86_64}"
mkdir -p "$W"; for d in scripts tests data scenes models; do rm -rf "$W/$d"; done
(cd "$SRC" && tar cf - --exclude=.godot --exclude=build .) | (cd "$W" && tar xf -)
timeout 240 "$GODOT" --headless --path "$W" --editor --quit >/dev/null 2>&1 || true
timeout 300 "$GODOT" --headless --path "$W" "$SCENE" 2>&1 | grep -v "^\s*$"
