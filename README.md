# BattleTech FASA — campaña mercenaria en el navegador

Juego de un solo archivo (`index.html`), sin instalación ni dependencias.

## Ejecutar en local
**Opción 1 (la más simple):** haz doble clic en `index.html`. Funciona offline; solo la tipografía usa Google Fonts si hay internet (si no, usa una fuente del sistema).

**Opción 2 (servidor local, recomendado para móvil/LAN):**
- Windows: doble clic en `iniciar.bat`
- macOS/Linux: `./iniciar.sh`
Abre luego http://localhost:8000. Desde el móvil, en la misma wifi: `http://IP-DE-TU-PC:8000`.

Requiere Python 3 solo para la opción 2.

## Incursiones en la ciudad
Con cierta probabilidad (unos pocos % por día en planetas habitados) la ciudad donde estás sufre una incursión pirata o una ofensiva de otra Casa. Cruzas a pie un mapa urbano aleatorio, esquivando patrullas (combate a pie por turnos), hasta uno de tres puntos: el hangar (pilotas tus mechs), tu DropShip (despliegas tu lanza) o el centro de control (despliegas tu apoyo CityTech). Alguna calle puede estar cortada; siempre hay ruta a al menos dos de los tres.

## AeroTech (cazas aeroespaciales)
Compra cazas en la pestaña Mercado (hasta las bahías de cazas de tu DropShip) y vuela misiones desde Contratos: patrulla de superioridad aérea, escolta de convoy, interdicción de DropShip y ataque a tierra con bombas. Movimiento vectorial por turnos (velocidad, empuje, sobreempuje, combustible), arcos de fuego, calor y daños críticos. Los pilotos mejoran y los cazas se reparan en el hangar.

## Idiomas
Español, English y Deutsch. Cambia con el botón ES/EN/DE de la barra superior, en la pestaña «Más» o en la pantalla de inicio. La elección se recuerda. El idioma por defecto sigue al del navegador.

## Partidas
Se guardan en el `localStorage` del navegador (clave `bt_fasa_campaign_v1`). Van ligadas al origen (`file://` y `localhost:8000` son almacenes distintos) y se pierden si borras los datos del sitio. Usa siempre la misma forma de abrirlo.

## Dónde publicarlo gratis
GitHub Pages, Cloudflare Pages, Netlify, itch.io (HTML5), GitLab Pages: sube `index.html` tal cual.

## Licencias y créditos
Los datos de sistemas estelares proceden de MegaMek Data © The MegaMek Team (CC BY-NC-SA 4.0, adaptados): uso **no comercial** y las adaptaciones se comparten con la misma licencia. Naves: BattleTechWiki (Sarna.net). BattleTech es marca de sus propietarios; proyecto de fans sin afiliación ni ánimo de lucro. No lo vendas ni lo monetices.
