import { Color3, Color4, FollowCamera, HemisphericLight, Scene, Vector3, type Engine } from "@babylonjs/core";
import enableCarPhysics from "./car/createCarPhysics";
import { createTyreMaterial } from "./car/materials";
import { createArena } from "./environment/createArea";
import { createCar, type Car } from "./car/createCar";
import { createCarController, type CarController} from "./car/controls";
import { CAR, TUNNEL, WORLD } from "./car/constants";
import createFade from "./createFade";
import type { CarPose, CarState, Input, ManagedScene, SceneName } from "./interfaces";

export interface DrivingSceneOptions {
  clearColor: Color4;    // background colour (scene 1 and scene 2 should look different)
  leadsTo: SceneName;    // where this scene's tunnel goes
  startCar?: CarPose;    // only the scene the player starts in has a car from the beginning
}

// Everything the two scenes share: physics, arena, tunnel, camera, and a car that can be created and removed.
// scene1/createScene.ts and scene2/createScene.ts call this, then add their own content.
export default async function createDrivingScene(
  engine: Engine,
  input: Input,
  options: DrivingSceneOptions
): Promise<ManagedScene> {
  const scene = new Scene(engine);
  scene.clearColor = options.clearColor;
  await enableCarPhysics(scene); // each scene has its own physics world

  // ---------- Followe Camera ----------
  const camera = new FollowCamera("FollowCam", new Vector3(0, 10, -10), scene);
  camera.radius = 50;               // distance behind the car
  camera.heightOffset = 20;         // height above the car
  camera.rotationOffset = 180;      // degrees round the car: 180 = directly behind
  camera.cameraAcceleration = 0.035; // how quickly the camera catches up (lower = lazier)
  camera.maxCameraSpeed = 10;

  const light = new HemisphericLight("Hemispheric Light", new Vector3(1, 1, 0), scene);
  light.intensity = 0.7;

  // ---------- World ----------
  const arena = createArena(scene);
  const tyreMaterial = createTyreMaterial(scene); // shared by every car this scene builds
  const fade = createFade(scene);

  // ---------- The Car ----------
  let car: Car | null = null;
  let controller: CarController | null = null;

  function removeCar() {
    car?.dispose();
    car = null;
    controller = null;
    camera.lockedTarget = null;
  }

  function spawnCar(pose: CarPose, state: CarState) {
    removeCar();

    car = createCar(scene, tyreMaterial, pose, state.forwardSpeed);
    controller = createCarController(input, car.drive, state.motorSpeed); // starts the wheels at the arriving speed
    camera.lockedTarget = car.frame;

    // Put the camera behind the car straight away, so it doesn't swoop across the scene from where it was
    const angle = pose.heading + (camera.rotationOffset * Math.PI) / 180;
    camera.position = new Vector3(
      pose.position.x + Math.sin(angle) * camera.radius,
      pose.position.y + camera.heightOffset,
      pose.position.z + Math.cos(angle) * camera.radius
    );
  }

  // Drive the car every frame
  scene.onBeforeRenderObservable.add(() => controller?.update());

  if (options.startCar) spawnCar(options.startCar, { motorSpeed: 0, forwardSpeed: 0 });

  return {
    scene,
    camera,
    fade,
    armed: true,
    portal: {
      trigger: arena.trigger,
      // A car arriving through this tunnel appears in its middle, facing out of it (towards -z)
      exitPose: {
        position: new Vector3(0, WORLD.groundY + CAR.spawnHeight, arena.tunnelCentreZ),
        heading: Math.PI,
      },
      leadsTo: options.leadsTo,
    },
    carPosition: () => (car ? car.frame.getAbsolutePosition().clone() : null),
    carState: () => {
      if (!car || !controller) return { motorSpeed: 0, forwardSpeed: 0 };
      // Speed along the way the car is facing (ignores sideways sliding)
      const forward = car.frame.getDirection(Vector3.Forward());
      const forwardSpeed = Vector3.Dot(car.frameBody.getLinearVelocity(), forward);
      return { motorSpeed: controller.motorSpeed, forwardSpeed };
    },
    spawnCar,
    removeCar,
  };
}

// Re-exported so the scene files can place a start car using the same numbers
export { CAR, TUNNEL, WORLD };