const toggle = document.querySelector("#fresh-touch-toggle");
const panel = document.querySelector("#fresh-touch-info");

if (!(toggle instanceof HTMLButtonElement) || !(panel instanceof HTMLElement)) {
  throw new Error("FreshTouch information controls are missing.");
}

let panelAnimation = null;

const panelProperties = [
  "height",
  "marginTop",
  "marginBottom",
  "paddingTop",
  "paddingBottom",
  "borderTopWidth",
  "borderBottomWidth",
  "opacity",
  "transform",
  "visibility",
  "boxShadow",
];

function getPanelFrame() {
  const styles = window.getComputedStyle(panel);
  const frame = Object.fromEntries(panelProperties.map((property) => [
    property,
    styles[property],
  ]));
  frame.height = `${panel.getBoundingClientRect().height}px`;
  return frame;
}

function getCollapsedPanelFrame() {
  return {
    height: "0px",
    marginTop: "0px",
    marginBottom: "0px",
    paddingTop: "0px",
    paddingBottom: "0px",
    borderTopWidth: "0px",
    borderBottomWidth: "0px",
    opacity: "0",
    transform: "translateY(-8px)",
    visibility: "hidden",
    boxShadow: "0 0 0 #0c315800, inset 0 1px 0 #fff0",
  };
}

function clearPanelFrame() {
  panelProperties.forEach((property) => {
    panel.style[property] = "";
  });
}

function setPanelOpen(isOpen) {
  const startFrame = panel.hidden ? getCollapsedPanelFrame() : getPanelFrame();
  panelAnimation?.cancel();
  panelAnimation = null;

  toggle.setAttribute("aria-expanded", String(isOpen));
  toggle.setAttribute(
    "aria-label",
    isOpen
      ? "FreshTouch — ocultar informações sobre a tecnologia"
      : "FreshTouch — mostrar informações sobre a tecnologia",
  );

  if (isOpen) {
    panel.classList.remove("is-closing");
    panel.hidden = false;
    panel.classList.add("is-open");
    startFrame.visibility = "visible";
  } else {
    panel.classList.remove("is-open");
    panel.classList.add("is-closing");
  }

  const endFrame = isOpen ? getPanelFrame() : getCollapsedPanelFrame();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const animation = panel.animate(
    [startFrame, endFrame],
    {
      duration: reducedMotion ? 1 : 420,
      easing: "cubic-bezier(.22,1,.36,1)",
    },
  );
  panelAnimation = animation;
  animation.onfinish = () => {
    if (panelAnimation !== animation) return;

    animation.cancel();
    clearPanelFrame();
    panel.classList.remove("is-closing");
    if (!isOpen) panel.hidden = true;
    panelAnimation = null;
  };
  animation.oncancel = () => {
    if (panelAnimation === animation) panelAnimation = null;
  };
}

toggle.addEventListener("click", () => {
  setPanelOpen(toggle.getAttribute("aria-expanded") !== "true");
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || panel.hidden) return;

  setPanelOpen(false);
  toggle.focus();
});
