import HavokPhysics from "@babylonjs/havok";
import { HavokPlugin, Vector3, type Scene,} from "@babylonjs/core";
import { assetUrl } from "../shared/assetUrl";

const havokPromise = HavokPhysics({ locateFile: () => assetUrl("HavokPhysics.wasm") }); // loaded once

export default async function createPhysics(scene: Scene) {
  const havok = await havokPromise;
  scene.enablePhysics(new Vector3(0, -9.81, 0), new HavokPlugin(true, havok));
}
