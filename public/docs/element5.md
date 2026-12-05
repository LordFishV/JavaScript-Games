# Element 5: Two Scenes Connected by a Tunnel

## Overview

This element has two driving scenes joined by a tunnel. The player drives a physics-based car around an arena in scene 1 and into a tunnel in the north wall. When the car reaches the middle of the tunnel the screen fades to black, the scene switches, and the car appears in the middle of a matching tunnel in scene 2, still moving at the same speed, and drives out into the new scene. Driving back into scene 2's tunnel returns the player to scene 1.

### Controls

| Key | Action |
|---|---|
| W or Up arrow     | Accelerate            |
| S or Down arrow   | Brake, then reverse   |
| A or Left arrow   | Steer left            |
| D or Right arrow  | Steer right           |
| Space | Handbrake |

## How the scene switching works

Both scenes are built when the page loads, but only one is drawn at a time. The render loop asks the scene manager for the active scene and renders only that one, so the other scene is paused. The switch has to happen without the player seeing the car disappear, so it is hidden behind a fade to black inside the tunnel.

Every frame, the scene manager checks whether the car is inside an invisible trigger box in the middle of the tunnel. If it is, it starts the trip:

```ts
// Called once per frame, before rendering
update() {
  const position = current.carPosition();
  if (!position) return;

  const inside = current.portal.trigger.intersectsPoint(position);
  if (!inside) {
    current.armed = true;            // the car has left the box, so the next entry counts
  } else if (current.armed) {
    this.travel(current);            // fade, rebuild the car in the other scene, switch
  }
}
```

The trip itself has five steps:

1. Read the car's speed (how fast the body is moving forwards, and the wheel motor speed).
2. Fade to black (in/out 300ms both ways).
3. Remove the car from the old scene by disposing its joints, bodies and meshes.
4. Build a new car in the other scene, at the middle of its tunnel, facing out, already moving at the same speed.
5. Switch the active scene and fade back in.

## How the car is built

1. First off, we start with creating the accual meshes of the car (Frame, Wheels, Axel).

```ts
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
}
```

2. And then attach the axel to the frame and then apply physics to them nd the wheels.

```ts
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
```

3. Once that is done we attach everything to each other, building out the rest of the car.

```ts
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
```
4. annd then we set the starting speed, which will either be 0 or the speed the car had in the last scene

```ts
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
```

### Design decisions

| Problem | What I did | Why |
|---|---|---|
| The car is a set of nine physics bodies joined together (a frame, four axles and four wheels), so moving only the frame would pull it apart | the new scene builds there own seperate car when switching , in the position and heading it should appear in | Because its safer to rebuild it than to teleporting every part and joint |
| Arriving in a trigger box would send the car straight back | Each scene has an `armed` flag that stays false until the car has driven out of the trigger box | Without it the car would switch scenes every frame |
| The car is fast and the trigger is only checked once per frame | The trigger box is 30 units deep | A thin box could be skipped completely between two frames |
| A key thats been released during a scene switch vould stay active forever | Every key press is read from a window instead of a scene | Due to each scene only hearing its own key events, a released key could be missed |
| The camera world move from where it last was to the desired location | The new camera position is set right after the car has been created | The camera normaly tries to ease towards the desired position from its last postion |

## The car

Everything about the car is adapted from a community example (see Assets and credits). It is built from a frame, four axles and four wheels, all dynamic physics bodies, held together by joints that keep everything connected.

| Part | Physics | Purpose |
|---|---|---|
| Frame | Box, mass 1000 | The body of the car. The camera follows it |
| Axles (4) | Cylinders, mass 100 each | Connect each wheel to the frame |
| Wheels (4) | Cylinders, mass 100 each | Touch the ground. The front two are powered |

The joints do most of the work for the car:

- **Suspension:** each axle can move a small distance up and down relative to the frame, with a spring and damper.
- **Engine:** the front wheels each have a motor that spins them towards a target speed.
- **Steering:** the front axles have a motor that turns them towards a target angle, and the rear axles are locked straight.
- **Steering geometry:** when turning, the inside wheel turns more than the outside one, because they follow circles of different sizes, this is done through the Ackermann steering geometry.
- **Collision filters:** car parts only collide with the environment, never with each other, so the wheels and frame do not push against one another.

### Acceleration and steering

The WASD keys do not move or steer the car directly, as they change a target that the motors try to reach.

- Holding W adds a fixed amount to the target speed each frame up to a maximum speed. Releasing it lets the speed decay over time, so the car coasts to a stop instead of stopping instently.
- Reversing is limited to half the forward speed, while Space sets the target speed to a fixed zero.
- Steering moves a little each frame towards full lock, and eases back to centre when released, so the wheel does not snap back into place.

## Game Scene

Both scenes use a simple level layout of 4 walls and a tunnel on one side, all these assets inclusding the ground are textured. These walls are collidable objects that the car can collide with and the tunnel allows for traveling between the two scenes.

## Techniques used

| Technique | Where it is used | Why I used it |
|---|---|---|
| Havok physics | The car, the ground, the walls and the tunnel | Gives the car realistic weight, suspension and collisions |
| Physics joints and motors | `car/joints.ts` | Wheels spin and steer using motors instead of being moved by hand |
| Collision filtering | `car/physicsHelpers.ts` | Stops car parts colliding with each other |
| Multiple scenes | `sceneManager.ts` | Two separate worlds, one drawn at a time |
| Trigger zone | `car/createTunnel.ts` | Starts the scene switch when the car enters the tunnel |
| GUI | `createFade.ts` | A black fade hides the scene switch |
| Follow camera | `createDrivingScene.ts` | Keeps the car in view from behind and above |
| Delta time | `createFade.ts` | The fade takes the same time on any monitor |

## Challenges and solutions


- **Challenge:** the car stopped dead after switching scenes. **solutions:** allowed it to carry its speed over to the new scene.
- **Challenge:** The car fell apart when starting the scene. **solutions:** connected joints as I forgot to properly connect them to the frame.
- **Challenge:** The car steered the wrong way. **solutions:** corrected left presserd and right pressed for A,D inputs.

### Black Textures

**Problem:** Texture where showing black when using PBR Material.
**Fix:** Switched to Standard Material (it was because there wasnt a HDRI / ambient lighitng in scene for the PBR material to work correctly)

## Limitations and possible improvements

- Acceleration adds a fixed amount every frame, so the car accelerates faster on a higher frame rate monitor. Scaling it by delta time would fix that.
- The car is rebuilt when it arrives, and its wheels have to spin up to speed, so there may be a small jump forward as it appears.
- The tunnel trigger is a box tested against the car's position each frame. A physics trigger shape would be another way to do it.

## Assets and credits

| Asset | Author | Licence | Source |
|---|---|---|---|
| Car physics example (adapted) | Tr909 | No licence stated; author said it can be used | [Babylon.js forum: PhysicsV2 Car Simulation Template](https://forum.babylonjs.com/t/physicsv2-car-simulation-template/53801) |
| Textures | ambientCG | CC0 | [ambientCG Home Page](https://ambientcg.com/) |

Libraries: Babylon.js, Havok physics for Babylon.js, Bootstrap, marked, Bun.

## References

- [Using Multiple Scenes, Babylon.js documentation](https://doc.babylonjs.com/features/featuresDeepDive/scene/multiScenes)
- [Collision Events, Babylon.js documentation](https://doc.babylonjs.com/features/featuresDeepDive/physics/collisionEvents)
- [Follow That Character, Babylon.js Getting Started](https://doc.babylonjs.com/features/introductionToFeatures/chap8/follow)

## Use of tools and assistance

AI was used to optimise assets (Textures, models and audio). The reason for this is because large files sizes can cause slower load times and prevent me from using GitHub to host my website as there hosting does not work with Git LFS
The tools are optimise.ts, quality.ts and strip-animations.ts. These files can be found in the tools folder.
