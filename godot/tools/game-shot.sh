#!/bin/bash
# Uso: godot/tools/game-shot.sh <menu|hub|contracts> [salida.png] [ancho alto]  — captura del juego integrado con xvfb (gl_compatibility)
set -e
SCR="${1:-hub}"; OUT="${2:-/tmp/game_$SCR.png}"; RW="${3:-1920}"; RH="${4:-1080}"
SRC="$(cd "$(dirname "$0")/.." && pwd)"; W="/tmp/work-game"; GODOT="${GODOT_BIN:-/tmp/godot/Godot_v4.4.1-stable_linux.x86_64}"
mkdir -p "$W"; for d in scripts tests data scenes models assets; do rm -rf "$W/$d"; done
(cd "$SRC" && tar cf - --exclude=.godot --exclude=build .) | (cd "$W" && tar xf -)
timeout 240 "$GODOT" --headless --path "$W" --import >/dev/null 2>&1 || true
SHOT_SCREEN="$SCR" SHOT_OUT="$OUT" timeout 120 xvfb-run -a -s "-screen 0 ${RW}x${RH}x24" "$GODOT" --path "$W" --rendering-method gl_compatibility --resolution ${RW}x${RH} res://tests/game/shot.tscn 2>&1 | grep -v "^\s*$" | head -20
