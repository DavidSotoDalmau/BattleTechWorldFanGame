#!/bin/bash
# Uso: godot/tools/battle-shot.sh <init|move|reach|fire|air|report|result> [salida.png] [ancho alto]  (env: BT_SEED, BT_BIOME, BT_URBAN=1)
set -e
STEP="${1:-move}"; OUT="${2:-/tmp/battle_$STEP.png}"; RW="${3:-1920}"; RH="${4:-1080}"
SRC="$(cd "$(dirname "$0")/.." && pwd)"; W="/tmp/work-battle-shot"; GODOT="${GODOT_BIN:-/tmp/godot/Godot_v4.4.1-stable_linux.x86_64}"
mkdir -p "$W"; for d in scripts tests data scenes models assets; do rm -rf "$W/$d"; done
(cd "$SRC" && tar cf - --exclude=.godot --exclude=build .) | (cd "$W" && tar xf -)
timeout 240 "$GODOT" --headless --path "$W" --editor --quit >/dev/null 2>&1 || true
SHOT_STEP="$STEP" SHOT_OUT="$OUT" timeout 150 xvfb-run -a -s "-screen 0 ${RW}x${RH}x24" "$GODOT" --path "$W" --rendering-method gl_compatibility --resolution ${RW}x${RH} res://tests/battle/shot.tscn 2>&1 | grep -v "^\s*$" | head -40
