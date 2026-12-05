import { PhysicsConstraintAxis, type Physics6DoFConstraint} from "@babylonjs/core";
import type { Input } from "../interfaces";
import { DRIVE } from "./constants";
import { calculateWheelAngles } from "./steering";

// The four joints the controls drive
export interface DriveJoints {
  poweredA: Physics6DoFConstraint; // front-left wheel motor
  poweredB: Physics6DoFConstraint; // front-right wheel motor
  steerA: Physics6DoFConstraint;   // front-left steering
  steerB: Physics6DoFConstraint;   // front-right steering
}

export interface CarController {
  update(): void;              // call once per frame
  readonly motorSpeed: number; // the current throttle, so it can be carried into the next scene
}

// W / Up = accelerate, S / Down = brake and reverse, A / Left and D / Right = steer, Space = handbrake.
export function createCarController(
  input: Input,
  joints: DriveJoints,
  startSpeed = 0
): CarController {
  let currentSpeed = startSpeed;
  let currentSteeringAngle = 0; // a positive angle turns right

  // Spin the wheels up to the arriving speed straight away`
  joints.poweredA.setAxisMotorTarget(PhysicsConstraintAxis.ANGULAR_X, currentSpeed);
  joints.poweredB.setAxisMotorTarget(PhysicsConstraintAxis.ANGULAR_X, currentSpeed);

  return {
    get motorSpeed() {
      return currentSpeed;
    },

    update() {
      const forward     = input.isDown("keyw") || input.isDown("arrowup");
      const back        = input.isDown("keys") || input.isDown("arrowdown");
      const steerRight  = input.isDown("keyd") || input.isDown("arrowright");
      const steerLeft   = input.isDown("keya") || input.isDown("arrowleft");
      const handbrake   = input.isDown("space");

      // ---------- steering ----------
      if (steerRight && currentSteeringAngle < DRIVE.maxSteerAngle) {
        currentSteeringAngle += DRIVE.steerStep;
      } else if (steerLeft && currentSteeringAngle > -DRIVE.maxSteerAngle) {
        currentSteeringAngle -= DRIVE.steerStep;
      } else if (!steerRight && !steerLeft) {
        currentSteeringAngle *= DRIVE.steerReturnDecay; // ease the wheel back to centre
      }

      // The inside wheel turns more than the outside one (see steering.ts)
      const [innerAngle, outerAngle] = calculateWheelAngles(currentSteeringAngle);
      joints.steerA.setAxisMotorTarget(PhysicsConstraintAxis.ANGULAR_Y, outerAngle);
      joints.steerB.setAxisMotorTarget(PhysicsConstraintAxis.ANGULAR_Y, innerAngle);

      // ---------- speed ----------
      if (handbrake) {
        currentSpeed = 0;
      } else if (forward && currentSpeed < DRIVE.maxSpeed) {
        currentSpeed += DRIVE.accelStep;
      } else if (back && currentSpeed > -DRIVE.maxSpeed * DRIVE.reverseFactor) {
        currentSpeed -= DRIVE.accelStep;
      } else if (!forward && !back) {
        currentSpeed *= DRIVE.coastDecay; // no pedal: coast to a stop
      }

      joints.poweredA.setAxisMotorTarget(PhysicsConstraintAxis.ANGULAR_X, currentSpeed);
      joints.poweredB.setAxisMotorTarget(PhysicsConstraintAxis.ANGULAR_X, currentSpeed);
    },
  };
}