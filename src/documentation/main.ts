import "../shared/site";
import { marked } from "marked";
import { assetUrl } from "../shared/assetUrl";

async function showDoc() {
  const target = document.getElementById("doc");
  if (!target) return;

  const response = await fetch(assetUrl("docs/element5.md"));
  if (!response.ok) {
    target.textContent = "Could not load the documentation.";
    return;
  }

  target.innerHTML = await marked.parse(await response.text());

  // Bootstrap styles tables and images only when they have its classes
  target.querySelectorAll("table").forEach((t) => t.classList.add("table", "table-striped"));
  target.querySelectorAll("img").forEach((i) => i.classList.add("img-fluid", "rounded"));
}

showDoc().catch(console.error);