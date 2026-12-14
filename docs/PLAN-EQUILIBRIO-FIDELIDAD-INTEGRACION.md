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
