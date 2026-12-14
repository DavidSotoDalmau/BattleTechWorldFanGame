# Plan: equilibrio, fidelidad a las reglas e integración de módulos

Fecha: 2026-12-14 · Base: v183. Prioridades del usuario: (1) equilibrio, (2) fidelidad a las reglas de todo el juego, (3) integración de los módulos en una misma experiencia.
Manuales pendientes de leer: Mercenaries, Field Manual ComStar (escaneado), Maximum Tech, Battleforce 2.

## Línea 1 · Equilibrio (medir antes de tocar)
Hoy solo existen simulaciones AI-vs-AI (`sim2`, `asim`) y no cubren economía, campaña ni dificultad percibida.
- E1. **Banco de pruebas reproducible**: semilla fija del azar en tests y simulaciones; script único que lanza N combates por tipo de misión/dificultad/bioma y vuelca tabla (victorias, turnos, bajas, coste de reparación, beneficio). Arregla de paso los tests intermitentes.
- E2. **Objetivos de dificultad** por nivel (p. ej. fácil 85 %, normal 65 %, difícil 45 % de victoria con una lanza equilibrada) y ajustar el generador de fuerzas enemigas (`mechForce`, BV/rating) hasta cumplirlos. Hoy: terrestre ~75-100 % (demasiado fácil), cazas ~35-55 %.
- E3. **Economía de campaña**: simular 30-50 contratos seguidos con la política de compras de un jugador medio; ajustar pagos, salvamento, reparaciones, mantenimiento y precios de mercado para que el capital no diverja ni se hunda. Revisar el efecto de las reglas nuevas (más letalidad ⇒ más reparación).
- E4. **Valor de batalla (BV) real** como medida común de equilibrio (hoy `uRating`, propio). Sustituirlo o calibrarlo contra BV oficial permite equilibrar mechs, vehículos, infantería y cazas con la misma vara. (Maximum Tech/Battleforce 2 aportan tablas de BV y escala.)
Entregable: informe de equilibrio + parámetros ajustados + test de regresión de ratios de victoria con tolerancia.

## Línea 2 · Fidelidad a las reglas de todo el juego
Estado: terrestre alineado con Compendium + CityTech (fases 0-8, C1-C6 parciales); AeroTech 2 en A1-A5 parciales.
- F1. **Auditoría de regresión de reglas**: tabla «regla → implementada / simplificada / ausente» con página del manual y test que la cubre; hoy existe en `GAP-REGLAS.md` y `GAP-AEROTECH-CITYTECH.md` pero sin test enlazado ni verificación de tablas leídas por OCR parcial (calor, ataque AT2, localización). Verificar cada tabla contra imagen del libro.
- F2. **Cerrar aplazados de impacto jugable**: niveles dentro de edificios, factor de suspensión, tabla escalonada de infantería, pista de aterrizaje + huellas reales de DropShips (imágenes ya aportadas), reentrada/aterrizaje de cazas, CASE y special armor.
- F3. **Reglas de campaña con los manuales nuevos**: Mercenaries (contratos, pago, reputación, honorarios, reparaciones), ComStar (comunicaciones, ROM, mercado), Maximum Tech (equipo avanzado, tecnología por época), Battleforce 2 (escala de combate abstracto). Hacer un gap-study de cada uno como el de AeroTech/CityTech antes de implementar.
- F4. **Tecnología por época**: que el catálogo (mechs, armas, equipo) respete el año de la campaña.

## Línea 3 · Integración de módulos en una experiencia común
Hoy: combate terrestre, minijuego de cazas, apoyo aéreo, naves/warships, ciudad a pie, bases, arenas y campaña tienen interfaces y flujos distintos.
- I1. **Un único flujo de misión**: planificación → despliegue → batalla → informe → mantenimiento, con los mismos paneles para cualquier tipo de misión; los cazas y las naves entran como «activos» desplegables, no como minijuegos aparte.
- I2. **Un solo motor de dados/registro/tiradas** (hoy `r2`, `chk`, `atControl`, `evt` con formatos distintos) y misma visualización de tirada con causa y modificadores en todos los módulos.
- I3. **Unificar el mapa táctico**: caza como unidad sobre el mapa hexagonal de la batalla (A6 completo), mismas capas de niebla, línea de visión y terreno; el minijuego 2D pasa a ser el modo «espacio/gran escala».
- I4. **Guardado versionado** con migraciones, para que las estructuras nuevas no rompan partidas.
- I5. **Capa de explicación al jugador**: resumen de turno, tooltips con la regla y la tirada, glosario.

## Orden propuesto
1. E1 (semilla + banco de pruebas) y F1 (tabla de cobertura de reglas): 1-2 sesiones. Base para todo.
2. E2 + E3 + E4: 2-3 sesiones. Resultado: números ajustados con datos.
3. Gap-study de Mercenaries y Battleforce 2 (los de mayor impacto en campaña y equilibrio), luego Maximum Tech y ComStar: 1 sesión por manual.
4. I2 + I4: 1-2 sesiones (cimientos técnicos de integración).
5. F2 y I1/I3 por fases: 3-5 sesiones.
6. A7/A8 solo si se mantiene el interés aeroespacial.

## Riesgos
- Calibrar contra jugador real: las simulaciones no sustituyen la partida humana; hace falta que alguien juegue 5-10 misiones y anote sensación.
- Cambiar BV afecta a generador de fuerzas, mercado y recompensas a la vez.
- Unificar flujos toca muchos archivos (hub, batalla, minijuego, informes) y puede romper guardados.

---
## Estado de ejecución
### E1 · Semilla fija y banco de pruebas (v183, sin cambios de juego) — HECHO
- `tests/harness.js`: PRNG determinista (mulberry32); `boot(file, seed)` o variable `SEED`. `tests/smoke.js` arranca con semilla 7 por defecto: el resultado de la suite es reproducible (665/665 con las semillas 1-4 y 7 tras corregir tests frágiles que dependían del estado: impulsor de salto, IA sin repetir armas).
- `tools/bench.js` (`npm run bench -- --n 60 --seed 1 --modo tierra|aire|todo [--json]`): reinicia con semilla seed+i, agrupa por modo/tipo/dificultad y muestra victorias, derrotas, turnos medios. Resultados idénticos entre ejecuciones.
- Línea base (seed 100, n 48, tierra, IA juega por el jugador con 2 mechs aleatorios): 63 % de victorias. Por tipo: defensa 100 % (n 12), incursión ~60 % (n 21), emboscada ~40 % (n 11); contra Clan ~35 %. La dificultad (df0-2) apenas se nota: raid df0 67 %, df1 83 %, df2 43 % con n pequeño (ruido).
- Hallazgos:
  1. La dificultad no escala de forma monótona; hace falta n≥100 por celda para sacar conclusiones (E2).
  2. Las misiones de defensa son casi triviales (100 %, 8 turnos).
  3. En atmósfera (misión de ataque a tierra) un caza que no mantiene velocidad ≥1 se estrella en 3-4 turnos (regla A5): con piloto pasivo los tres cazas caen; con velocidad activa no. Falta aviso en la interfaz y el piloto automático del jugador necesita mantener velocidad.
  4. El modo aire del banco no es fiable como medida de dificultad (el piloto automático saca los cazas del mapa y no protege el convoy); sirve para detectar excepciones.

### E2 · Calibración de dificultad terrestre (v184) — HECHO (parcial)
Método: `bench --f <factor>` fija el factor de fuerza enemiga (DIFF[0].f) y mide victorias con IA jugando por el jugador, 60-120 combates por celda, semilla fija. Curva obtenida (incursión+emboscada, % victorias incluyendo agotamientos de tiempo como no victoria): f 0,5→85 %, 0,6→79 %, 0,8→75 %, 1,0→61 %, 1,2→47 %, 1,4→33 %, 1,6→26 %, 1,8→14 %, 2,0→13 %, 2,4→3 %. Monótona y limpia.
Objetivos acordados (85/65/45, brutal ~25-30): Normal (f 0,95 ≈ 62 %), Difícil (1,2 ≈ 47 %) y Brutal (1,5 ≈ 30 %) ya cumplían; **Fácil pasa de f 0,7 (≈80 %) a 0,5 (≈85 %)**.
Defensa/supervivencia (obj. `survive`: defensa de posición, defensa de la ciudad, supervivencia): casi siempre se ganaba (100 % con f≤1,5; aún 75 % con f 3,0) porque la fuerza enemiga está limitada por la formación y basta con sobrevivir 8 turnos. Se aplica ×2 a la fuerza enemiga en estas misiones (asalto a posición preparada): defensa ≈100/91/91/76 % para f 0,5/0,95/1,2/1,5. Sigue siendo más fácil que incursión: el escalado de fuerza no basta; hace falta un objetivo con puntos o mantener un hexágono (pendiente).
Salvedades: el jugador-IA es un proxy (un humano probablemente gane más); no se han medido demolición, bases, guarniciones, ciudad ni los Clan por separado. Conviene validarlo con 5-10 partidas humanas.

### E3 · Economía de campaña (herramienta + diagnóstico, sin cambios de juego)
`tools/econ.js` (`node tools/econ.js --camp 10 --contratos 30 --seed 1 [--json]`): juega contratos seguidos con la IA al mando de la lanza (misiones convertidas a incursión/emboscada/defensa, que es lo que el proxy sabe jugar), repara entre misiones y tras el contrato, repone mechs y pilotos con la política «mínimo 3 mechs» y avanza 10 días; informa fondos, ingresos, reparaciones y compras.
Datos medidos (seed 2, 6 campañas, inicio 4 mechs + 1,2 M C):
- **Ingreso**: 1,0-1,75 M C por contrato ganado (≈ 23 días con descanso ⇒ ~60-75 k C/día).
- **Costes**: nómina y mantenimiento ≈ 70 k C/mes con 4 mechs/4 pilotos/2 técnicos (pilotos 1.500 y técnicos 1.000 C/mes; mechs 250 C/t/mes); reparación ≈ 80-115 k C por contrato (~8 % del ingreso).
- **Margen**: ≈ 90 % mientras se gana: los fondos se multiplican por 4-5 en 5 contratos y sobran fondos (sumideros escasos).
- **Precios**: el mech más barato del mercado cuesta 2,6 M C (≈ 2 contratos de ingreso); uno de 4 M ≈ 3 contratos; 10 M o más fuera de alcance mucho tiempo.
- **Riesgo**: la derrota total elimina la lanza (la campaña termina si no quedan mechs y los fondos no alcanzan un Locust). Con el proxy IA solo se completa ≈ 30 % de los contratos; no es representativo de un humano.
Conclusión: el ritmo de ganancias es generoso para quien gana y brutal para quien pierde (sin red de seguridad intermedia). **No se modifican parámetros todavía**: los costes mensuales de personal coinciden con las tablas canónicas de Mercenaries y el mantenimiento por tonelada debe contrastarse con el manual (Mercenaries Rulebook, ya aportado) antes de reajustar; es el siguiente paso (F3).
Propuestas candidatas (a validar con el manual): mantenimiento por mech como % de su coste, coste de oficina/hangar/transporte, pago por riesgo (más pago en contratos de 3 misiones), préstamos o «mech de alquiler» tras una derrota.

### E3b · Economía de contratos según el Field Manual: Mercenaries (v185) — HECHO
Basado en `docs/GAP-FIELD-MANUAL-MERCENARIES.md`. Seis pasos:
1. **Mech inutilizado reparable.** Solo el torso central destruido pierde el mech (queda el pecio, con la captura habitual). Cualquier otra baja (cabeza, motor, ammo…) deja `m.wreck=true`: sigue en tu hangar, no puede desplegarse, y repararlo cuesta +8 % del precio y +40 de trabajo. Se muestra «Inutilizado» en la bahía.
2. **Pago mensual y Dragoons Rating** (`src/js/core/13b-contratos.js`): `pago de misión = salarios mensuales de combate × multiplicador Dragoons (A 3,0/B 2,7/C 2,4/D 2,1/F 1,8) × (multiplicador del empleador + de misión [+0,5 contra Clanes]) × meses de la misión × ECON_K × dificultad`. Salarios: 1.500 C × calidad (verde 0,75/regular 1/veterano 2/élite 3). Rating = calidad + 3×mando + historial (+5 cumplido, −10 fallido, −25 ruptura) + transporte (bahías vs mechs, JumpShip +10) + apoyo técnico (horas de técnicos vs necesarias). Panel nuevo en La Junta. **ECON_K = 3**: un contrato nuevo medio paga ≈ 540 k C (+ ≈ 115 k de apoyo), frente a 1,0-1,75 M antes; mantenimiento ≈ 50 k C/mes; un mech de 2 M ≈ 5 contratos. Los contratos antiguos (sin `c.cm`) siguen con la fórmula anterior; planetarias, historias y especiales también.
3. **Apoyo y compensación de pérdidas.** Cada oferta trae `sup` (0/50/75/100 % del mantenimiento mensual × meses de la misión) y `bl` (0/10/25/50 % del valor de lo perdido: mechs destruidos a precio de mercado, dañados al coste de reparación). Se cobran al ganar.
4. **Negociación por pool** (`src/js/ui/89-negociacion.js`): pool = puntos Dragoons ± la tirada de tu negociador (+20 %/−10 %) ± 10 % por la habilidad del negociador del empleador. Se gastan en salvamento (con multiplicadores de recompra canónicos), apoyo (1 punto por +5 %), pérdidas (1 por +1 %), transporte (1 por +1 %), duración (5 por mes), multiplicador (+0,1 = 5 puntos), remuneración (10). Ceder devuelve puntos. Lo que sobra es prima de firma (puntos/2 % del pago total, máx. 25 %).
5. **Retenciones y ruptura.** 10 % del pago (5 % MRBC + 5 % gastos; 5 % con derecho de remuneración). Cancelar un contrato o llegar tarde es ruptura: multa del 10 % del pago total (20 k–250 k C), 30 días sin poder contratar y −25 en el historial. El transporte por salto ya estaba modelado (cuota por DropShip y salto + combustible, reembolso `trans` %).
6. **Mantenimiento por horas-hombre.** Cada mech necesita 40 + t/5 h/semana; cada técnico da 40 h. Cada semana los mechs sin cubrir acumulan `nm`; en combate 1D6 + semanas ≥ 9 provoca averías (crítico en localización aleatoria en un turno 1D6). Aviso en la bahía.
Tests: 691/691 (semilla 7). Bandera de pruebas `window.NOBK` desactiva las averías en la suite.
**No cubierto aún**: derechos de mando (sin efecto de juego), anticipo del 25 %/escrow, ofertas mensuales por tirada con modificador de rating, prórroga de emergencia, horas extra y revisión a fondo, ventajas de especialización, astechs. El simulador `tools/econ.js` no sirve para calibrar (la IA pilota demasiado mal); el factor se fijó con cálculo directo.
