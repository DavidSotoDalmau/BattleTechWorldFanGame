/* modelos del trozo jugable: solo unos pocos GLB (el resto de la ciudad no los lleva: __CROWD__ = false en vite.play.config.js) */
import META from './assets/cars/meta.json';
export const PLAY_PEOPLE = import.meta.glob('./assets/people/{hiker,ninja,kunoichi,man-in-t-shirt,mechanic,business-woman,female-soldier,cyberpunk-character,jungle-explorer,female-pilot}.glb', { eager: true, query: '?url', import: 'default' });
export const PLAY_CARS = import.meta.glob('./assets/cars/{taxi,police,x5,challenger,mercedes,boxtruck}.glb', { eager: true, query: '?url', import: 'default' });
export const PLAY_CAR_META = Object.fromEntries(['taxi', 'police', 'x5', 'challenger', 'mercedes', 'boxtruck'].map((k) => [k, META[k]]));
