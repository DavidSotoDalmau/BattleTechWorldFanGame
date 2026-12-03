# BattleTech FASA — campaña mercenaria en el navegador

Juego de un solo archivo (`index.html`), sin instalación ni dependencias.

## Ejecutar en local
**Opción 1 (la más simple):** haz doble clic en `index.html`. Funciona offline; solo la tipografía usa Google Fonts si hay internet (si no, usa una fuente del sistema).

**Opción 2 (servidor local, recomendado para móvil/LAN):**
- Windows: doble clic en `iniciar.bat`
- macOS/Linux: `./iniciar.sh`
Abre luego http://localhost:8000. Desde el móvil, en la misma wifi: `http://IP-DE-TU-PC:8000`.

Requiere Python 3 solo para la opción 2.

## Idiomas
Español, English y Deutsch. Cambia con el botón ES/EN/DE de la barra superior, en la pestaña «Más» o en la pantalla de inicio. La elección se recuerda. El idioma por defecto sigue al del navegador.

## Partidas
Se guardan en el `localStorage` del navegador (clave `bt_fasa_campaign_v1`). Van ligadas al origen (`file://` y `localhost:8000` son almacenes distintos) y se pierden si borras los datos del sitio. Usa siempre la misma forma de abrirlo.

## Dónde publicarlo gratis
GitHub Pages, Cloudflare Pages, Netlify, itch.io (HTML5), GitLab Pages: sube `index.html` tal cual.

## Licencias y créditos
Los datos de sistemas estelares proceden de MegaMek Data © The MegaMek Team (CC BY-NC-SA 4.0, adaptados): uso **no comercial** y las adaptaciones se comparten con la misma licencia. Naves: BattleTechWiki (Sarna.net). BattleTech es marca de sus propietarios; proyecto de fans sin afiliación ni ánimo de lucro. No lo vendas ni lo monetices.

## Licencia y datos
Proyecto de fans, sin ánimo de lucro. BattleTech es marca de sus propietarios. Los datos de mapa estelar proceden de MegaMek Data (CC BY-NC-SA 4.0), por lo que el uso es solo no comercial.
