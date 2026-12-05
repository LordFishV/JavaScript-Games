// Collision filter bits. Car parts only collide with the environment, never with each other
// (so the wheels, axles and frame don't fight over the same space).
export const FILTERS = { CarParts: 1, Environment: 2 } as const;

export const WORLD = {
  gravity: -240,         // very strong gravity: the car is big (24 units long), so it needs to feel heavy
  timeStep: 1 / 500,     // fixed physics step
  subTimeStep: 4.5,      // change THIS (not timeStep) to speed the simulation up or down
  groundSize: 500,
  groundY: -10,
  wallHeight: 20,
  groundFriction: 300,
};

export const CAR = {
  frameMass: 1000,
  partMass: 100,         // axles and wheels
  wheelFriction: 50,
  wheelBounce: 0.1,
  halfTrack: 5,          // wheels sit this far left and right of the centre
  halfBase: 8,           // wheels sit this far forwards and backwards of the centre
  wheelbase: 16,         // front-to-back distance between axles (used for the steering geometry)
  trackWidth: 11,        // left-to-right distance between the front wheels
  frameHeight: 0.3,      // how far the frame's centre sits above the wheel centres
  spawnHeight: 2.5,      // frame centre height above the ground when a car is placed (wheels just touch down)
};

// The tunnel runs out of the middle of the north wall. It has to be big: the car is 12 wide and 24 long,
// and the follow camera sits 50 behind and 20 above it.
export const TUNNEL = {
  radius: 28,            // half the width. The opening in the wall is this wide on each side of the middle
  length: 130,
  startZ: WORLD.groundSize / 2, // where the tunnel starts (the north wall)
  triggerDepth: 30,      // the car is fast, so the trigger box is deep enough not to be skipped between frames
  triggerHeight: 30,
};

export const DRIVE = {
  maxSpeed: 500,         // top wheel spin speed (radians per second)
  reverseFactor: 0.5,    // reverse tops out at this fraction of maxSpeed
  accelStep: 32,          // speed added every frame while a key is held (so it depends on frame rate)
  coastDecay: 0.99,      // speed is multiplied by this every frame when no key is held
  steerStep: 0.01,       // steering angle change per frame while A or D is held
  steerReturnDecay: 0.98, // the wheel recentres by this factor per frame when you let go
  maxSteerAngle: Math.PI / 6,
  motorMaxForce: 180000, // acts as engine torque
  steerMaxForce: 30000000, // acts like power steering
};