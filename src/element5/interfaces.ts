import type { FollowCamera, Mesh, Scene, Vector3 } from "@babylonjs/core";
import type { Fade } from "./createFade";

export type SceneName = "scene1" | "scene2";

export interface Input {
  isDown(key: string): boolean; // keys are lower-case event.code values: "keyw", "space", "arrowup"...
}

// Where a car is placed and which way it faces.
// heading 0 = facing +z, and turning right makes it bigger. Math.PI = facing -z.
export interface CarPose {
  position: Vector3;
  heading: number;
}

// What has to survive the trip through the tunnel
export interface CarState {
  motorSpeed: number;   // the throttle: the wheel motor target (radians per second)
  forwardSpeed: number; // how fast the car is really moving forwards (units per second)
}

export interface Portal {
  trigger: Mesh;      // invisible box in the middle of the tunnel
  exitPose: CarPose;  // where a car arriving through THIS tunnel appears, and which way it faces
  leadsTo: SceneName; // where a car that enters this tunnel goes
}

// Everything the scene manager needs to know about a scene
export interface ManagedScene {
  scene: Scene;
  camera: FollowCamera;
  portal: Portal;
  fade: Fade;
  armed: boolean; // false until the car has left the trigger box after arriving, so it can't bounce straight back

  carPosition(): Vector3 | null; // null when this scene has no car right now
  carState(): CarState;
  spawnCar(pose: CarPose, state: CarState): void; // builds a new car (any old one is removed first)
  removeCar(): void;
}