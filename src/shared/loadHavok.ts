import HavokPhysics from "@babylonjs/havok";
import { assetUrl } from "./assetUrl";

// The Havok wasm file is only loaded once, however many scenes ask for it
let havokPromise: ReturnType<typeof HavokPhysics> | undefined;

export default function loadHavok() {
  havokPromise ??= HavokPhysics({ locateFile: () => assetUrl("HavokPhysics.wasm") });
  return havokPromise;
}