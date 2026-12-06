#!/bin/bash
# Uso: godot/tools/swc-shot.sh <pantalla> [idioma] [salida.png]   (pantallas: ver tests/screens_world_city/shot.gd)
set -e
SCR="${1:-city}"; LANGV="${2:-es}"; OUT="${3:-/tmp/swc_$SCR.png}"
SRC="$(cd "$(dirname "$0")/.." && pwd)"; W="/tmp/work-swc"; GODOT="${GODOT_BIN:-/tmp/godot/Godot_v4.4.1-stable_linux.x86_64}"
mkdir -p "$W"; for d in scripts tests data scenes models assets; do rm -rf "$W/$d"; done
(cd "$SRC" && tar cf - --exclude=.godot --exclude=build .) | (cd "$W" && tar xf -)
[ -d "$W/.godot" ] || timeout 240 "$GODOT" --headless --path "$W" --editor --quit >/dev/null 2>&1 || true
SHOT_SCREEN="$SCR" SHOT_LANG="$LANGV" SHOT_OUT="$OUT" timeout 120 xvfb-run -a -s "-screen 0 1920x1080x24" "$GODOT" --path "$W" --rendering-method gl_compatibility --resolution 1920x1080 res://tests/screens_world_city/shot.tscn 2>&1 | grep -v "^\s*$" | head -20
