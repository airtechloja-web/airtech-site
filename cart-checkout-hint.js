import {
  CART_STORAGE_KEY,
  getCart,
  getCartCount,
  updateCartBadge,
} from "./cart-store.js?v=7";

const hint = document.querySelector("[data-cart-checkout-hint]");
const badge = document.querySelector("[data-cart-count]");

if (!(hint instanceof HTMLElement) || !(badge instanceof HTMLElement)) {
  throw new Error("The cart checkout hint requires a cart link and item count.");
}

const hintDuration = 4200;
const hintInterval = 24000;
let showTimer = 0;
let hideTimer = 0;
let intervalTimer = 0;
let isVisible = false;
let hasItems = false;

function hideHint() {
  window.clearTimeout(hideTimer);
  hideTimer = 0;
  if (!isVisible) {
    hint.hidden = true;
    return;
  }

  isVisible = false;
  hint.classList.remove("is-visible");
  hideTimer = window.setTimeout(() => {
    hint.hidden = true;
  }, 180);
}

function showHint() {
  if (Number(badge.textContent) < 1) return;

  window.clearTimeout(hideTimer);
  hint.hidden = false;
  window.requestAnimationFrame(() => {
    hint.classList.add("is-visible");
    isVisible = true;
  });
  hideTimer = window.setTimeout(hideHint, hintDuration);
}

function syncHint(count) {
  if (count < 1) {
    hasItems = false;
    window.clearTimeout(showTimer);
    window.clearInterval(intervalTimer);
    intervalTimer = 0;
    hideHint();
    return;
  }

  if (hasItems) return;

  hasItems = true;
  showTimer = window.setTimeout(() => {
    showHint();
    intervalTimer = window.setInterval(showHint, hintInterval);
  }, isVisible ? hintInterval : 2200);
}

window.addEventListener("airtech:cart-updated", (event) => {
  syncHint(event.detail.count);
});

window.addEventListener("storage", (event) => {
  if (event.key !== CART_STORAGE_KEY) return;

  const items = getCart();
  updateCartBadge(items);
  syncHint(getCartCount(items));
});

syncHint(Number(badge.textContent));
