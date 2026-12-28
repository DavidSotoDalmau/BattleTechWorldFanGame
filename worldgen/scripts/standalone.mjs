// Empaqueta cada salida de vite en un unico HTML autocontenido (GitHub Pages: sube worldgen/index.html y worldgen/indexphone.html tal cual).
//   dist/dev.html        -> index.html        (escritorio)
//   dist-phone/phone.html -> indexphone.html  (perfil movil)
//   dist-planet/planet.html -> indexplanet.html (planeta, Pulido 62)
//   dist-play/play.html -> indexplay.html (trozo jugable, Pulido 73)
//   dist-city/city.html -> indexcity.html (ciudad anfitriona del juego, Pulido 74)
//   dist-orbit/orbit.html -> indexorbit.html (órbita del juego, Pulido 94)
import { readFileSync, writeFileSync } from 'node:fs';
export function bundle(dir, entry, out) {
  const d = new URL('../' + dir + '/', import.meta.url);
  let h = readFileSync(new URL(entry, d), 'utf8');
  const m = h.match(/<script type="module"[^>]*src="([^"]+)"><\/script>/);
  if (!m) throw new Error('no se encontro el script del bundle en ' + dir + '/' + entry);
  const js = readFileSync(new URL(m[1].replace(/^\.\//, ''), d), 'utf8').replace(/<\/script>/g, '<\\/script>');
  h = h.replace(m[0], '').replace('</body>', () => '<script type="module">' + js + '</script></body>');
  writeFileSync(new URL('../' + out, import.meta.url), h);
  console.log(out + ' autocontenido:', (h.length / 1e6).toFixed(2), 'MB');
}
bundle('dist', 'dev.html', 'index.html');
bundle('dist-phone', 'phone.html', 'indexphone.html');
bundle('dist-planet', 'planet.html', 'indexplanet.html');
bundle('dist-play', 'play.html', 'indexplay.html');
bundle('dist-city', 'city.html', 'indexcity.html');
bundle('dist-orbit', 'orbit.html', 'indexorbit.html');
