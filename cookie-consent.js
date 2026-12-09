const cookieBanner = document.querySelector("#cookie-banner");
const cookieCloseButton = document.querySelector("#cookie-close");

if (!(cookieBanner instanceof HTMLElement) || !(cookieCloseButton instanceof HTMLButtonElement)) {
  throw new Error("Cookie consent controls are missing.");
}

cookieCloseButton.addEventListener("click", () => {
  cookieBanner.remove();
});
