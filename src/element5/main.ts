import "../shared/site";
import createEngine from "../shared/createEngine";
import createInput from "./createInput";
import SceneManager from "./sceneManager";
import createScene1 from "./scene1/createScene";
import createScene2 from "./scene2/createScene";

async function main() {
  const { engine } = createEngine();
  const input = createInput();
  const manager = new SceneManager();

  manager.add("scene1", await createScene1(engine, input));
  manager.add("scene2", await createScene2(engine, input));
  manager.switchTo("scene1");

  engine.runRenderLoop(() => {
    manager.update();        // checks the tunnel trigger and starts a switch if needed
    manager.active?.render();
  });
}

main().catch(console.error);