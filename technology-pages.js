const modelHost = document.querySelector("[data-tech-model]");

if (!(modelHost instanceof HTMLElement)) {
  throw new Error("The technology page is missing its 3D model container.");
}

if (!window.Colchao3D || !window.THREE) {
  throw new Error("The 3D mattress renderer did not load.");
}

const activeLayer = Number(document.body.dataset.techLayer);
if (!Number.isInteger(activeLayer) || activeLayer < 0 || activeLayer > 2) {
  throw new RangeError("The technology page has an invalid mattress layer.");
}

const model = window.Colchao3D.mount(modelHost, {
  exploded: true,
  autoRotate: true,
  fallbackImage: document.body.dataset.techFallback,
  textures: {
    top: "./tex/top.jpg",
    topBump: "./tex/top_bump.jpg",
    sideTop: "./tex/side_top.jpg",
    sideBase: "./tex/side_base.jpg",
    foamCyan: null,
  },
  foamColor: 0xd7b88c,
});

model?.setActiveLayer(activeLayer);
modelHost.dataset.activeLayer = String(activeLayer);
