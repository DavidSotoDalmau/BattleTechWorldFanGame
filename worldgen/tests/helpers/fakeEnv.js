/* Entorno falso (sin navegador ni GPU) para instanciar Viewer en Node: DOM minimo, canvas 2D simulado y renderer WebGL falso.
   Sirve para contar triangulos y draw calls reales de la escena que construye viewer.js. */
const ctx2d = () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) : (k === 'createLinearGradient' || k === 'createRadialGradient') ? () => ({ addColorStop() {} }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
export function fakeCanvas() { return { width: 0, height: 0, style: {}, getContext: () => ctx2d(), addEventListener() {}, removeEventListener() {}, setPointerCapture() {}, releasePointerCapture() {}, requestPointerLock() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }), clientWidth: 800, clientHeight: 600, ownerDocument: null }; }
export function installFakeDom({ search = '', w = 1280, h = 720, dpr = 2 } = {}) {
  const g = globalThis;
  g.document = { createElement: () => fakeCanvas(), createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, style: {}, set src(v) {} }), pointerLockElement: null, exitPointerLock() {}, addEventListener() {}, getElementById: () => null, body: { appendChild() {} } };
  g.Image = class { set src(v) {} addEventListener() {} };
  g.innerWidth = w; g.innerHeight = h; g.devicePixelRatio = dpr; g.location = { search, pathname: '/', href: 'http://x/' };
  g.addEventListener = () => {}; g.removeEventListener = () => {};
  g.requestAnimationFrame = () => 0;
}
export function makeFakeRenderer(THREE) {
  return class FakeRenderer {
    constructor(o = {}) { this.opts = o; this.domElement = o.canvas || fakeCanvas(); this.pr = 1; this.shadowMap = { enabled: false, type: 0 }; this.toneMapping = 0; this.toneMappingExposure = 1; this.info = { render: { calls: 0, triangles: 0 }, reset() {}, autoReset: true }; this.capabilities = { maxTextureSize: 4096, maxVertexUniforms: 256, maxVaryings: 15, isWebGL2: true, precision: 'highp', getMaxAnisotropy: () => 16 }; this.extensions = { has: () => true, get: () => null }; this.size = [800, 600]; this.calls = []; }
    setPixelRatio(v) { this.pr = v; } getPixelRatio() { return this.pr; }
    setSize(w, h) { this.size = [w, h]; } getSize(v) { return v.set(this.size[0], this.size[1]); } getDrawingBufferSize(v) { return v.set(this.size[0] * this.pr, this.size[1] * this.pr); }
    setAnimationLoop() {} render() {} setRenderTarget() {} getRenderTarget() { return null; } dispose() {} getContext() { return { getExtension: () => null }; } setClearColor() {} clear() {} compile() {}
  };
}
export class FakePMREM { constructor() {} fromScene() { return { texture: { dispose() {} } }; } dispose() {} }
