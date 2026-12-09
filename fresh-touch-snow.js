const flakes = ["❄", "❅", "❆"];
const colors = ["#72baf0", "#8bc8f5", "#5ca9e6", "#b3e1ff"];

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

document.querySelectorAll(".gallery-fresh-touch__snow").forEach((layer) => {
  const isLowerButton = layer.closest(".trust-badges-spacer__fresh-touch") !== null;
  const flakeCount = isLowerButton ? 58 : 54;
  const fragment = document.createDocumentFragment();

  for (let index = 0; index < flakeCount; index += 1) {
    const flake = document.createElement("i");
    const duration = randomBetween(isLowerButton ? 5.2 : 5.6, isLowerButton ? 7.2 : 7.8);

    flake.setAttribute("aria-hidden", "true");
    flake.dataset.flake = flakes[Math.floor(Math.random() * flakes.length)];
    flake.style.setProperty("--snow-left", `${randomBetween(0, 100)}%`);
    flake.style.setProperty("--snow-top", `${randomBetween(-15, -3)}px`);
    flake.style.setProperty("--snow-size", `${randomBetween(8, isLowerButton ? 16 : 15)}px`);
    flake.style.setProperty("--snow-duration", `${duration}s`);
    flake.style.setProperty("--snow-delay", `${-randomBetween(0, duration)}s`);
    flake.style.setProperty("--snow-drift", `${randomBetween(-7, 7)}px`);
    flake.style.setProperty("--snow-fall", `${randomBetween(38, 54)}px`);
    flake.style.setProperty("--snow-rotation", `${randomBetween(-45, 45)}deg`);
    flake.style.setProperty("--snow-opacity", randomBetween(0.52, 0.76).toFixed(2));
    flake.style.color = colors[Math.floor(Math.random() * colors.length)];
    fragment.append(flake);
  }

  layer.replaceChildren(fragment);
});
