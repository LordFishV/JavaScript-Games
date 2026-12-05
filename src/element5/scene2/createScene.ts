import { Color3, Color4 } from "@babylonjs/core";
import type { Engine } from "@babylonjs/core";
import createDrivingScene from "../createDriveScene";
import type { Input, ManagedScene } from "../interfaces";

export default async function createScene(engine: Engine, input: Input): Promise<ManagedScene> {
  const managed = await createDrivingScene(engine, input, {
    clearColor: new Color4(0.25, 0.08, 0.08, 1),
    leadsTo: "scene1",
    // No start car: the car only exists here after it has driven through scene 1's tunnel
  });

  const { scene } = managed;

  return managed;
}