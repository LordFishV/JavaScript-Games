import type { Scene } from "@babylonjs/core";
import type { ManagedScene, SceneName } from "./interfaces";

export default class SceneManager {
  private scenes = new Map<SceneName, ManagedScene>();
  private currentName?: SceneName;
  private busy = false; // true while a trip through the tunnel is running

  private get current() {
    return this.currentName ? this.scenes.get(this.currentName) : undefined;
  }

  // The scene the render loop should draw
  get active(): Scene | undefined {
    return this.current?.scene;
  }

  add(name: SceneName, managed: ManagedScene) {
    this.scenes.set(name, managed);
  }

  switchTo(name: SceneName) {
    if (!this.scenes.has(name)) throw new Error(`Unknown scene: ${name}`);
    this.currentName = name;
  }

  // Call once per frame, before rendering. Checks whether the car is inside the tunnel's trigger box.
  update() {
    const current = this.current;
    if (!current || this.busy) return;

    const position = current.carPosition();
    if (!position) return; // no car in this scene right now

    const inside = current.portal.trigger.intersectsPoint(position);
    if (!inside) {
      current.armed = true; // the car has left the box, so the next entry counts
    } else if (current.armed) {
      this.travel(current).catch(console.error);
    }
  }

  // Fade out, rebuild the car in the other scene, switch, fade in
  private async travel(from: ManagedScene) {
    const to = this.scenes.get(from.portal.leadsTo);
    if (!to) return;

    this.busy = true;

    // Remember how fast the car was going. Reversing through is equal to 0 speed
    const state = from.carState();
    const arriving = {
      motorSpeed: Math.max(0, state.motorSpeed),
      forwardSpeed: Math.max(0, state.forwardSpeed),
    };

    await from.fade.to(1, 300);
    from.removeCar();

    // The new car appears in the middle of the other scene's tunnel, facing out, already moving.
    // Doing this while the screen is black means the player never sees the car pop into existence.
    to.spawnCar(to.portal.exitPose, arriving);
    to.armed = false; //  disarms the trigger box (ignored until the car has driven out of the trigger box).
    to.fade.set(1);
    this.switchTo(from.portal.leadsTo);

    await to.fade.to(0, 300);

    this.busy = false;
  }
}