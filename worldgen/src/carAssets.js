/* modelos GLB de coches (Vite los incrusta como data:). Movil/planeta: __CROWD__ = false => sin modelos. */
/* global __CROWD__ */
import META from './assets/cars/meta.json';
export const CAR_META = META;
export const CAR_ASSETS = (typeof __CROWD__ === 'undefined' || __CROWD__) ? import.meta.glob('./assets/cars/*.glb', { eager: true, query: '?url', import: 'default' }) : {};
