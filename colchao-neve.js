const scene = document.querySelector(".trust-badges-spacer__scene");
const canvas = scene?.querySelector(".trust-badges-spacer__snow");

if (!scene || !(canvas instanceof HTMLCanvasElement)) {
  throw new Error("Snowfall scene is missing its canvas.");
}

const context = canvas.getContext("2d", { alpha: true });

if (!context) {
  throw new Error("A 2D canvas context is required for the snowfall effect.");
}

const flakes = [];
let sceneWidth = 0;
let sceneHeight = 0;
let frameId = 0;
let lastFrameTime = 0;
let elapsedTime = 0;
let isVisible = false;

function createFlake() {
  const radius = 1.6 + Math.random() ** 1.15 * 1.6;

  return {
    x: Math.random() * sceneWidth,
    y: Math.random() * sceneHeight,
    radius,
    speed: 18 + radius * 14,
    drift: (Math.random() - 0.5) * 12,
    sway: 4 + Math.random() * 11,
    frequency: 0.5 + Math.random() * 1.25,
    phase: Math.random() * Math.PI * 2,
    rotation: Math.random() * Math.PI,
    spin: (Math.random() - 0.5) * 0.45,
    opacity: 0.58 + Math.random() * 0.36,
  };
}

function drawFlake(flake, wind) {
  const { x, y, radius, opacity, rotation } = flake;
  const armLength = radius * 1.8;

  context.globalAlpha = opacity;
  context.strokeStyle = "#c8e6fc";
  context.lineWidth = Math.max(0.75, radius * 0.32);
  context.lineCap = "round";
  context.beginPath();

  for (let arm = 0; arm < 6; arm += 1) {
    const angle = arm * Math.PI / 3 + rotation;
    const tipX = x + Math.cos(angle) * armLength;
    const tipY = y + Math.sin(angle) * armLength;
    const branchLength = radius * 0.55;

    context.moveTo(x, y);
    context.lineTo(tipX, tipY);

    for (const direction of [-1, 1]) {
      const branchAngle = angle + direction * 0.82;
      context.moveTo(
        x + Math.cos(angle) * radius * 0.78,
        y + Math.sin(angle) * radius * 0.78,
      );
      context.lineTo(
        x + Math.cos(angle) * radius * 0.78 - Math.cos(branchAngle) * branchLength,
        y + Math.sin(angle) * radius * 0.78 - Math.sin(branchAngle) * branchLength,
      );
    }
  }

  context.stroke();
  flake.rotation += flake.spin * frameDelta;
  flake.y += flake.speed * frameDelta;
  flake.x += (wind + flake.drift + Math.sin(elapsedTime * flake.frequency + flake.phase) * flake.sway) * frameDelta;

  if (flake.y - radius > sceneHeight) {
    flake.y = -radius;
    flake.x = Math.random() * sceneWidth;
  } else if (flake.x < -radius) {
    flake.x = sceneWidth + radius;
  } else if (flake.x > sceneWidth + radius) {
    flake.x = -radius;
  }
}

let frameDelta = 0;

function renderFrame(timestamp = 0, advance = false) {
  context.clearRect(0, 0, sceneWidth, sceneHeight);

  if (advance) {
    frameDelta = Math.min((timestamp - lastFrameTime) / 1000, 0.05);
    elapsedTime += frameDelta;
    lastFrameTime = timestamp;
  } else {
    frameDelta = 0;
  }

  const wind = Math.sin(elapsedTime * 0.19) * 10 + Math.sin(elapsedTime * 0.07) * 5;

  for (const flake of flakes) {
    drawFlake(flake, wind);
  }
}

function animate(timestamp) {
  frameId = 0;

  if (!isVisible || document.hidden) return;

  renderFrame(timestamp, true);
  frameId = window.requestAnimationFrame(animate);
}

function syncAnimation() {
  const shouldAnimate = isVisible && !document.hidden;

  if (shouldAnimate && frameId === 0) {
    lastFrameTime = performance.now();
    frameId = window.requestAnimationFrame(animate);
  } else if (!shouldAnimate && frameId !== 0) {
    window.cancelAnimationFrame(frameId);
    frameId = 0;
  }

  if (!shouldAnimate && sceneWidth > 0) {
    renderFrame();
  }
}

function resizeScene() {
  const { width, height } = canvas.getBoundingClientRect();
  if (width === 0 || height === 0) return;

  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  sceneWidth = width;
  sceneHeight = height;
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

  const flakeCount = Math.max(120, Math.min(340, Math.round(width * height / 1100)));
  flakes.length = 0;

  for (let index = 0; index < flakeCount; index += 1) {
    flakes.push(createFlake());
  }

  renderFrame();
  syncAnimation();
}

const visibilityObserver = new IntersectionObserver(([entry]) => {
  isVisible = entry.isIntersecting;
  syncAnimation();
}, { rootMargin: "100px" });

const sizeObserver = new ResizeObserver(resizeScene);
visibilityObserver.observe(scene);
sizeObserver.observe(scene);
document.addEventListener("visibilitychange", syncAnimation);
