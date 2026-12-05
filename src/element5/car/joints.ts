import {
  Physics6DoFConstraint,
  PhysicsConstraintAxis,
  PhysicsConstraintMotorType,
  Vector3,
} from "@babylonjs/core";
import type { Mesh, Physics6DoFLimit, PhysicsBody, Scene } from "@babylonjs/core";
import { DRIVE } from "./constants";

// A mesh and the physics body that moves it
export interface PhysicsPart {
  mesh: Mesh;
  body: PhysicsBody;
}

// The original code passes null for "no limit" on the steering axis. The types only allow
// numbers, so this casts it to keep the behaviour identical.
const NO_LIMIT = null as unknown as number;

// Joins an axle to the car frame. It allows a little suspension travel (LINEAR_Y),
// a little tilt (ANGULAR_X and ANGULAR_Z), and free turning on the front axles (ANGULAR_Y).
export function attachAxleToFrame(
  scene: Scene,
  axle: PhysicsBody,
  frame: PhysicsBody,
  hasSteering: boolean
) {
  // The axle has already been attached to the frame, so this is its position relative to the frame
  const aPos = axle.transformNode.position;

  const limits: Physics6DoFLimit[] = [
    { axis: PhysicsConstraintAxis.LINEAR_X, minLimit: 0, maxLimit: 0 },
    {
      axis: PhysicsConstraintAxis.LINEAR_Y, // suspension
      minLimit: -0.15,
      maxLimit: 0.15,
      stiffness: 100000,
      damping: 5000,
    },
    { axis: PhysicsConstraintAxis.LINEAR_Z, minLimit: 0, maxLimit: 0 },
    { axis: PhysicsConstraintAxis.ANGULAR_X, minLimit: -0.25, maxLimit: 0.25 },
    {
      axis: PhysicsConstraintAxis.ANGULAR_Y, // have steering ong the fron axels but not on the back.
      minLimit: hasSteering ? NO_LIMIT : 0,
      maxLimit: hasSteering ? NO_LIMIT : 0,
    },
    { axis: PhysicsConstraintAxis.ANGULAR_Z, minLimit: -0.05, maxLimit: 0.05 },
  ];

  const joint = new Physics6DoFConstraint(
    {
      pivotA: new Vector3(0, 0, 0),
      pivotB: new Vector3(aPos.x, aPos.y, aPos.z), // where the axle sits on the frame
    },
    limits,
    scene
  );

  axle.addConstraint(frame, joint);

  if (hasSteering) attachSteering(joint);
  return joint;
}

// Joins a wheel to its axle. The wheel can only spin (around x), nothing else.
export function createWheelJoint(scene: Scene, axle: PhysicsPart, wheel: PhysicsPart) {
  const joint = new Physics6DoFConstraint(
    {},
    [
      { axis: PhysicsConstraintAxis.LINEAR_DISTANCE, minLimit: 0, maxLimit: 0 },
      { axis: PhysicsConstraintAxis.ANGULAR_Y, minLimit: 0, maxLimit: 0 },
      { axis: PhysicsConstraintAxis.ANGULAR_Z, minLimit: 0, maxLimit: 0 },
    ],
    scene
  );

  axle.mesh.addChild(wheel.mesh);
  axle.body.addConstraint(wheel.body, joint);
  return joint;
}

// Same joint, plus a motor that spins the wheel to a target speed (this is the engine)
export function createPoweredWheelJoint(scene: Scene, axle: PhysicsPart, wheel: PhysicsPart) {
  const joint = createWheelJoint(scene, axle, wheel);

  joint.setAxisMotorType(PhysicsConstraintAxis.ANGULAR_X, PhysicsConstraintMotorType.VELOCITY);
  // Here the max force works as torque: how hard the wheel pushes to reach its target speed
  joint.setAxisMotorMaxForce(PhysicsConstraintAxis.ANGULAR_X, DRIVE.motorMaxForce);
  joint.setAxisMotorTarget(PhysicsConstraintAxis.ANGULAR_X, 0);
  return joint;
}

// Adds a motor on the steering axis that turns the wheel to a target angle
function attachSteering(joint: Physics6DoFConstraint) {
  joint.setAxisMotorType(PhysicsConstraintAxis.ANGULAR_Y, PhysicsConstraintMotorType.POSITION);
  // Here the max force works like power steering: how hard the wheel pushes to reach its target angle
  joint.setAxisMotorMaxForce(PhysicsConstraintAxis.ANGULAR_Y, DRIVE.steerMaxForce);
  joint.setAxisMotorTarget(PhysicsConstraintAxis.ANGULAR_Y, 0);
}