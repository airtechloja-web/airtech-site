const stage = document.querySelector("[data-construction-stage]");
const sceneHost = stage?.querySelector("[data-construction-scene]");
const layerButtons = [...document.querySelectorAll(".product-construction__layer")];

if (!(stage instanceof HTMLElement) || !(sceneHost instanceof HTMLElement) ||
    layerButtons.length !== 3) {
  throw new Error("The interactive mattress layer diagram is incomplete.");
}

let activeIndex = -1;
let kitState;
let scenePromise;

function loadScript(src, isReady) {
  if (isReady()) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.addEventListener("load", () => {
      if (isReady()) resolve();
      else reject(new Error(`The script loaded without providing its dependency: ${src}`));
    }, { once: true });
    script.addEventListener("error", () => {
      reject(new Error(`Could not load required script: ${src}`));
    }, { once: true });
    document.head.append(script);
  });
}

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

function showFallback() {
  let fallback = sceneHost.querySelector("[data-construction-fallback]");
  if (!(fallback instanceof HTMLImageElement)) {
    fallback = document.createElement("img");
    fallback.src = "./camadas-conforto-d33.jpg";
    fallback.alt = "Ilustração das camadas do colchão Airtech";
    fallback.dataset.constructionFallback = "true";
    fallback.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover";
    sceneHost.prepend(fallback);
  }
  stage.dataset.sceneReady = "fallback";
}

async function initializeScene() {
  if (scenePromise) return scenePromise;

  scenePromise = (async () => {
    try {
      await loadScript("https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js", () => Boolean(window.THREE));
      await loadScript(new URL("./colchao3d.js?v=motion-policy-2", import.meta.url).href, () => Boolean(window.Colchao3D));

      sceneHost.style.pointerEvents = "auto";
      kitState = window.Colchao3D.mount(sceneHost, {
        exploded: false,
        autoRotate: false,
        toggleOnDoubleClick: false,
        fallbackImage: "./camadas-conforto-d33.jpg",
        textures: {
          top: "./tex/top.jpg",
          topBump: "./tex/top_bump.jpg",
          sideTop: "./tex/side_top.jpg",
          sideBase: "./tex/side_base.jpg",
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

      if (!kitState) {
        showFallback();
        return;
      }

      if (activeIndex >= 0) kitState.setActiveLayer(layerButtons.length - 1 - activeIndex);
      stage.dataset.sceneReady = "true";
    } catch (error) {
      console.error("Could not initialize the interactive mattress diagram.", error);
      showFallback();
    }
  })();

  return scenePromise;
}

layerButtons.forEach((button, index) => button.addEventListener("click", () => {
  if (activeIndex === index) clearLayerSelection();
  else renderLayer(index);
}));

clearLayerSelection();

if ("IntersectionObserver" in window) {
  const sceneObserver = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    sceneObserver.disconnect();
    void initializeScene();
  }, { rootMargin: "400px 0px" });
  sceneObserver.observe(stage);
} else {
  void initializeScene();
}
