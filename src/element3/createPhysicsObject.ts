import { MeshBuilder, PhysicsAggregate, PhysicsShapeType } from "@babylonjs/core";
import type { Scene } from "@babylonjs/core";
import { createStandardMaterial } from "../shared/createMaterial";

export interface PhysicsObjectOptions {
  name: string;
  mass: number;
  friction?: number;
  restitution?: number;
}

export default function createPhysicsObject(
  scene: Scene,
  info: PhysicsObjectOptions,
) {
  const mesh = MeshBuilder.CreateBox(info.name, { size: 1 }, scene);
  // start above the ground so it falls (y of at least 2 avoids spawning inside the ground)
  mesh.position.set(Math.random() * 10, 2 + Math.random() * 8, Math.random() * 10);

  const mat = createStandardMaterial(scene, {
    name: info.name,
    textureLocation: "assets/element3/",
    textureName: info.name,
    textureType: ".webp",
    textureTypes: {
      normal: ".png"
    },
    hasNormal: true,
  });

  mesh.material = mat;

  const aggregate = new PhysicsAggregate(
    mesh,
    PhysicsShapeType.BOX,
    { mass: info.mass, friction: info.friction, restitution: info.restitution },
    scene
  );

  aggregate.body.setCollisionCallbackEnabled(true);
  aggregate.body.getCollisionObservable().add((event) => {
    // TODO: react to collisions
  });

  return { mesh, aggregate };
}