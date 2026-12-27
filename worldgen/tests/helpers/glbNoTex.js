/* carga un GLB de persona en Node: se le quitan imagenes y texturas (GLTFLoader las espera en el navegador) y se analiza solo esqueleto y malla */
import fs from 'fs';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
export function strippedGlb(file) {
  const b = fs.readFileSync(file), jl = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + jl).toString()); delete j.images; delete j.textures; delete j.samplers; for (const m of j.materials || []) { if (m.pbrMetallicRoughness) { delete m.pbrMetallicRoughness.baseColorTexture; delete m.pbrMetallicRoughness.metallicRoughnessTexture; } delete m.normalTexture; delete m.emissiveTexture; delete m.occlusionTexture; }
  let js = Buffer.from(JSON.stringify(j)); const pad = (4 - (js.length % 4)) % 4; js = Buffer.concat([js, Buffer.alloc(pad, 0x20)]); const bin = b.slice(20 + jl); const head = Buffer.alloc(12); head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + bin.length, 8);
  const ch = Buffer.alloc(8); ch.writeUInt32LE(js.length, 0); ch.write('JSON', 4); const out = Buffer.concat([head, ch, js, bin]); const ab = out.buffer.slice(out.byteOffset, out.byteOffset + out.length);
  return ab;
}
export const strippedDataUrl = (file) => 'data:model/gltf-binary;base64,' + Buffer.from(strippedGlb(file)).toString('base64');
export async function loadPerson(file) { const ab = strippedGlb(file); return new Promise((res, rej) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(ab, '', res, rej)); }
