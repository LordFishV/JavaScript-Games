import { Color3, Mesh, MeshBuilder, StandardMaterial, Vector3 } from "@babylonjs/core";
import type { Scene } from "@babylonjs/core";
import { TUNNEL, WORLD } from "../car/constants";
import { addStaticPhysics } from "../car/physicsHelpers";
import { createTunnelMaterial } from "../car/materials";

// A tunnel running out of the north wall: a floor, two side walls and an end wall that the car can really
// hit, a curved shell you can see, and an invisible trigger box in the middle.
// The car is switched to the other scene when it drives into the trigger.
export function createTunnel(scene: Scene, groundMaterial: StandardMaterial) {
  const { radius, length, startZ } = TUNNEL;
  const centreZ = startZ + length / 2;

  // ---------- floor ----------
  const floor = MeshBuilder.CreateGround("TunnelFloor", { width: radius * 2, height: length }, scene);
  floor.material = groundMaterial;
  floor.position = new Vector3(0, WORLD.groundY, centreZ);
  addStaticPhysics(scene, floor, WORLD.groundFriction);

  // ---------- side walls and end wall (these have collision, so the car can't leave the tunnel) ----------
  const wallMaterial = new StandardMaterial("TunnelWall", scene);
  wallMaterial.diffuseColor = new Color3(0.25, 0.25, 0.28);

  // Wall Mesh
  const wall = (name: string, width: number, depth: number, x: number, z: number) => {
    const mesh = MeshBuilder.CreateBox(name, { width, height: WORLD.wallHeight, depth }, scene);
    mesh.position = new Vector3(x, 0, z);
    mesh.material = wallMaterial;
    addStaticPhysics(scene, mesh, WORLD.groundFriction);
  };
  wall("TunnelWallLeft", 1, length, -radius, centreZ);
  wall("TunnelWallRight", 1, length, radius, centreZ);
  wall("TunnelEnd", radius * 2 + 2, 1, 0, startZ + length);

  // ---------- Tunnel Mesh ----------
  const shell = MeshBuilder.CreateCylinder(
    "TunnelShell",
    { height: length, diameter: radius * 2, tessellation: 48, cap: Mesh.NO_CAP },
    scene
  );
  shell.rotation.x = Math.PI / 2;
  shell.position = new Vector3(0, WORLD.groundY, centreZ);
  const shellMaterial = createTunnelMaterial(scene);
  shellMaterial.backFaceCulling = false; // visible from inside as well as outside
  shell.material = shellMaterial;

  // ---------- trigger box (invisible, no physics) ----------
  const trigger = MeshBuilder.CreateBox(
    "TunnelTrigger",
    { width: radius * 2, height: TUNNEL.triggerHeight, depth: TUNNEL.triggerDepth },
    scene
  );
  trigger.position = new Vector3(0, WORLD.groundY + TUNNEL.triggerHeight / 2, centreZ);
  trigger.isVisible = false;
  trigger.isPickable = false;
  trigger.computeWorldMatrix(true); // so the "is the car inside" test works from the first frame

  return { trigger, centreZ };
}