/* API pública del motor de interiores (Pulido 64). */
export { planInterior } from './decorate.js';
export { findBuilding, buildingIndex, floorHeightAt } from './plan.js';
export { archInfo, isEnterable, ARCH } from './archetypes.js';
export { buildStorey, makeMaterials, setRoomLight, DoorSet, OccMesh } from './mesh.js';
export { Walker, pickInteract } from './collide.js';
export { OccSim } from './sim.js';
export { InteriorController, interiorsOf, getInterior } from './controller.js';
