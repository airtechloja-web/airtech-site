const notice = document.querySelector("#cart-promo-notice");
let hideTimer;
let fadeAnimation;

window.addEventListener("airtech:promotion-limit-exceeded", (event) => {
  if (!notice) return;

  window.clearTimeout(hideTimer);
  fadeAnimation?.cancel();
  fadeAnimation = undefined;
  notice.textContent = event.detail.message;
  notice.hidden = false;
  notice.classList.remove("is-visible");
  void notice.offsetWidth;
  notice.classList.add("is-visible");

  hideTimer = window.setTimeout(() => {
    notice.classList.remove("is-visible");
    fadeAnimation = notice.animate(
      [{ opacity: 1 }, { opacity: 0 }],
      { duration: 6000, easing: "linear", fill: "forwards" },
    );
    fadeAnimation.onfinish = () => {
      notice.hidden = true;
      fadeAnimation = undefined;
    };
  }, 5000);
});
