import {
  PhysicsBody,
  PhysicsMotionType,
  PhysicsShapeCylinder,
  PhysicsShapeMesh,
  Vector3,
} from "@babylonjs/core";
import type { Mesh, PhysicsShape, Scene } from "@babylonjs/core";
import { FILTERS } from "./constants";

// Creates a physics body for a mesh and gives it a shape, a surface feel and (for car parts) collision filters
function attachBody(
  scene: Scene,
  mesh: Mesh,
  shape: PhysicsShape,
  motion: PhysicsMotionType,
  mass: number | undefined,
  restitution: number,
  friction: number,
  isCarPart: boolean
) {
  const body = new PhysicsBody(mesh, motion, false, scene);
  if (mass !== undefined) body.setMassProperties({ mass });

  shape.material = { restitution, friction };

  if (isCarPart) {
    // Car parts belong to the CarParts group and only collide with the Environment group
    shape.filterMembershipMask = FILTERS.CarParts;
    shape.filterCollideMask = FILTERS.Environment;
  }

  body.shape = shape;
  return body;
}

// The car frame: a dynamic body shaped like its own mesh
export function addDynamicPhysics(
  scene: Scene, mesh: Mesh, mass: number, restitution: number, friction: number
) {
  return attachBody(
    scene, mesh, new PhysicsShapeMesh(mesh, scene),
    PhysicsMotionType.DYNAMIC, mass, restitution, friction, true
  );
}

// Ground and walls: static (never move), shaped like their meshes. Not part of the car group.
export function addStaticPhysics(scene: Scene, mesh: Mesh, friction: number) {
  return attachBody(
    scene, mesh, new PhysicsShapeMesh(mesh, scene),
    PhysicsMotionType.STATIC, undefined, 0, friction, false
  );
}

// A wheel is a cylinder along the x axis
export function addWheelPhysics(
  scene: Scene, mesh: Mesh, mass: number, restitution: number, friction: number
) {
  const shape = new PhysicsShapeCylinder(new Vector3(-0.8, 0, 0), new Vector3(0.8, 0, 0), 2, scene);
  return attachBody(scene, mesh, shape, PhysicsMotionType.DYNAMIC, mass, restitution, friction, true);
}

// The axle shape is a similar size to the wheel shape, which makes the joint between them more stable
export function addAxlePhysics(
  scene: Scene, mesh: Mesh, mass: number, restitution: number, friction: number
) {
  const shape = new PhysicsShapeCylinder(new Vector3(-0.8, 0, 0), new Vector3(0.8, 0, 0), 1.8, scene);
  return attachBody(scene, mesh, shape, PhysicsMotionType.DYNAMIC, mass, restitution, friction, true);
}