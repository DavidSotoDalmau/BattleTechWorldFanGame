/* modelos GLB de personas (Vite los incrusta como data:). Los perfiles movil/planeta ponen __CROWD__ = false y no los llevan. */
/* global __CROWD__ */
export const CROWD_ASSETS = (typeof __CROWD__ === 'undefined' || __CROWD__) ? import.meta.glob('./assets/people/*.glb', { eager: true, query: '?url', import: 'default' }) : {};
