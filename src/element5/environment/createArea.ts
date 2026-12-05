import { MeshBuilder, Vector3, type Scene } from "@babylonjs/core";
import { TUNNEL, WORLD } from "../car/constants";
import { createGroundMaterial, createWallMaterial } from "../car/materials";
import { addStaticPhysics } from "../car/physicsHelpers";
import { createTunnel } from "./createTunnel";

// The north wall has a gap in the middle, and the tunnel leads out through it.
export function createArena(scene: Scene) {
  const size = WORLD.groundSize;
  const half = size / 2;
  const groundMaterial = createGroundMaterial(scene);

  const ground = MeshBuilder.CreateGround("Ground", { height: size, width: size }, scene);
  ground.material = groundMaterial;
  ground.position = new Vector3(0, WORLD.groundY, 0);
  addStaticPhysics(scene, ground, WORLD.groundFriction);

  // The north wall is two pieces, one each side of the tunnel mouth
  const sidePiece = half - TUNNEL.radius; // how far each piece reaches from the corner to the gap
  const walls = [
    { width: sidePiece, depth: 1, x: -(TUNNEL.radius + sidePiece / 2), z: half }, // north, left of the gap
    { width: sidePiece, depth: 1, x: TUNNEL.radius + sidePiece / 2, z: half },    // north, right of the gap
    { width: size, depth: 1, x: 0, z: -half },                                    // south
    { width: 1, depth: size, x: half, z: 0 },                                     // east
    { width: 1, depth: size, x: -half, z: 0 },                                    // west
  ];

  for (const w of walls) {
    const wall = MeshBuilder.CreateBox(
      "Wall",
      { height: WORLD.wallHeight, width: w.width, depth: w.depth },
      scene
    );
    wall.position = new Vector3(w.x, 0, w.z);
    wall.material = createWallMaterial(scene);
    addStaticPhysics(scene, wall, WORLD.groundFriction);
  }

  const tunnel = createTunnel(scene, groundMaterial);
  return { trigger: tunnel.trigger, tunnelCentreZ: tunnel.centreZ };
}