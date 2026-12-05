import type { Input } from "./interfaces";

// Keys are read from the window, not from a scene. Each scene would only hear its own key events,
// so a key released during a scene switch would never be heard and would stay "held" forever.
export default function createInput(): Input {
  const keys = new Set<string>();

  // The page should not scroll while you drive
  const blocked = ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];

  window.addEventListener("keydown", (e) => {
    if (blocked.includes(e.code)) e.preventDefault();
    keys.add(e.code.toLowerCase());
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code.toLowerCase()));
  window.addEventListener("blur", () => keys.clear()); // alt-tab while holding a key

  return { isDown: (key) => keys.has(key) };
}