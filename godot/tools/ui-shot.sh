#!/bin/bash
# Uso: godot/tools/ui-shot.sh <pantalla> [idioma] [salida.png] [ancho alto]
# Copia el proyecto a /tmp/work-ui (como gtest.sh), importa y captura con xvfb (gl_compatibility).
set -e
SCR="${1:-company}"; LANGV="${2:-es}"; OUT="${3:-/tmp/ui_$SCR.png}"; RW="${4:-1920}"; RH="${5:-1080}"
SRC="$(cd "$(dirname "$0")/.." && pwd)"; W="/tmp/work-ui"; GODOT="${GODOT_BIN:-/tmp/godot/Godot_v4.4.1-stable_linux.x86_64}"
mkdir -p "$W"; for d in scripts tests data scenes models assets; do rm -rf "$W/$d"; done
(cd "$SRC" && tar cf - --exclude=.godot --exclude=build .) | (cd "$W" && tar xf -)
timeout 240 "$GODOT" --headless --path "$W" --import >/dev/null 2>&1 || true
SHOT_SCREEN="$SCR" SHOT_LANG="$LANGV" SHOT_OUT="$OUT" timeout 120 xvfb-run -a -s "-screen 0 ${RW}x${RH}x24" "$GODOT" --path "$W" --rendering-method gl_compatibility --resolution ${RW}x${RH} res://tests/ui/shot.tscn 2>&1 | grep -v "^\s*$" | head -40
