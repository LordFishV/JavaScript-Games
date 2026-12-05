import { HavokPlugin, Vector3, type Scene } from "@babylonjs/core";
import loadHavok from "../../shared/loadHavok";
import { WORLD } from "./constants";

// Turns physics on for this scene. Must finish before any physics body is created.
export default async function enableCarPhysics(scene: Scene) {
  const havok = await loadHavok();

  // false = don't step the physics by the real frame time. The fixed time step below is used instead.
  scene.enablePhysics(new Vector3(0, WORLD.gravity, 0), new HavokPlugin(false, havok));

  const physicsEngine = scene.getPhysicsEngine();
  physicsEngine?.setTimeStep(WORLD.timeStep);

  // To change the speed of the simulation without distorting the physics too much, leave
  // the time step alone and change the sub time step (this only works because of the false above).
  physicsEngine?.setSubTimeStep(WORLD.subTimeStep);
}