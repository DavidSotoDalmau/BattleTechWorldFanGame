#!/bin/bash
# Comprueba que compilan los scripts de arte (rápido, sin renderizar).
SRC="$(cd "$(dirname "$0")/.." && pwd)"; W="/tmp/work-art"; GODOT="${GODOT_BIN:-/tmp/godot/Godot_v4.4.1-stable_linux.x86_64}"
mkdir -p "$W"; for d in scripts tests data scenes models shaders assets; do rm -rf "$W/$d"; done
(cd "$SRC" && tar cf - --exclude=.godot --exclude=build .) | (cd "$W" && tar xf -)
timeout 240 "$GODOT" --headless --path "$W" --editor --quit 2>&1 | grep -E "SCRIPT ERROR|Parse Error|Compile Error|at: GDScript" | head -${1:-30}
