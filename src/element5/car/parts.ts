import { MeshBuilder, Vector3, Vector4 } from "@babylonjs/core";
import type { Scene, StandardMaterial } from "@babylonjs/core";

// The axle is a small box that sits between the frame and a wheel.
// `position` is in the world, and `heading` is the direction the whole car faces.
export function createAxle(scene: Scene, position: Vector3, heading: number) {
  const mesh = MeshBuilder.CreateBox(
    "Axle",
    { height: 1, width: 2.5, depth: 1 },
    scene
  );
  mesh.position = position.clone(); // clone: the wheel at the same corner must not share this vector
  mesh.rotation.y = heading;
  return mesh;
}

export function createWheel(scene: Scene, position: Vector3, heading: number, material: StandardMaterial) {
  // Only the flat sides of the cylinder get the arrow texture (the first and last face)
  const faceUV = [new Vector4(0, 0, 0, 0), new Vector4(0, 1, 1, 0), new Vector4(0, 0, 0, 0)];

  const mesh = MeshBuilder.CreateCylinder("Wheel", { height: 1.6, diameter: 4, faceUV }, scene);

  // Lay the cylinder on its side, then bake that rotation into the vertices so the wheel starts
  // with a clean rotation of zero. That makes setting up the joints much easier.
  mesh.rotation = new Vector3(0, 0, Math.PI / 2);
  mesh.bakeCurrentTransformIntoVertices();

  mesh.position = position.clone();
  mesh.rotation.y = heading; // now turn it to face the way the car faces
  mesh.material = material;
  return mesh;
}