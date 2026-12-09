const stage = document.querySelector("[data-construction-stage]");
const sceneHost = stage?.querySelector("[data-construction-scene]");
const layerButtons = [...document.querySelectorAll(".product-construction__layer")];

if (!(stage instanceof HTMLElement) || !(sceneHost instanceof HTMLElement) ||
    layerButtons.length !== 3 || !window.Colchao3D) {
  throw new Error("The interactive mattress layer diagram is incomplete.");
}

let activeIndex = -1;
let kitState;

function setLayerSelected(index) {
  layerButtons.forEach((button, buttonIndex) => {
    const selected = buttonIndex === index;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  stage.dataset.activeLayer = index < 0 ? "" : layerButtons[index].dataset.layer;
}

function clearLayerSelection() {
  activeIndex = -1;
  setLayerSelected(-1);
  kitState?.setActiveLayer(-1);
}

function renderLayer(index) {
  activeIndex = index;
  setLayerSelected(index);
  kitState?.setActiveLayer(layerButtons.length - 1 - index);
}

sceneHost.style.pointerEvents = "auto";
kitState = window.Colchao3D.mount(sceneHost, {
  exploded: false,
  autoRotate: false,
  toggleOnDoubleClick: false,
  fallbackImage: "./camadas-conforto-d33.png",
  textures: {
    top: "./tex/top.jpg",
    topBump: "./tex/top_bump.jpg",
    sideTop: "./tex/side_top.jpg",
    sideBase: "./tex/side_base.jpg",
    foamCyan: null,
  },
});

[...sceneHost.querySelectorAll("button")]
  .filter((button) => !button.classList.contains("product-construction__layer"))
  .forEach((button) => button.remove());

const kitCanvas = sceneHost.querySelector("canvas:not([data-construction-canvas])");
if (kitCanvas instanceof HTMLCanvasElement) {
  kitCanvas.setAttribute("aria-label", "Modelo 3D realista explodido das camadas do colchão");
  kitCanvas.style.pointerEvents = "auto";
  kitCanvas.style.cursor = "grab";
}

layerButtons.forEach((button, index) => button.addEventListener("click", () => {
  if (activeIndex === index) clearLayerSelection();
  else renderLayer(index);
}));

stage.dataset.sceneReady = "true";
clearLayerSelection();
