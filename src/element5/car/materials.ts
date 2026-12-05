import { type Scene } from "@babylonjs/core";
import { createStandardMaterial } from "../../shared/createMaterial";

export function createTyreMaterial(scene: Scene) {
    const material = createStandardMaterial(scene, {
    name: "tyre",
    textureLocation: "assets/element5/",
    textureName: "tyre",
    textureType: ".webp",
  });
    return material;
}

export function createGroundMaterial(scene: Scene) {
    const material = createStandardMaterial(scene, {
    name: "ground",
    textureLocation: "assets/element5/",
    textureName: "ground",
    textureType: ".webp",
    textureTypes: {
      normal: ".png"
    },
    hasNormal: true,
  });
    return material;
}

export function createWallMaterial(scene: Scene) {
    const material = createStandardMaterial(scene, {
    name: "wall",
    textureLocation: "assets/element5/",
    textureName: "wall",
    textureType: ".webp",
    textureTypes: {
      normal: ".png"
    },
    hasNormal: true,
  });
    return material;
}

export function createTunnelMaterial(scene: Scene) {
    const material = createStandardMaterial(scene, {
    name: "wall",
    textureLocation: "assets/element5/",
    textureName: "wall",
    textureType: ".webp",
    textureTypes: {
      normal: ".png"
    },
    hasNormal: true,
  });
    return material;
}