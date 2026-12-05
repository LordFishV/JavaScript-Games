import { Matrix, MeshBuilder, Vector3, LoadAssetContainerAsync } from "@babylonjs/core";
import type {
  Mesh,
  Physics6DoFConstraint,
  PhysicsBody,
  Scene,
  StandardMaterial,
} from "@babylonjs/core";
import type { CarPose } from "../interfaces";
import { CAR } from "./constants";
import { createAxle, createWheel } from "./parts";
import { addAxlePhysics, addDynamicPhysics, addWheelPhysics } from "./physicsHelpers";
import { attachAxleToFrame, createPoweredWheelJoint, createWheelJoint, type PhysicsPart } from "./joints";
import type { DriveJoints } from "./controls";

export interface Car {
  frame: Mesh;            // the body of the car
  frameBody: PhysicsBody;
  drive: DriveJoints;     // hand this to createCarController
  dispose(): void;        // removes the whole car from the scene
}

type Corner = "fl" | "fr" | "rl" | "rr"; // front-left, front-right, rear-left, rear-right
const CORNERS: Corner[] = ["fl", "fr", "rl", "rr"];

// Builds a complete car at `pose`, already moving at `forwardSpeed` along its heading.
// The car is nine physics bodies joined together, so it can't be moved afterwards so it needs to be built where its needed.
export function createCar(
  scene: Scene,
  tyreMaterial: StandardMaterial,
  pose: CarPose,
  forwardSpeed = 0
): Car {
  // Turns a position measured from the car's centre into a world position, following the car's heading
  const turn = Matrix.RotationY(pose.heading);
  const toWorld = (local: Vector3) => Vector3.TransformCoordinates(local, turn).addInPlace(pose.position);

  // ---------- frame ----------
  const frame = MeshBuilder.CreateBox(
    "Frame",
    { height: 1, width: 12, depth: 24 },
    scene
  );
  frame.position = pose.position.clone();
  frame.rotation.y = pose.heading;
  frame.visibility = 0.5; // see-through, so you can see the wheels and axles inside
  const frameBody = addDynamicPhysics(scene, frame, CAR.frameMass, 0, 0);

  // ---------- Wheel Locations on Frame ----------
  const offset: Record<Corner, Vector3> = {
    fl: new Vector3(CAR.halfTrack, -CAR.frameHeight, CAR.halfBase),
    fr: new Vector3(-CAR.halfTrack, -CAR.frameHeight, CAR.halfBase),
    rl: new Vector3(CAR.halfTrack, -CAR.frameHeight, -CAR.halfBase),
    rr: new Vector3(-CAR.halfTrack, -CAR.frameHeight, -CAR.halfBase),
  };

  // ---------- All Meshes ----------
  const wheelMesh = {} as Record<Corner, Mesh>;
  const axleMesh = {} as Record<Corner, Mesh>;
  for (const c of CORNERS) {
    const position = toWorld(offset[c]);
    wheelMesh[c] = createWheel(scene, position, pose.heading, tyreMaterial);
    axleMesh[c] = createAxle(scene, position, pose.heading);
  }

  // ---------- Axles: Attach/Physics ----------
  // The order matters as a physics body starts from where its mesh is at the moment it is created
  const axle = {} as Record<Corner, PhysicsPart>;
  for (const c of CORNERS) {
    frame.addChild(axleMesh[c]);
    axle[c] = { mesh: axleMesh[c], body: addAxlePhysics(scene, axleMesh[c], CAR.partMass, 0, 0) };
  }

  // ---------- Wheels Physics ----------
  const wheel = {} as Record<Corner, PhysicsPart>;
  for (const c of CORNERS) {
    wheel[c] = {
      mesh: wheelMesh[c],
      body: addWheelPhysics(scene, wheelMesh[c], CAR.partMass, CAR.wheelBounce, CAR.wheelFriction),
    };
  }

  // ---------- Attach Wheel to Axle ----------
  const poweredA = createPoweredWheelJoint(scene, axle.fl, wheel.fl);
  const poweredB = createPoweredWheelJoint(scene, axle.fr, wheel.fr);
  const rearA = createWheelJoint(scene, axle.rl, wheel.rl);
  const rearB = createWheelJoint(scene, axle.rr, wheel.rr);

  // ---------- Attach Axle to Frame ----------
  const steerA = attachAxleToFrame(scene, axle.fl.body, frameBody, true);
  const steerB = attachAxleToFrame(scene, axle.fr.body, frameBody, true);
  const mountA = attachAxleToFrame(scene, axle.rl.body, frameBody, false);
  const mountB = attachAxleToFrame(scene, axle.rr.body, frameBody, false);

  // ---------- Starting Speed ----------
  // Every part has to start moving, or the frame would drag the wheels along and the car would lurch
  const bodies: PhysicsBody[] = [frameBody];
  for (const c of CORNERS) bodies.push(axle[c].body, wheel[c].body);

  if (forwardSpeed !== 0) {
    const velocity = new Vector3(Math.sin(pose.heading), 0, Math.cos(pose.heading)).scale(forwardSpeed);
    for (const body of bodies) body.setLinearVelocity(velocity);
  }

  const joints: Physics6DoFConstraint[] = [poweredA, poweredB, rearA, rearB, steerA, steerB, mountA, mountB];

  return {
    frame,
    frameBody,
    drive: { poweredA, poweredB, steerA, steerB },
    dispose() {
      // Joints first, then the bodies, then the meshes (disposing the frame also disposes its children)
      for (const joint of joints) joint.dispose();
      for (const body of bodies) body.dispose();
      frame.dispose();
    },
  };
}