#!/bin/bash
# Prueba de integración completa; falla también si aparece algún SCRIPT ERROR / ERROR: en la salida.
D="$(cd "$(dirname "$0")/.." && pwd)"
"$D/tools/gtest.sh" game res://tests/game/run.tscn "$@" | tee /tmp/game-test.txt | grep -E "✗|SCRIPT ERROR|ERROR:|fallos|TODO OK"
! grep -qE "SCRIPT ERROR|ERROR:" /tmp/game-test.txt && grep -q "TODO OK" /tmp/game-test.txt
