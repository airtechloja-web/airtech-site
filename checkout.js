import {
  PRODUCT_VARIANTS,
  formatPrice,
  getCart,
  getCartCount,
  getCartTotal,
  removeFromCart,
  setCartQuantity,
  updateCartBadge,
} from "./cart-store.js";

const checkoutContent = document.querySelector("#checkout-content");
const emptyCart = document.querySelector("#checkout-empty");
const itemsContainer = document.querySelector("#checkout-items");
const itemCount = document.querySelector("#checkout-item-count");
const summaryCount = document.querySelector("#checkout-summary-count");
const subtotal = document.querySelector("#checkout-subtotal");
const total = document.querySelector("#checkout-total");
const checkoutFlow = document.querySelector("#checkout-flow");
const flowItems = document.querySelector("#checkout-flow-items");
const flowTotal = document.querySelector("#checkout-flow-total");
const checkoutTitle = document.querySelector("#checkout-title");
const checkoutIntro = document.querySelector("#checkout-intro");
const identificationForm = document.querySelector("#identification-form");
const deliveryForm = document.querySelector("#delivery-form");
const customerNameInput = document.querySelector("#customer-name");
const customerPhoneInput = document.querySelector("#customer-phone");
const customerEmailInput = document.querySelector("#customer-email");
const deliveryPostalCodeInput = document.querySelector("#delivery-postal-code");
let checkoutStarted = false;
let currentStep = "identification";

function titleCaseName(value) {
  return value.toLocaleLowerCase("pt-BR").replace(/(^|[\s'-])([\p{L}])/gu, (_, separator, letter) =>
    `${separator}${letter.toLocaleUpperCase("pt-BR")}`);
}

function formatPostalCode(value) {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
}

function applyTitleCase(input) {
  input.addEventListener("input", () => {
    const caret = input.selectionStart ?? input.value.length;
    const formattedPrefix = titleCaseName(input.value.slice(0, caret));
    input.value = titleCaseName(input.value);
    input.setSelectionRange(formattedPrefix.length, formattedPrefix.length);
  });
}

function formatBrazilianPhone(value) {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 2) return digits ? `(${digits}` : "";

  const areaCode = digits.slice(0, 2);
  const localNumber = digits.slice(2);
  const mobile = digits.length > 10;
  const groupSize = mobile ? 5 : 4;
  const formattedNumber = localNumber.length > groupSize
    ? `${localNumber.slice(0, groupSize)}-${localNumber.slice(groupSize)}`
    : localNumber;
  return `(${areaCode}) ${formattedNumber}`;
}

function formatCustomerPhoneInput(preserveCaret = false) {
  const caret = customerPhoneInput.selectionStart ?? customerPhoneInput.value.length;
  const digitsBeforeCaret = preserveCaret
    ? customerPhoneInput.value.slice(0, caret).replace(/\D/g, "").length
    : 0;
  customerPhoneInput.value = formatBrazilianPhone(customerPhoneInput.value);

  if (preserveCaret) {
    let cursor = 0;
    let digitsSeen = 0;
    while (cursor < customerPhoneInput.value.length && digitsSeen < digitsBeforeCaret) {
      if (/\d/.test(customerPhoneInput.value[cursor])) digitsSeen += 1;
      cursor += 1;
    }
    customerPhoneInput.setSelectionRange(cursor, cursor);
  }

  customerPhoneInput.setCustomValidity("");
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

function formatCardNumber(value) {
  const digits = value.replace(/\D/g, "").slice(0, 19);
  return digits.match(/.{1,4}/g)?.join(" ") || "";
}

function formatCardExpiry(value) {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

function isValidCardNumber(value) {
  const digits = value.replace(/\D/g, "");
  if (!/^\d{13,19}$/.test(digits) || /^(\d)\1+$/.test(digits)) return false;

  let sum = 0;
  let doubleDigit = false;
  for (let index = digits.length - 1; index >= 0; index -= 1) {
    let digit = Number(digits[index]);
    if (doubleDigit) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    doubleDigit = !doubleDigit;
  }
  return sum % 10 === 0;
}

function isValidCardExpiry(value) {
  const match = value.match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  const now = new Date();
  return year > now.getFullYear() ||
    (year === now.getFullYear() && month >= now.getMonth() + 1);
}

function createTextElement(tagName, className, text) {
  const element = document.createElement(tagName);
  element.className = className;
  element.textContent = text;
  return element;
}

function createCartItem(item) {
  const product = PRODUCT_VARIANTS[item.variant];
  const article = document.createElement("article");
  article.className = "checkout-item";
  article.dataset.variant = item.variant;

  const image = document.createElement("img");
  image.className = "checkout-item__image";
  image.src = product.image;
  image.alt = `Colchão Airtech Springpocket ${product.label}`;

  const details = document.createElement("div");
  details.className = "checkout-item__details";
  details.append(
    createTextElement("h3", "checkout-item__title", "Colchão Airtech Springpocket Ortobom"),
    createTextElement("p", "checkout-item__variant", `Tamanho ${product.label} · ${product.dimensions}`),
    createTextElement("p", "checkout-item__unit-price", `${formatPrice(product.price)} cada`),
  );

  const actions = document.createElement("div");
  actions.className = "checkout-item__actions";
  const quantityControl = document.createElement("div");
  quantityControl.className = "quantity-control";
  quantityControl.setAttribute("aria-label", `Quantidade: ${item.quantity}`);

  const decreaseButton = createTextElement("button", "quantity-control__button", "−");
  decreaseButton.type = "button";
  decreaseButton.dataset.action = "decrease";
  decreaseButton.disabled = item.quantity === 1;
  decreaseButton.setAttribute("aria-label", `Diminuir quantidade do tamanho ${product.label}`);

  const quantity = createTextElement("span", "quantity-control__value", String(item.quantity));
  quantity.setAttribute("aria-live", "polite");

  const increaseButton = createTextElement("button", "quantity-control__button", "+");
  increaseButton.type = "button";
  increaseButton.dataset.action = "increase";
  increaseButton.setAttribute("aria-label", `Aumentar quantidade do tamanho ${product.label}`);

  quantityControl.append(decreaseButton, quantity, increaseButton);
  const lineTotal = createTextElement("strong", "checkout-item__total", formatPrice(product.price * item.quantity));
  const removeButton = createTextElement("button", "checkout-item__remove", "Remover");
  removeButton.type = "button";
  removeButton.dataset.action = "remove";
  removeButton.setAttribute("aria-label", `Remover colchão tamanho ${product.label} do carrinho`);
  actions.append(quantityControl, lineTotal, removeButton);

  article.append(image, details, actions);
  return article;
}

function renderFlowSummary(items, cartTotal) {
  const rows = items.map((item) => {
    const product = PRODUCT_VARIANTS[item.variant];
    const row = document.createElement("div");
    row.className = "checkout-flow__item";
    row.append(
      createTextElement("span", "checkout-flow__item-name", `${product.label} · ${item.quantity} un.`),
      createTextElement("strong", "checkout-flow__item-price", formatPrice(product.price * item.quantity)),
    );
    return row;
  });

  flowItems.replaceChildren(...rows);
  flowTotal.textContent = formatPrice(cartTotal);
}

function showCheckoutStep(step) {
  const steps = ["identification", "delivery", "payment"];
  if (!steps.includes(step)) throw new RangeError(`Etapa de checkout não reconhecida: ${step}`);

  currentStep = step;
  document.querySelectorAll("[data-checkout-step]").forEach((section) => {
    section.hidden = section.dataset.checkoutStep !== step;
  });
  document.querySelectorAll("[data-step-indicator]").forEach((indicator, index) => {
    const indicatorStep = indicator.dataset.stepIndicator;
    const isCurrent = indicatorStep === step;
    const isComplete = steps.indexOf(indicatorStep) < steps.indexOf(step);
    indicator.classList.toggle("is-current", isCurrent);
    indicator.classList.toggle("is-complete", isComplete);
    if (isCurrent) {
      indicator.setAttribute("aria-current", "step");
    } else {
      indicator.removeAttribute("aria-current");
    }
    indicator.querySelector("span").textContent = isComplete ? "✓" : String(index + 1);
  });

  const headings = {
    identification: ["Identificação", "Informe seus dados para o pedido."],
    delivery: ["Entrega", "Informe o endereço para entrega do pedido."],
    payment: ["Pagamento", "Escolha uma forma de pagamento."],
  };
  checkoutTitle.textContent = `Finalizar compra — ${headings[step][0]}`;
  checkoutIntro.textContent = headings[step][1];
  document.title = `Finalizar compra — ${headings[step][0]} | Airtech`;
}

function renderCart() {
  const items = getCart();
  const count = getCartCount(items);
  const cartTotal = getCartTotal(items);

  updateCartBadge(items);
  itemsContainer.replaceChildren(...items.map(createCartItem));
  renderFlowSummary(items, cartTotal);
  checkoutContent.hidden = items.length === 0 || checkoutStarted;
  checkoutFlow.hidden = items.length === 0 || !checkoutStarted;
  emptyCart.hidden = items.length > 0;
  itemCount.textContent = `(${count})`;
  summaryCount.textContent = String(count);
  subtotal.textContent = formatPrice(cartTotal);
  total.textContent = formatPrice(cartTotal);
  if (items.length === 0 && checkoutStarted) {
    checkoutStarted = false;
    checkoutContent.hidden = true;
    checkoutFlow.hidden = true;
    emptyCart.hidden = false;
    checkoutTitle.textContent = "Seu carrinho";
    checkoutIntro.textContent = "Confira os itens e as quantidades do seu pedido.";
    document.title = "Seu carrinho | Airtech";
  }
}

document.querySelector("#start-checkout").addEventListener("click", () => {
  if (getCart().length === 0) return;
  checkoutStarted = true;
  showCheckoutStep("identification");
  renderCart();
  customerNameInput.focus();
});

applyTitleCase(customerNameInput);
customerNameInput.addEventListener("input", () => {
  customerNameInput.setCustomValidity(
    customerNameInput.value.trim().length >= 2 ? "" : "Digite seu nome completo.",
  );
});

customerPhoneInput.addEventListener("input", () => {
  formatCustomerPhoneInput(true);
});
customerPhoneInput.addEventListener("change", () => formatCustomerPhoneInput());
customerPhoneInput.addEventListener("blur", () => formatCustomerPhoneInput());

customerEmailInput.addEventListener("input", () => {
  customerEmailInput.setCustomValidity(
    !customerEmailInput.value || isValidEmail(customerEmailInput.value)
      ? ""
      : "Digite um e-mail válido, como nome@dominio.com.br.",
  );
});

for (const selector of [
  "#delivery-street",
  "#delivery-neighborhood",
  "#delivery-complement",
  "#delivery-city",
]) {
  applyTitleCase(document.querySelector(selector));
}

formatDigitsInput(deliveryPostalCodeInput, formatPostalCode);
deliveryPostalCodeInput.addEventListener("input", () => {
  const valid = /^\d{5}-\d{3}$/.test(deliveryPostalCodeInput.value);
  deliveryPostalCodeInput.setCustomValidity(
    !deliveryPostalCodeInput.value || valid ? "" : "Digite um CEP válido com 8 números.",
  );
});

identificationForm.addEventListener("submit", (event) => {
  event.preventDefault();
  formatCustomerPhoneInput();
  if (!identificationForm.reportValidity()) return;
  showCheckoutStep("delivery");
  document.querySelector("#delivery-street").focus();
});

deliveryForm.addEventListener("submit", (event) => {
  event.preventDefault();
  showCheckoutStep("payment");
  document.querySelector("#payment-title").focus();
});

document.querySelectorAll("[data-go-to]").forEach((button) => {
  button.addEventListener("click", () => {
    showCheckoutStep(button.dataset.goTo);
    const step = document.querySelector(`[data-checkout-step="${currentStep}"]`);
    step.querySelector("input, select, button")?.focus();
  });
});

document.querySelector("#back-to-cart").addEventListener("click", () => {
  checkoutStarted = false;
  checkoutContent.hidden = false;
  checkoutFlow.hidden = true;
  checkoutTitle.textContent = "Seu carrinho";
  checkoutIntro.textContent = "Confira os itens e as quantidades do seu pedido.";
  document.title = "Seu carrinho | Airtech";
  document.querySelector("#start-checkout").focus();
});

itemsContainer.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;

  const button = event.target.closest("button[data-action]");
  const itemElement = button?.closest(".checkout-item");
  if (!button || !itemElement) return;

  const variant = itemElement.dataset.variant;
  if (variant !== "casal" && variant !== "solteiro") {
    throw new RangeError(`Tamanho de colchão não reconhecido: ${variant}`);
  }

  const item = getCart().find((cartItem) => cartItem.variant === variant);
  if (!item) throw new RangeError("O item não foi encontrado no carrinho.");

  if (button.dataset.action === "remove") {
    removeFromCart(variant);
  } else if (button.dataset.action === "increase") {
    setCartQuantity(variant, item.quantity + 1);
  } else if (button.dataset.action === "decrease" && item.quantity > 1) {
    setCartQuantity(variant, item.quantity - 1);
  } else {
    return;
  }

  renderCart();
});

window.addEventListener("storage", (event) => {
  if (event.key === "airtech-cart-v1") renderCart();
});

renderCart();

let turnstileWidgetId;
let turnstileSiteKey;
let turnstileLoadPromise;
let customerFingerprint;

function getCustomerFingerprint() {
  if (customerFingerprint) return customerFingerprint;
  const key = "airtech-customer-fingerprint-v1";
  try {
    const saved = window.sessionStorage.getItem(key);
    if (saved && /^fp_[0-9a-f-]{36}$/i.test(saved)) {
      customerFingerprint = saved;
      return customerFingerprint;
    }
  } catch {
    // Keep an in-memory fingerprint when browser storage is unavailable.
  }
  customerFingerprint = `fp_${window.crypto.randomUUID()}`;
  try {
    window.sessionStorage.setItem(key, customerFingerprint);
  } catch {
    // The fingerprint remains stable for this page session.
  }
  return customerFingerprint;
}

async function ensureTurnstile() {
  if (turnstileLoadPromise) return turnstileLoadPromise;
  turnstileLoadPromise = (async () => {
    const response = await fetch("https://airtech-payments-api.airtechloja.workers.dev/api/card/config", {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    const config = await response.json().catch(() => null);
    if (!response.ok || config?.enabled !== true ||
        typeof config.turnstileSiteKey !== "string" ||
        !/^0x[A-Za-z0-9_-]+$/.test(config.turnstileSiteKey)) {
      throw new Error("Pagamento seguro ainda não está disponível. Tente novamente mais tarde.");
    }

    turnstileSiteKey = config.turnstileSiteKey;
    if (!window.turnstile) {
      await new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js";
        script.async = true;
        script.onload = resolve;
        script.onerror = () => reject(new Error("Não foi possível carregar a proteção contra fraude."));
        document.head.append(script);
      });
    }

    const container = document.querySelector("#checkout-turnstile");
    if (container && !turnstileWidgetId) {
      turnstileWidgetId = window.turnstile.render(container, {
        sitekey: turnstileSiteKey,
        size: "normal",
      });
    }
  })().catch((error) => {
    turnstileLoadPromise = undefined;
    throw error;
  });
  return turnstileLoadPromise;
}

async function getTurnstileToken() {
  await ensureTurnstile();
  const response = window.turnstile?.getResponse(turnstileWidgetId);
  if (typeof response !== "string" || !response) {
    throw new Error("Complete a verificação de segurança antes de pagar.");
  }
  return response;
}

const PAYMENTS_API_URL = "https://airtech-payments-api.airtechloja.workers.dev";
const PIX_API_URL = `${PAYMENTS_API_URL}/api/pix`;
const PIX_STATUS_API_URL = `${PIX_API_URL}/status`;
const payPixButton = document.querySelector("#pay-pix");
const pixCpfInput = document.querySelector("#pix-cpf");
const pixStatus = document.querySelector("#pix-payment-status");
const pixPaymentResult = document.querySelector("#pix-payment-result");
const pixPaymentCode = document.querySelector("#pix-payment-code");
const pixPaymentQr = document.querySelector("#pix-payment-qr");
const pixCopyCodeButton = document.querySelector("#pix-copy-code");
const PIX_STATUS_POLL_INTERVAL = 15000;
const PIX_STATUS_MAX_POLLS = 120;
let activePixPaymentId = null;
let pixStatusPollTimer;
let pixChargeNeedsSupport = false;
let pixIdempotencyKey;

const PIX_IDEMPOTENCY_STORAGE_KEY = "airtech-pix-idempotency-v1";

function getPixIdempotencyKey() {
  if (pixIdempotencyKey) return pixIdempotencyKey;

  let savedKey;
  try {
    savedKey = window.localStorage.getItem(PIX_IDEMPOTENCY_STORAGE_KEY);
  } catch {
    throw new Error("Não foi possível manter a segurança da tentativa Pix. Habilite o armazenamento do navegador e tente novamente.");
  }

  if (typeof savedKey === "string" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(savedKey)) {
    pixIdempotencyKey = savedKey;
    return pixIdempotencyKey;
  }

  const newKey = window.crypto.randomUUID();
  try {
    window.localStorage.setItem(PIX_IDEMPOTENCY_STORAGE_KEY, newKey);
  } catch {
    throw new Error("Não foi possível salvar a chave segura da tentativa Pix. Habilite o armazenamento do navegador e tente novamente.");
  }
  pixIdempotencyKey = newKey;
  return pixIdempotencyKey;
}

function clearPixIdempotencyKey() {
  try {
    window.localStorage.removeItem(PIX_IDEMPOTENCY_STORAGE_KEY);
    pixIdempotencyKey = undefined;
  } catch {
    pixChargeNeedsSupport = true;
    pixStatus.textContent = "Pagamento confirmado, mas não foi possível encerrar a chave local da cobrança. Contate o suporte antes de iniciar outro pedido.";
    pixStatus.style.color = "#8a4b08";
  }
}

function formatCpf(value) {
  return value
    .replace(/\D/g, "")
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

function formatDigitsInput(input, formatter) {
  input.addEventListener("input", () => {
    const digitsBeforeCursor = input.value.slice(0, input.selectionStart ?? input.value.length).replace(/\D/g, "").length;
    input.value = formatter(input.value);

    let cursor = 0;
    let digitsSeen = 0;
    while (cursor < input.value.length && digitsSeen < digitsBeforeCursor) {
      if (/\d/.test(input.value[cursor])) digitsSeen += 1;
      cursor += 1;
    }
    input.setSelectionRange(cursor, cursor);
  });
}

// ==========================================
// PIX PAYMENT MODULE
function isValidCpf(value) {
  const cpf = value.replace(/\D/g, "");
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;

  const calculateDigit = (digits, factor) => {
    const total = digits
      .split("")
      .reduce((sum, digit) => sum + Number(digit) * factor--, 0);
    const remainder = (total * 10) % 11;
    return remainder === 10 ? 0 : remainder;
  };

  return (
    calculateDigit(cpf.slice(0, 9), 10) === Number(cpf[9]) &&
    calculateDigit(cpf.slice(0, 10), 11) === Number(cpf[10])
  );
}

function stopPixStatusPolling() {
  window.clearTimeout(pixStatusPollTimer);
  pixStatusPollTimer = undefined;
}

async function pollPixPaymentStatus(paymentId, pollCount = 0) {
  if (activePixPaymentId !== paymentId) return;

  if (pollCount >= PIX_STATUS_MAX_POLLS) {
    pixStatus.textContent = "O Pix ainda não foi confirmado automaticamente. O código continua disponível para pagamento; atualize o status ou contate o suporte.";
    pixStatus.style.color = "#8a4b08";
    return;
  }

  try {
    const response = await fetch(PIX_STATUS_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentId }),
      signal: AbortSignal.timeout(12000),
    });
    const data = await response.json().catch(() => null);

    if (!response.ok || data?.ok !== true) {
      throw new Error(data?.error || "Não foi possível consultar o status do Pix.");
    }

    if (data.status === "paid") {
      activePixPaymentId = null;
      stopPixStatusPolling();
      clearPixIdempotencyKey();
      for (const item of getCart()) removeFromCart(item.variant);
      updateCartBadge([]);
      window.location.assign(
        `./pagamento-sucesso.html?payment_method=pix&payment_id=${encodeURIComponent(paymentId)}`,
      );
      return;
    }

    if (data.status !== "pending") {
      throw new Error("O backend retornou um status Pix não reconhecido.");
    }

    pixStatus.textContent = "Aguardando o pagamento Pix. Consultando novamente em instantes...";
    pixStatus.style.color = "#8a4b08";
  } catch {
    pixStatus.textContent = "Pix gerado. Não consegui atualizar o status agora; vou tentar novamente automaticamente.";
    pixStatus.style.color = "#8a4b08";
  }

  pixStatusPollTimer = window.setTimeout(
    () => pollPixPaymentStatus(paymentId, pollCount + 1),
    PIX_STATUS_POLL_INTERVAL,
  );
}

async function createPixCharge(cpfValue) {
  if (activePixPaymentId) return;

  const cartItems = getCart();
  if (cartItems.length === 0) {
    pixStatus.textContent = "Seu carrinho está vazio. Adicione um produto antes de pagar com Pix.";
    pixStatus.hidden = false;
    pixStatus.style.color = "#cc0000";
    return;
  }

  const amount = getCartTotal(cartItems);
  const customerName = customerNameInput.value.trim();
  const customerPhone = customerPhoneInput.value.trim();
  const customerEmail = customerEmailInput.value.trim();
  const items = cartItems.map((item) => {
    return {
      variant: item.variant,
      quantity: item.quantity,
    };
  });

  pixPaymentResult.hidden = true;
  pixPaymentQr.hidden = true;
  pixPaymentQr.removeAttribute("src");
  pixStatus.removeAttribute("data-payment-status");
  stopPixStatusPolling();
  pixStatus.textContent = "Gerando cobrança Pix...";
  pixStatus.hidden = false;
  pixStatus.style.color = "#8a4b08";
  payPixButton.disabled = true;

  try {
    const idempotencyKey = getPixIdempotencyKey();
    const turnstileToken = await getTurnstileToken();
    const response = await fetch(PIX_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        idempotencyKey,
        amount,
        turnstileToken,
        items,
        customer: {
          name: customerName,
          phone: customerPhone,
          email: customerEmail,
          document: cpfValue.replace(/\D/g, ""),
          fingerprint: getCustomerFingerprint(),
        },
        address: {
          street: document.querySelector("#delivery-street").value.trim(),
          neighborhood: document.querySelector("#delivery-neighborhood").value.trim(),
          complement: document.querySelector("#delivery-complement").value.trim(),
          postalCode: document.querySelector("#delivery-postal-code").value.trim(),
          city: document.querySelector("#delivery-city").value.trim(),
          state: document.querySelector("#delivery-state").value.trim(),
        },
      }),
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      if (data?.paymentCreated === true) {
        pixChargeNeedsSupport = true;
      }
      throw new Error(data?.error || "Não foi possível gerar o Pix.");
    }

    if (!data || typeof data !== "object") {
      throw new Error("A resposta do backend não trouxe os dados da cobrança Pix.");
    }

    if (data?.provider === "cakto" &&
        typeof data.paymentId === "string" &&
        typeof data.qrCode === "string" && data.qrCode.trim()) {
      pixPaymentCode.value = data.qrCode;
      try {
        const QRCode = await import("https://cdn.jsdelivr.net/npm/qrcode@1.5.4/+esm");
        pixPaymentQr.src = await QRCode.toDataURL(data.qrCode, {
          errorCorrectionLevel: "M",
          margin: 1,
          width: 280,
        });
        pixPaymentQr.hidden = false;
      } catch {
        pixStatus.textContent = "Pix criado. Não foi possível desenhar o QR Code; use o código copia e cola abaixo.";
        pixStatus.style.color = "#8a4b08";
      }
      const paymentId = data.paymentId;
      activePixPaymentId = paymentId;
      pixCpfInput.disabled = true;
      pixStatus.dataset.paymentStatus = "pending";
      pixPaymentResult.hidden = false;
      if (pixPaymentQr.hidden) {
        pixStatus.textContent = "Pix criado. Use o código copia e cola abaixo; o status será atualizado automaticamente.";
        pixStatus.style.color = "#8a4b08";
      } else {
        pixStatus.textContent = "Cobrança Pix criada. Aguardando pagamento; o status será atualizado automaticamente.";
        pixStatus.style.color = "#1a7f3d";
      }
      pixCopyCodeButton.focus();
      void pollPixPaymentStatus(paymentId);
      return;
    }

    throw new Error("A resposta do gateway não trouxe um Pix válido para acompanhar. Não tente pagar novamente; contate o suporte.");
  } catch (error) {
    pixStatus.textContent = error.message || "Não foi possível gerar a cobrança Pix no momento.";
    pixStatus.hidden = false;
    pixStatus.style.color = "#cc0000";
  } finally {
    payPixButton.disabled = pixChargeNeedsSupport || Boolean(activePixPaymentId) || !isValidCpf(pixCpfInput.value);
  }
}

formatDigitsInput(pixCpfInput, formatCpf);
pixCpfInput.addEventListener("input", () => {
  const valid = isValidCpf(pixCpfInput.value);
  pixCpfInput.setCustomValidity(valid || !pixCpfInput.value ? "" : "Digite um CPF válido.");
  payPixButton.disabled = pixChargeNeedsSupport || Boolean(activePixPaymentId) || !valid;
  pixStatus.hidden = true;
});

payPixButton?.addEventListener("click", async () => {
  if (!isValidCpf(pixCpfInput.value)) {
    pixCpfInput.setCustomValidity("Digite um CPF válido.");
    pixCpfInput.reportValidity();
    return;
  }

  pixCpfInput.setCustomValidity("");
  await createPixCharge(pixCpfInput.value);
});

pixCopyCodeButton?.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(pixPaymentCode.value);
    pixStatus.textContent = "Código Pix copiado. Cole-o no aplicativo do seu banco para pagar.";
    pixStatus.style.color = "#1a7f3d";
  } catch {
    pixPaymentCode.focus();
    pixPaymentCode.select();
    pixStatus.textContent = "Não foi possível copiar automaticamente. Selecione e copie o código Pix acima.";
    pixStatus.style.color = "#8a4b08";
  }
});

const CARD_API_URL = `${PAYMENTS_API_URL}/api/card`;
const CARD_STATUS_API_URL = `${CARD_API_URL}/status`;
const cardPaymentForm = document.querySelector("#card-payment-form");
const cardPaymentButton = document.querySelector("#pay-card");
const cardPaymentStatus = document.querySelector("#card-payment-status");
const CARD_STATUS_POLL_INTERVAL = 5000;
const CARD_STATUS_MAX_POLLS = 60;
let caktoSdkPromise;
let activeCardOrderId = null;
let cardStatusPollTimer;
let cardChargeNeedsSupport = false;

function clearCardFields() {
  for (const selector of ["#card-holder-name", "#card-number", "#card-expiry", "#card-cvv"]) {
    const input = document.querySelector(selector);
    if (input) input.value = "";
  }
}

async function loadCaktoSdk() {
  if (!caktoSdkPromise) {
    caktoSdkPromise = (async () => {
      const response = await fetch(`${CARD_API_URL}/config`, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(10000),
      });
      const config = await response.json().catch(() => null);
      if (!response.ok || config?.enabled !== true ||
          typeof config.sdkClientId !== "string" ||
          !config.sdkClientId ||
          config.sdkUrl !== "https://cakto-sdk.pages.dev/cakto-sdk.min.js") {
        throw new Error("Pagamento por cartão ainda não está configurado. Escolha Pix ou tente novamente mais tarde.");
      }

      if (!window.Cakto?.CaktoSDK) {
        await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = config.sdkUrl;
          script.async = true;
          script.onload = resolve;
          script.onerror = () => reject(new Error("Não foi possível carregar o serviço seguro de cartão da Cakto."));
          document.head.append(script);
        });
      }

      if (!window.Cakto?.CaktoSDK) {
        throw new Error("O serviço de cartão da Cakto não carregou corretamente.");
      }
      const sdk = new window.Cakto.CaktoSDK({ client_id: config.sdkClientId });
      await sdk.initAntifraud();
      return sdk;
    })().catch((error) => {
      caktoSdkPromise = null;
      throw error;
    });
  }
  return caktoSdkPromise;
}

function getCardData() {
  const expiry = document.querySelector("#card-expiry").value;
  const [expMonth, expYear] = expiry.split("/");
  const card = {
    holderName: document.querySelector("#card-holder-name").value.trim(),
    cardNumber: document.querySelector("#card-number").value.replace(/\D/g, ""),
    expMonth,
    expYear: expYear ? `20${expYear}` : "",
    cvv: document.querySelector("#card-cvv").value,
  };
  const month = Number(card.expMonth);
  const fullYear = Number(card.expYear);
  if (!isValidCardNumber(card.cardNumber) ||
      !Number.isInteger(month) || month < 1 || month > 12 ||
      !Number.isInteger(fullYear) ||
      !isValidCardExpiry(expiry) ||
      !/^\d{3,4}$/.test(card.cvv) ||
      card.holderName.length < 2) {
    throw new Error("Confira os dados do cartão e tente novamente.");
  }
  return card;
}

const cardNumberInput = document.querySelector("#card-number");
const cardExpiryInput = document.querySelector("#card-expiry");
const cardCvvInput = document.querySelector("#card-cvv");

formatDigitsInput(cardNumberInput, formatCardNumber);
cardNumberInput.addEventListener("input", () => {
  cardNumberInput.setCustomValidity(
    !cardNumberInput.value || isValidCardNumber(cardNumberInput.value)
      ? ""
      : "Digite um número de cartão completo e válido.",
  );
});

formatDigitsInput(cardExpiryInput, formatCardExpiry);
cardExpiryInput.addEventListener("input", () => {
  cardExpiryInput.setCustomValidity(
    !cardExpiryInput.value || isValidCardExpiry(cardExpiryInput.value)
      ? ""
      : "Digite uma validade futura no formato MM/AA.",
  );
});

formatDigitsInput(cardCvvInput, (value) => value.replace(/\D/g, "").slice(0, 4));
cardCvvInput.addEventListener("input", () => {
  cardCvvInput.setCustomValidity(
    !cardCvvInput.value || /^\d{3,4}$/.test(cardCvvInput.value)
      ? ""
      : "Digite o código de segurança de 3 ou 4 números.",
  );
});

function stopCardStatusPolling() {
  window.clearTimeout(cardStatusPollTimer);
  cardStatusPollTimer = undefined;
}

async function pollCardPaymentStatus(orderId, pollCount = 0) {
  if (activeCardOrderId !== orderId) return;
  if (pollCount >= CARD_STATUS_MAX_POLLS) {
    cardPaymentStatus.textContent = "O pagamento ainda está sendo confirmado. Não tente pagar novamente; atualize o status ou contate o suporte.";
    cardPaymentStatus.style.color = "#8a4b08";
    return;
  }

  try {
    const response = await fetch(CARD_STATUS_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId }),
      signal: AbortSignal.timeout(12000),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || data?.ok !== true) {
      throw new Error(data?.error || "Não foi possível consultar o status do pagamento.");
    }

    if (data.status === "paid") {
      activeCardOrderId = null;
      stopCardStatusPolling();
      for (const item of getCart()) removeFromCart(item.variant);
      updateCartBadge([]);
      window.location.assign(`./pagamento-sucesso.html?order_id=${encodeURIComponent(orderId)}`);
      return;
    }
    if (data.status === "declined") {
      activeCardOrderId = null;
      stopCardStatusPolling();
      cardPaymentStatus.textContent = "O pagamento não foi aprovado. Confira com o banco ou tente outro cartão.";
      cardPaymentStatus.style.color = "#cc0000";
      cardPaymentButton.disabled = false;
      return;
    }
    if (data.status === "refunded") {
      activeCardOrderId = null;
      stopCardStatusPolling();
      cardPaymentStatus.textContent = "Esta transação foi estornada. Fale com o suporte antes de tentar novamente.";
      cardPaymentStatus.style.color = "#8a4b08";
      cardChargeNeedsSupport = true;
      return;
    }
    if (data.status !== "pending") {
      throw new Error("O backend retornou um status de pagamento não reconhecido.");
    }
    cardPaymentStatus.textContent = "Pagamento enviado à Cakto. Aguardando confirmação segura...";
    cardPaymentStatus.style.color = "#8a4b08";
  } catch {
    cardPaymentStatus.textContent = "A confirmação ainda está pendente. Não tente pagar novamente; vou consultar o gateway outra vez.";
    cardPaymentStatus.style.color = "#8a4b08";
  }

  cardStatusPollTimer = window.setTimeout(
    () => pollCardPaymentStatus(orderId, pollCount + 1),
    CARD_STATUS_POLL_INTERVAL,
  );
}

cardPaymentForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (activeCardOrderId || cardChargeNeedsSupport) return;
  if (!cardPaymentForm.reportValidity()) return;
  if (!isValidCpf(pixCpfInput.value)) {
    pixCpfInput.setCustomValidity("Digite um CPF válido.");
    pixCpfInput.reportValidity();
    return;
  }

  const cartItems = getCart();
  if (cartItems.length === 0) {
    cardPaymentStatus.textContent = "Seu carrinho está vazio.";
    cardPaymentStatus.hidden = false;
    return;
  }

  cardPaymentButton.disabled = true;
  cardPaymentStatus.hidden = false;
  cardPaymentStatus.textContent = "Preparando pagamento seguro com a Cakto...";
  cardPaymentStatus.style.color = "#8a4b08";
  let requestSubmitted = false;

  try {
    const card = getCardData();
    const sdk = await loadCaktoSdk();
    const amount = getCartTotal(cartItems);
    const customer = {
      amount,
      currency: "BRL",
      email: document.querySelector("#customer-email").value.trim(),
      name: document.querySelector("#customer-name").value.trim(),
      phone: document.querySelector("#customer-phone").value.trim(),
      paymentMethod: "credit",
      address: {
        street: document.querySelector("#delivery-street").value.trim(),
        number: "S/N",
        complement: document.querySelector("#delivery-complement").value.trim(),
        city: document.querySelector("#delivery-city").value.trim(),
        state: document.querySelector("#delivery-state").value.trim(),
        zipcode: document.querySelector("#delivery-postal-code").value.trim(),
      },
    };
    const tokenResult = await sdk.createToken(card);
    const cardToken = tokenResult?.cardToken;
    if (typeof cardToken !== "string" || !cardToken) {
      throw new Error("A Cakto não retornou um token de cartão válido. Nenhum pagamento foi enviado.");
    }

    const authResult = await sdk.authenticate3DS({ card, customer });
    if (authResult?.success !== true) {
      throw new Error(authResult?.error || "A autenticação 3DS não foi concluída. Nenhum pagamento foi enviado.");
    }
    await sdk.completeAntifraudProfile();
    const antifraudReference = sdk.getAntifraudReference();
    clearCardFields();
    if (typeof antifraudReference !== "string" || !antifraudReference) {
      throw new Error("A Cakto não retornou a referência antifraude. Nenhum pagamento foi enviado.");
    }

    const orderItems = cartItems.map((item) => ({
      variant: item.variant,
      quantity: item.quantity,
    }));
    const turnstileToken = await getTurnstileToken();
    requestSubmitted = true;
    const response = await fetch(CARD_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount,
        items: orderItems,
        cardToken,
        threeDSecure: {
          cavv: authResult.cavv ?? null,
          eci: authResult.eci ?? null,
          xid: authResult.xid ?? null,
          referenceId: authResult.referenceId ?? null,
          version: authResult.version ?? null,
          ...(authResult.dataOnly === undefined ? {} : { dataOnly: authResult.dataOnly }),
        },
        antifraud_profiling_attempt_reference: antifraudReference,
        turnstileToken,
        customer: {
          name: document.querySelector("#customer-name").value.trim(),
          phone: document.querySelector("#customer-phone").value.trim(),
          email: document.querySelector("#customer-email").value.trim(),
          document: pixCpfInput.value.replace(/\D/g, ""),
          fingerprint: getCustomerFingerprint(),
        },
        address: {
          street: document.querySelector("#delivery-street").value.trim(),
          neighborhood: document.querySelector("#delivery-neighborhood").value.trim(),
          complement: document.querySelector("#delivery-complement").value.trim(),
          postalCode: document.querySelector("#delivery-postal-code").value.trim(),
          city: document.querySelector("#delivery-city").value.trim(),
          state: document.querySelector("#delivery-state").value.trim(),
        },
      }),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      if (data?.paymentCreated === true) cardChargeNeedsSupport = true;
      throw new Error(data?.error || "Não foi possível solicitar o pagamento.");
    }
    if (typeof data?.orderId !== "string") {
      cardChargeNeedsSupport = true;
      throw new Error("O pagamento pode ter sido solicitado, mas não foi possível acompanhar sua confirmação. Não tente novamente; contate o suporte.");
    }

    activeCardOrderId = data.orderId;
    cardPaymentStatus.textContent = "Transação criada. Aguardando a confirmação da Cakto...";
    void pollCardPaymentStatus(data.orderId);
  } catch (error) {
    cardPaymentStatus.textContent = error.message || "Não foi possível processar o pagamento.";
    cardPaymentStatus.style.color = "#cc0000";
    if (requestSubmitted && error instanceof TypeError) {
      cardChargeNeedsSupport = true;
      cardPaymentStatus.textContent = "Não foi possível confirmar a resposta do gateway. Não tente novamente; contate o suporte para verificar a transação.";
    }
  } finally {
    clearCardFields();
    cardPaymentButton.disabled = cardChargeNeedsSupport || Boolean(activeCardOrderId) || !isValidCpf(pixCpfInput.value);
  }
});

pixCpfInput.addEventListener("input", () => {
  cardPaymentButton.disabled = cardChargeNeedsSupport || Boolean(activeCardOrderId) || !isValidCpf(pixCpfInput.value);
});

window.addEventListener("pagehide", clearCardFields);
void loadCaktoSdk().catch((error) => {
  console.info("Cakto card SDK is not ready yet.", { message: error.message });
});
