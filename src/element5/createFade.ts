import { AdvancedDynamicTexture, Rectangle } from "@babylonjs/gui";
import type { Scene } from "@babylonjs/core";

export interface Fade {
  set(alpha: number): void;                    // jump straight to a value (0 = clear, 1 = black)
  to(target: 0 | 1, ms: number): Promise<void>; // resolves when the fade has finished
}

// A black cover over the whole screen hides the moment the scene changes.
export default function createFade(scene: Scene): Fade {
  const ui = AdvancedDynamicTexture.CreateFullscreenUI("fadeUi", true, scene);

  const cover = new Rectangle("fadeCover");
  cover.width = "100%";
  cover.height = "100%";
  cover.thickness = 0;
  cover.background = "black";
  cover.alpha = 0;
  cover.isHitTestVisible = false; // clicks pass through to the scene
  ui.addControl(cover);

  return {
    set: (alpha) => { cover.alpha = alpha; },
    to: (target, ms) =>
      new Promise<void>((resolve) => {
        const observer = scene.onBeforeRenderObservable.add(() => {
          const step = scene.getEngine().getDeltaTime() / ms; // delta time: same speed on any monitor
          cover.alpha = target === 1 ? Math.min(1, cover.alpha + step) : Math.max(0, cover.alpha - step);
          if (cover.alpha === target) {
            scene.onBeforeRenderObservable.remove(observer);
            resolve();
          }
        });
      }),
  };
}