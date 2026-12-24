/* Fabrica de materiales y bandera de perfil movil. En escritorio (MOB.on=false, valor por defecto) SM() devuelve exactamente
   un MeshStandardMaterial con los mismos parametros que antes; solo el perfil movil lo sustituye por MeshLambertMaterial. */
import * as THREE from 'three';
export const MOB = { on: false };
const STD_ONLY = ['roughness', 'metalness', 'roughnessMap', 'metalnessMap', 'envMapIntensity', 'bumpMap', 'bumpScale', 'normalMap', 'normalScale'];
export function SM(p = {}) {
  if (!MOB.on) return new THREE.MeshStandardMaterial(p);
  const q = { ...p }; for (const k of STD_ONLY) delete q[k]; for (const k of Object.keys(q)) if (q[k] === undefined) delete q[k];
  return new THREE.MeshLambertMaterial(q);
}
export const ANI = (n) => (MOB.on ? 1 : n); /* anisotropia: 1 en movil */
