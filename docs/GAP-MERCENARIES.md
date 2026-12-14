# Estudio de diferencias: BattleTech Mercenaries (caja 2023, «Chaos Campaign: Mercenaries») frente al juego

Fecha: 2026-12-14 · Fuente: Mercenaries Rulebook (Catalyst, 1.ª impresión, 37 pp.; PDF con texto). Paginación impresa.
Aviso de alcance: **no es el antiguo suplemento «Mercenaries» de FASA** sino el reglamento de la caja Mercenaries (2023): Battlefield Support (Assets/Strikes), construcción de fuerza por BV y una **campaña abstracta** («Chaos Campaign») con Puntos de Apoyo (SP) en lugar de C-bills. Sirve como referencia de estructura económica y de reputación, no de cifras absolutas.

## 1. Qué contiene
- **Battlefield Support (pp. 4-16)**: Assets (vehículos, infantería, emplazamientos con ficha: MP, TMM, alcance corto/medio/largo, habilidad, coste) y Strikes (aire ofensivo/defensivo, artillería, minas) con tabla de resolución a 2D6 y grupos de daño de 5 puntos. Coste en BSP; 1 BSP = 20 BV. Presupuestos: menor 64, moderado 96, pesado 128, máximo 192 BSP.
- **Construcción de fuerza (p. 16-17)**: reparto por coste o por BV. Inicio de mercenario: **3.000 BV (1-2 mechs)**, habilidad base 4/5 con 2 avances, 32 BSP por pista + BV no usado/20, **Warchest 3.000 SP**, Reputación 1, Escala 1.
- **Campaña (pp. 17-37)**: contratos con **Base Pay ≈ 500 SP/mes** (100 %), mantenimiento **500 SP/mes** (× Escala) aunque no haya contrato, **Combat Pay** = Base Pay por pista (×1,5 si se cumplen todos los objetivos, ×0,5 si se pierde sin romper contrato), transporte 300 SP (50 + 50 por salto), cláusulas de **Soporte** (reparaciones, pérdidas), **Salvamento** (porcentaje o «Exchange» = ¼ del valor), **Mando** (independiente, enlace, casa, integrado), **Reputación** (+1 por pista ganada, −1 por perdida, −3 por romper contrato; mejora las condiciones negociadas), pistas con objetivos y puntos de victoria, entre pistas reparaciones/formación/entrenamiento con coste en SP, cambios de Escala.
- **Pistas tipo (pp. 27-30)**: Defender (aguantar 8 turnos con ≥50 % de la fuerza y a ≤4 hexes de la línea central), Meeting Engagement (destruir/inutilizar la mitad), Strike (edificios; HQ oculto; escaneo), Objective Raid (cargar componentes; capacidad por peso), con puntos de victoria por objetivo.
- **Destruido vs. realmente destruido (p. 31)**: un mech solo se pierde para siempre si se elimina la estructura interna del torso central; lo demás (cabeza, piernas, motor, piloto muerto) se repara entre pistas.
- **Mensaje de diseño («Of Mercenary Mind»)**: no se premia destruir al rival sino cumplir lo pactado y no perder más de lo que te pagan; ceder el campo y el rescate de mechs capturados son parte del juego.

## 2. Comparación con el juego
| Tema | Mercenaries 2023 | Juego actual | Diagnóstico |
|---|---|---|---|
| Margen económico | Base Pay ≈ mantenimiento (margen ~0 con 100 %); la ganancia viene de bonus de combate, salvamento y negociación | Ingreso 1,0-1,75 M C por contrato frente a ~70 k C/mes de nómina y ~8 % en reparaciones (margen ≈ 90 %, E3) | **Margen demasiado alto** mientras se gana; faltan sumideros |
| Pago mensual por contrato | Base Pay mensual aunque no haya combate (garantiza el mantenimiento) | Pago único por misión al ganar | Hace la economía muy volátil; falta pago base mensual |
| Perder | Se cobra ½ del Combat Pay si no se rompe contrato; reputación −1 | Contrato anulado, fianza perdida, reputación −5/−8, sin pago | Derrota mucho más dura que la canónica |
| Reputación | ±1 por pista; −3 por romper contrato; mejora cláusulas negociables | +3 victoria, +5 contrato completo, −5/−8 derrota; efecto sobre pago/ofertas (`repMul`) | Escala distinta; falta negociación de cláusulas |
| Cláusulas de contrato | Base Pay %, Mando, Soporte (reparaciones/pérdidas), Salvamento (% o Exchange), Transporte | Salvamento y transporte (`c.salv`, `c.trans`), fianza; sin cláusulas de soporte ni mando | Faltan Soporte y Mando como decisiones |
| Pérdida de unidades | «Destruido» ≠ «realmente destruido»: solo CT destruido es irreparable | Un mech destruido se elimina de la lanza y se recuperan piezas | **Muy severo**: debería haber estado «inutilizado» reparable |
| Límite de fuerza por misión | 3.000 BV por pista (Escala 1) | La IA escala la fuerza enemiga con la tuya (DIFF) y se despliegan hasta 4 mechs | No hay tope por BV; relacionado con E4 |
| Objetivos y puntos | Pista exitosa = más puntos de victoria que el rival; objetivos por pista (destruir 75 %, mantener, cargar componentes, etc.) | Victoria = eliminar/expulsar al enemigo (o sobrevivir 8 turnos) | Faltan objetivos con puntos (defensa «mantén posición» ayudaría) |
| Apoyo de campo | Strikes y Assets como compra de BSP por pista (aire, artillería, minas, vehículos) | Apoyo aéreo, artillería y minas existen con reglas propias (AeroTech/TO) | Podría unificarse con presupuesto de apoyo por misión |
| Mantenimiento | 500 SP/mes fijos × Escala, pagado incluso sin contrato | 250 C/t/mes + 1.500 piloto + 1.000 técnico (~70 k para 4 mechs) | Estructura distinta; el juego sí cobra mantenimiento mensual |

## 3. Recomendaciones (para E3/F3, sin implementar)
1. **Pago base mensual en contratos** (Base Pay) que cubra el mantenimiento, y **bonus de combate por misión** (×1,0 victoria, ×1,5 todos los objetivos, ×0,5 si se pierde sin romper contrato); bajar el pago por misión para mantener la economía equivalente. Efecto: margen más estable y derrota menos catastrófica.
2. **Estado «inutilizado» para mechs**: solo se pierde definitivamente el mech con torso central destruido (o decisión del jugador); cabeza/motor/giróscopo/piernas pasan a pecio reparable con coste y tiempo. Esto es la mayor palanca de equilibrio y fidelidad frente al espiral de muerte observado en E3.
3. **Cláusulas negociables** (Base Pay %, Soporte, Salvamento, Mando) con la reputación como moneda; hoy solo salvamento y transporte.
4. **Reputación más gradual** (±1 por misión, −3 por romper contrato) o mantener la actual pero que afecte a las cláusulas.
5. **Tope por BV** por misión y valor de batalla común (E4): permite equilibrar mechs/vehículos/infantería/cazas y los Strikes (1 BSP = 20 BV).
6. **Objetivos con puntos** para defensa y raid (mantener a ≤4 hexes de la línea central, cargar componentes) en lugar de «sobrevivir 8 turnos».
7. **Presupuesto de apoyo por misión** (BSP) para vincular aire/artillería/minas/vehículos con la economía (equivalentes a los Strikes de la tabla p. 12: aire ligero 9 BSP, bombardeo pesado 20, artillería 12-28, minas 4-12).

## 4. Datos útiles de referencia
- Strikes (BSP/BV): Bluff 5/100; Air Strike ligero 9/180 (TN 5, 2 grupos); Bombardeo ligero 12/240 (TN 6, 3); Air Strike pesado 16/320 (TN 6, 4); Bombardeo pesado 20/400 (TN 7, 6); Strafing 22/440 (TN 7, 3, 1-5 hexes); Cobertura aérea ligera 5/100 y pesada 8/160; Artillería Thumper 12/240 (TN 8, 3/1), Sniper 18/360 (4/2), Long Tom 28/560 (5/3/1); Minas ligera 4/80 (TN 9, 2), media 8/160 (TN 8, 4), pesada 12/240 (TN 7, 6). Un grupo de daño = 5 puntos. Artillería: 5 hexes preplanificados por selección (aciertan solos), llega al turno siguiente, +spotter −2, dispersa 1 hex por punto de margen de fallo; despejar minas: 5+.
- Skill base 4/5; Green 5/6; Regular 4/5; Veteran media ≤3; Heroic media ≤1. Pistas de 8-12 turnos.
