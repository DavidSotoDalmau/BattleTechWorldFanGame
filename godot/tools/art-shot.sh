#!/bin/bash
# Uso: SHOT_MODE=mech SHOT_KEY=AS7D godot/tools/art-shot.sh [salida.png] [ancho alto]
set -e
OUT="${1:-/tmp/art.png}"; RW="${2:-1280}"; RH="${3:-720}"
SRC="$(cd "$(dirname "$0")/.." && pwd)"; W="/tmp/work-art"; GODOT="${GODOT_BIN:-/tmp/godot/Godot_v4.4.1-stable_linux.x86_64}"
mkdir -p "$W"; for d in scripts tests data scenes models shaders assets; do rm -rf "$W/$d"; done
(cd "$SRC" && tar cf - --exclude=.godot --exclude=build .) | (cd "$W" && tar xf -)
timeout 240 "$GODOT" --headless --path "$W" --editor --quit >/dev/null 2>&1 || true
SHOT_OUT="$OUT" timeout 200 xvfb-run -a -s "-screen 0 ${RW}x${RH}x24" "$GODOT" --path "$W" --rendering-method gl_compatibility --resolution ${RW}x${RH} res://tests/art/shot.tscn 2>&1 | grep -v "^\s*$" | grep -v "ALSA\|alsa\|V-Sync\|set_use_vsync\|TAA\|viewport_set_use_taa\|audio\|Mesa\|^Godot Engine" | head -${SHOT_LINES:-40}
