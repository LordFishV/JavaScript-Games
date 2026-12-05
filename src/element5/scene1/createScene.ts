import { Color3, Color4, Vector3 } from "@babylonjs/core";
import type { Engine } from "@babylonjs/core";
import createDrivingScene, { CAR, WORLD } from "../createDriveScene";
import type { Input, ManagedScene } from "../interfaces";

export default async function createScene(engine: Engine, input: Input): Promise<ManagedScene> {
  const managed = await createDrivingScene(engine, input, {
    clearColor: new Color4(0.05, 0.1, 0.25, 1), // placeholder: replace with your own sky or background
    groundTint: new Color3(0.8, 0.9, 1),
    leadsTo: "scene2",
    // Scene 1 starts with the car near the south wall, facing the tunnel in the north wall
    startCar: {
      position: new Vector3(0, WORLD.groundY + CAR.spawnHeight, -200),
      heading: 0,
    },
  });

  const { scene } = managed;

  return managed;
}