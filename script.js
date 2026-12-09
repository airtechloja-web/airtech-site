import {
  PRODUCT_VARIANTS,
  addToCart,
  formatPrice,
  updateCartBadge,
} from "./cart-store.js?v=7";

const constructionSignCopy = document.querySelector(".product-construction__sign > span");
if (constructionSignCopy && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  let letterIndex = 0;
  for (const child of [...constructionSignCopy.childNodes]) {
    if (child.nodeType === Node.TEXT_NODE) {
      const letters = document.createDocumentFragment();
      for (const character of Array.from(child.textContent)) {
        const letter = document.createElement("span");
        letter.className = "product-construction__sign-letter";
        letter.textContent = character;
        letter.style.setProperty("--letter-index", letterIndex++);
        letters.append(letter);
      }
      child.replaceWith(letters);
    } else if (child instanceof HTMLElement && child.tagName === "I") {
      child.classList.add("product-construction__sign-divider");
      child.style.setProperty("--letter-index", letterIndex++);
    }
  }
  constructionSignCopy.classList.add("is-revealing");
}

const galleryAsset = (path) => `${path}?v=20261209-1540`;

const productImagesByVariant = {
  casal: [
    {
      src: galleryAsset("./colchao-casal-galeria-1.png"),
      thumbnail: galleryAsset("./thumbnails/colchao-casal-galeria-1.jpg"),
      alt: "Colchão casal Airtech Springpocket em vista diagonal",
    },
    {
      src: galleryAsset("./colchao-casal-galeria-2.png"),
      thumbnail: galleryAsset("./thumbnails/colchao-casal-galeria-2.jpg"),
      alt: "Vista frontal do colchão casal Airtech Springpocket",
    },
    {
      src: galleryAsset("./colchao-casal-galeria-3.png"),
      thumbnail: galleryAsset("./thumbnails/colchao-casal-galeria-3.jpg"),
      alt: "Detalhe do acabamento e do tecido lateral do colchão casal",
    },
    {
      src: galleryAsset("./colchao-casal-galeria-4.png"),
      thumbnail: galleryAsset("./thumbnails/colchao-casal-galeria-4.jpg"),
      alt: "Colchão casal com indicação ilustrada de 35 cm de altura, 188 cm de comprimento e 138 cm de largura",
    },
    {
      src: galleryAsset("./colchao-casal-galeria-5.png"),
      thumbnail: galleryAsset("./thumbnails/colchao-casal-galeria-5.jpg"),
      alt: "Detalhe do tecido acolchoado do colchão casal Airtech Springpocket",
    },
    {
      src: galleryAsset("./colchao-casal-galeria-6.png"),
      thumbnail: galleryAsset("./thumbnails/colchao-casal-galeria-6.jpg"),
      alt: "Infográfico da tecnologia FreshTouch do colchão Airtech",
    },
  ],
  solteiro: [
    {
      src: galleryAsset("./colchao-solteiro-galeria-1.png"),
      thumbnail: galleryAsset("./thumbnails/colchao-solteiro-galeria-1.jpg"),
      alt: "Colchão solteiro Airtech Springpocket em vista diagonal",
    },
    {
      src: galleryAsset("./colchao-solteiro-galeria-2b.png"),
      thumbnail: galleryAsset("./thumbnails/colchao-solteiro-galeria-2b.jpg"),
      alt: "Vista frontal do colchão solteiro Airtech Springpocket",
    },
    {
      src: galleryAsset("./colchao-solteiro-galeria-3.png"),
      thumbnail: galleryAsset("./thumbnails/colchao-solteiro-galeria-3.jpg"),
      alt: "Detalhe do acabamento e do tecido lateral do colchão solteiro",
    },
    {
      src: galleryAsset("./colchao-solteiro-galeria-4.png"),
      thumbnail: galleryAsset("./thumbnails/colchao-solteiro-galeria-4.jpg"),
      alt: "Colchão solteiro com indicação ilustrada de 35 cm de altura, 188 cm de comprimento e 88 cm de largura",
    },
    {
      src: galleryAsset("./colchao-casal-galeria-5.png"),
      thumbnail: galleryAsset("./thumbnails/colchao-casal-galeria-5.jpg"),
      alt: "Detalhe do tecido acolchoado do colchão Airtech Springpocket",
    },
    {
      src: galleryAsset("./colchao-casal-galeria-6.png"),
      thumbnail: galleryAsset("./thumbnails/colchao-casal-galeria-6.jpg"),
      alt: "Infográfico da tecnologia FreshTouch do colchão Airtech",
    },
  ],
};

const heroImage = document.querySelector(".hero-image");
const heroImageWrap = document.querySelector(".hero-image-wrap");
const imageCount = document.querySelector(".image-count");
const thumbsContainer = document.querySelector(".gallery-thumbs");
const oldPriceValue = document.querySelector(".old-price__value");
const discountValue = document.querySelector(".discount");
const currentPriceValue = document.querySelector(".pix-price__value");
const productTitle = document.querySelector("#product-title");
const descriptionWidth = document.querySelector("[data-description-width]");
const cartFeedback = document.querySelector("#cart-feedback");
let selectedVariant = "casal";
let currentImages = productImagesByVariant.casal;
let activeImage = 0;
let galleryTransition = null;
let galleryTransitionToken = 0;

function showImage(index, direction = 0) {
  const nextImage = (index + currentImages.length) % currentImages.length;
  const movement = direction || (nextImage === activeImage ? 0 : nextImage > activeImage ? 1 : -1);
  const shouldSlide = movement !== 0 && nextImage !== activeImage;
  const transitionToken = ++galleryTransitionToken;
  heroImageWrap.classList.remove("is-zoomed");
  heroImage.style.transformOrigin = "center";

  galleryTransition?.cancel();
  galleryTransition = null;
  heroImageWrap.querySelectorAll(".gallery-slide-outgoing").forEach((image) => image.remove());
  heroImage.getAnimations().forEach((animation) => animation.cancel());

  const finishTransition = (incomingImage, outgoingImage, transition) => {
    if (transitionToken !== galleryTransitionToken) return;

    heroImage.src = incomingImage.src;
    heroImage.alt = currentImages[nextImage].alt;
    heroImage.style.transform = "";
    heroImage.style.opacity = "";
    heroImage.style.position = "";
    heroImage.style.zIndex = "";
    heroImageWrap.classList.remove("is-sliding");
    outgoingImage.remove();
    galleryTransition = transition;
  };

  let outgoingImage;
  if (shouldSlide) {
    outgoingImage = heroImage.cloneNode();
    outgoingImage.classList.add("gallery-slide-outgoing");
    outgoingImage.alt = "";
    outgoingImage.setAttribute("aria-hidden", "true");
    Object.assign(outgoingImage.style, {
      position: "absolute",
      inset: "0",
      width: "100%",
      height: "100%",
      objectFit: "contain",
      pointerEvents: "none",
      zIndex: "3",
    });
    heroImageWrap.append(outgoingImage);
    heroImageWrap.classList.add("is-sliding");
    const incomingImage = new Image();
    incomingImage.src = currentImages[nextImage].src;
    incomingImage.decode().then(() => {
      if (transitionToken !== galleryTransitionToken) return;

      const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 180 : 560;
      const slideDistance = heroImageWrap.clientWidth;
      heroImage.src = incomingImage.src;
      heroImage.alt = currentImages[nextImage].alt;
      heroImage.style.position = "absolute";
      heroImage.style.inset = "0";
      heroImage.style.zIndex = "2";
      heroImage.style.transform = `translate3d(${movement * slideDistance}px, 0, 0)`;
      heroImage.style.opacity = "1";

      const transition = heroImage.animate(
        [
          { transform: `translate3d(${movement * slideDistance}px, 0, 0)` },
          { transform: "translate3d(0, 0, 0)" },
        ],
        { duration, easing: "cubic-bezier(.22,1,.36,1)" },
      );
      outgoingImage.animate(
        [
          { transform: "translate3d(0, 0, 0)" },
          { transform: `translate3d(${-movement * slideDistance}px, 0, 0)` },
        ],
        { duration, easing: "cubic-bezier(.22,1,.36,1)" },
      );
      transition.onfinish = () => finishTransition(incomingImage, outgoingImage, transition);
      transition.oncancel = () => {
        if (galleryTransition === transition) galleryTransition = null;
      };
    }).catch(() => {
      if (transitionToken !== galleryTransitionToken) return;
      heroImage.src = currentImages[nextImage].src;
      heroImage.alt = currentImages[nextImage].alt;
      heroImage.style.transform = "";
      heroImage.style.opacity = "";
      heroImage.style.position = "";
      heroImage.style.zIndex = "";
      heroImageWrap.classList.remove("is-sliding");
      outgoingImage.remove();
    });
  }

  activeImage = nextImage;
  if (!shouldSlide) {
    heroImage.src = currentImages[activeImage].src;
    heroImage.alt = currentImages[activeImage].alt;
    heroImage.style.transform = "";
    heroImage.style.opacity = "";
    heroImage.style.position = "";
    heroImage.style.zIndex = "";
    heroImageWrap.classList.remove("is-sliding");
  }
  imageCount.textContent = `${activeImage + 1}/${currentImages.length}`;
  thumbsContainer.replaceChildren(...currentImages.map((image, thumbIndex) => {
    const thumb = document.createElement("button");
    thumb.type = "button";
    thumb.className = "thumb";
    thumb.classList.toggle("is-active", thumbIndex === activeImage);
    thumb.dataset.image = String(thumbIndex);
    thumb.setAttribute("aria-label", `Ver imagem ${thumbIndex + 1}: ${image.alt}`);

    const thumbnail = document.createElement("img");
    thumbnail.src = image.thumbnail;
    thumbnail.alt = image.alt;
    thumbnail.loading = thumbIndex === activeImage ? "eager" : "lazy";
    thumbnail.decoding = "async";
    thumb.append(thumbnail);
    return thumb;
  }));
}

let galleryTouchStart;
heroImageWrap.addEventListener("pointerdown", (event) => {
  if (event.pointerType !== "touch" || event.target.closest("button")) return;
  galleryTouchStart = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
  heroImageWrap.setPointerCapture(event.pointerId);
});

heroImageWrap.addEventListener("pointerup", (event) => {
  if (!galleryTouchStart || galleryTouchStart.pointerId !== event.pointerId) return;
  const deltaX = event.clientX - galleryTouchStart.x;
  const deltaY = event.clientY - galleryTouchStart.y;
  galleryTouchStart = undefined;
  if (Math.abs(deltaX) < 44 || Math.abs(deltaX) < Math.abs(deltaY) * 1.25) return;
  showImage(activeImage + (deltaX < 0 ? 1 : -1), deltaX < 0 ? 1 : -1);
});

heroImageWrap.addEventListener("pointercancel", () => {
  galleryTouchStart = undefined;
});

heroImageWrap.addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
  if (event.target !== heroImage) {
    heroImageWrap.classList.remove("is-zoomed");
    return;
  }

  const bounds = heroImageWrap.getBoundingClientRect();
  const x = ((event.clientX - bounds.left) / bounds.width) * 100;
  const y = ((event.clientY - bounds.top) / bounds.height) * 100;
  heroImage.style.transformOrigin = `${x}% ${y}%`;
  heroImageWrap.classList.add("is-zoomed");
});

heroImageWrap.addEventListener("pointerleave", () => {
  heroImageWrap.classList.remove("is-zoomed");
  heroImage.style.transformOrigin = "center";
});

thumbsContainer.addEventListener("click", (event) => {
  const thumb = event.target.closest(".thumb");
  if (thumb && thumbsContainer.contains(thumb)) showImage(Number(thumb.dataset.image));
});
document.querySelector(".gallery-arrow--prev").addEventListener("click", () => showImage(activeImage - 1, -1));
document.querySelector(".gallery-arrow--next").addEventListener("click", () => showImage(activeImage + 1, 1));

document.querySelectorAll(".variant-option").forEach((option) => {
  option.addEventListener("click", () => selectVariant(option.dataset.variant));
});


const reviewList = document.querySelector(".review-list");
const reviewCards = [...reviewList.querySelectorAll(".review-card")];
const previousReviewButton = document.querySelector(".review-control--previous");
const nextReviewButton = document.querySelector(".review-control--next");
let reviewScrollFrame = 0;
let reviewScrollStart = 0;

reviewCards.forEach((card, index) => {
  card.setAttribute("role", "group");
  card.setAttribute("aria-label", `Avaliação ${index + 1} de ${reviewCards.length}`);
});

function getActiveReviewIndex() {
  const listCenter = reviewList.getBoundingClientRect().left + reviewList.clientWidth / 2;
  return reviewCards.reduce((closestIndex, card, index) => {
    const closestRect = reviewCards[closestIndex].getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    const closestDistance = Math.abs(closestRect.left + closestRect.width / 2 - listCenter);
    const distance = Math.abs(cardRect.left + cardRect.width / 2 - listCenter);
    return distance < closestDistance ? index : closestIndex;
  }, 0);
}

function updateReviewControls() {
  const activeIndex = getActiveReviewIndex();
  previousReviewButton.disabled = activeIndex === 0;
  nextReviewButton.disabled = activeIndex === reviewCards.length - 1;
  reviewCards.forEach((card, index) => {
    card.classList.toggle("is-active", index === activeIndex);
  });
}

function scrollToReview(index) {
  const card = reviewCards[index];
  if (!card) return;

  cancelAnimationFrame(reviewScrollFrame);
  reviewScrollFrame = 0;
  reviewList.classList.remove("is-animating");

  const listCenter = reviewList.getBoundingClientRect().left + reviewList.clientWidth / 2;
  const cardRect = card.getBoundingClientRect();
  const start = reviewList.scrollLeft;
  const target = Math.max(0, Math.min(
    reviewList.scrollWidth - reviewList.clientWidth,
    start + cardRect.left + cardRect.width / 2 - listCenter,
  ));
  const distance = target - start;

  if (!distance) {
    reviewList.scrollLeft = target;
    return;
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const duration = reducedMotion ? 420 : Math.min(680, Math.max(480, Math.abs(distance) * 0.58));
  const startedAt = performance.now();
  reviewScrollStart = start;
  reviewList.classList.add("is-animating");

  function animateReviewScroll(now) {
    const progress = Math.min(1, (now - startedAt) / duration);
    const easedProgress = progress < 0.5
      ? 4 * progress ** 3
      : 1 - ((-2 * progress + 2) ** 3) / 2;
    reviewList.scrollLeft = reviewScrollStart + distance * easedProgress;

    if (progress < 1) {
      reviewScrollFrame = requestAnimationFrame(animateReviewScroll);
      return;
    }

    reviewList.scrollLeft = target;
    reviewList.classList.remove("is-animating");
    reviewScrollFrame = 0;
  }

  reviewScrollFrame = requestAnimationFrame(animateReviewScroll);
}

previousReviewButton.addEventListener("click", () => {
  scrollToReview(getActiveReviewIndex() - 1);
});
nextReviewButton.addEventListener("click", () => {
  scrollToReview(getActiveReviewIndex() + 1);
});
reviewList.addEventListener("scroll", updateReviewControls, { passive: true });
reviewList.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    const direction = event.key === "ArrowRight" ? 1 : -1;
    scrollToReview(getActiveReviewIndex() + direction);
  }
});
let reviewDragStart;
reviewList.addEventListener("pointerdown", (event) => {
  cancelAnimationFrame(reviewScrollFrame);
  reviewScrollFrame = 0;
  reviewList.classList.remove("is-animating");
  if (event.pointerType !== "mouse" || event.button !== 0) return;
  reviewDragStart = { x: event.clientX, scrollLeft: reviewList.scrollLeft };
  reviewList.setPointerCapture(event.pointerId);
  reviewList.classList.add("is-dragging");
});
reviewList.addEventListener("wheel", () => {
  cancelAnimationFrame(reviewScrollFrame);
  reviewScrollFrame = 0;
  reviewList.classList.remove("is-animating");
}, { passive: true });
reviewList.addEventListener("pointermove", (event) => {
  if (!reviewDragStart) return;
  reviewList.scrollLeft = reviewDragStart.scrollLeft - (event.clientX - reviewDragStart.x);
});
function finishReviewDrag() {
  reviewDragStart = undefined;
  reviewList.classList.remove("is-dragging");
}
reviewList.addEventListener("pointerup", finishReviewDrag);
reviewList.addEventListener("pointercancel", finishReviewDrag);
reviewList.addEventListener("lostpointercapture", finishReviewDrag);
window.addEventListener("resize", updateReviewControls);
updateReviewControls();

const certificationTrack = document.querySelector(".cert-carousel__track");
const certificationCards = [...certificationTrack.querySelectorAll(".cert-card")];
const previousCertificationButton = document.querySelector(".cert-control--previous");
const nextCertificationButton = document.querySelector(".cert-control--next");
const certificationViewport = document.querySelector(".cert-carousel__viewport");
let activeCertificationIndex = 0;

function showCertification(index) {
  const previousTransform = certificationTrack.style.transform || "translate3d(0, 0, 0)";
  activeCertificationIndex = Math.max(0, Math.min(index, certificationCards.length - 1));
  const nextTransform = `translate3d(-${activeCertificationIndex * 100}%, 0, 0)`;
  certificationTrack.getAnimations().forEach((animation) => animation.cancel());
  certificationTrack.style.transform = nextTransform;
  if (previousTransform !== nextTransform) {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    certificationTrack.animate(
      [{ transform: previousTransform }, { transform: nextTransform }],
      {
        duration: reducedMotion ? 420 : 680,
        easing: "cubic-bezier(.22,1,.36,1)",
      },
    );
  }
  previousCertificationButton.disabled = activeCertificationIndex === 0;
  nextCertificationButton.disabled = activeCertificationIndex === certificationCards.length - 1;
  certificationCards.forEach((card, cardIndex) => {
    const isActive = cardIndex === activeCertificationIndex;
    card.classList.toggle("is-active", isActive);
    card.setAttribute("aria-hidden", String(!isActive));
  });
}

previousCertificationButton.addEventListener("click", () => {
  showCertification(activeCertificationIndex - 1);
});
nextCertificationButton.addEventListener("click", () => {
  showCertification(activeCertificationIndex + 1);
});

let certificationPointerStart;
certificationViewport.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  certificationPointerStart = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
  certificationViewport.setPointerCapture(event.pointerId);
});

certificationViewport.addEventListener("pointerup", (event) => {
  if (!certificationPointerStart || certificationPointerStart.pointerId !== event.pointerId) return;
  const deltaX = event.clientX - certificationPointerStart.x;
  const deltaY = event.clientY - certificationPointerStart.y;
  certificationPointerStart = undefined;
  if (Math.abs(deltaX) < 44 || Math.abs(deltaX) < Math.abs(deltaY)) return;
  showCertification(activeCertificationIndex + (deltaX < 0 ? 1 : -1));
});

certificationViewport.addEventListener("pointercancel", () => {
  certificationPointerStart = undefined;
});
certificationViewport.addEventListener("lostpointercapture", () => {
  certificationPointerStart = undefined;
});

certificationViewport.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    showCertification(activeCertificationIndex - 1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    showCertification(activeCertificationIndex + 1);
  }
});

certificationCards.forEach((card, index) => {
  card.setAttribute("role", "group");
  card.setAttribute("aria-label", `Certificado ${index + 1} de ${certificationCards.length}`);
});

showCertification(0);

function animateCartAdd(sourceButton) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const badge = document.querySelector("[data-cart-count]");
  if (!badge) return;

  const source = sourceButton.getBoundingClientRect();
  const destination = badge.getBoundingClientRect();
  const flyer = document.createElement("span");
  flyer.className = "cart-fly-item";
  flyer.setAttribute("aria-hidden", "true");
  flyer.textContent = "+1";
  flyer.style.left = `${source.left + source.width / 2}px`;
  flyer.style.top = `${source.top + source.height / 2}px`;
  document.body.append(flyer);

  const animation = flyer.animate([
    {
      left: `${source.left + source.width / 2}px`,
      top: `${source.top + source.height / 2}px`,
      transform: "translate(-50%, -50%) scale(1)",
      opacity: 1,
    },
    {
      left: `${destination.left + destination.width / 2}px`,
      top: `${destination.top + destination.height / 2}px`,
      transform: "translate(-50%, -50%) scale(.35)",
      opacity: .2,
    },
  ], {
    duration: 680,
    easing: "cubic-bezier(.22, .8, .34, 1)",
  });
  animation.onfinish = () => flyer.remove();
}

document.querySelector("#add-to-cart").addEventListener("click", (event) => {
  const added = addToCart(selectedVariant);
  if (!added) return;

  animateCartAdd(event.currentTarget);
  updateCartBadge();
  cartFeedback.hidden = false;
  cartFeedback.textContent = `Colchão ${PRODUCT_VARIANTS[selectedVariant].label} adicionado ao carrinho.`;
});

function selectVariant(variant) {
  if (variant !== "solteiro" && variant !== "casal") {
    throw new Error(`Tamanho de colchão não reconhecido: ${variant}`);
  }

  const prices = PRODUCT_VARIANTS[variant];
  const discount = Math.round(((prices.oldPrice - prices.price) / prices.oldPrice) * 100);
  selectedVariant = variant;
  const title = `Colchão ${prices.label} Molas Ensacadas Airtech Springpocket Ortobom ${prices.titleDimensions}`;
  productTitle.textContent = title;
  document.title = `${title} | Airtech`;
  if (descriptionWidth) {
    descriptionWidth.textContent = prices.descriptionWidth;
  }
  oldPriceValue.textContent = formatPrice(prices.oldPrice);
  currentPriceValue.textContent = formatPrice(prices.price);
  discountValue.textContent = `↓ ${discount}%`;

  document.querySelectorAll(".variant-option").forEach((control) => {
    const isSelected = control.dataset.variant === variant;
    control.classList.toggle("is-selected", isSelected);
    control.setAttribute("aria-pressed", String(isSelected));
  });

  document.querySelectorAll(".category-variant").forEach((control) => {
    control.classList.toggle("is-selected", control.dataset.variant === variant);
  });

  currentImages = productImagesByVariant[variant];
  showImage(0);
}

showImage(0);
updateCartBadge();

const productHeader = document.querySelector(".site-header--product");
if (productHeader) {
  const updateProductHeader = () => {
    productHeader.classList.toggle("is-compact", window.scrollY > 12);
  };
  window.addEventListener("scroll", updateProductHeader, { passive: true });
  updateProductHeader();
}
