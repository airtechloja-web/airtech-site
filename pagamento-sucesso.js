const CARD_STATUS_API_URL = "https://airtech-payments-api.airtechloja.workers.dev/api/card/status";
const PIX_STATUS_API_URL = "https://airtech-payments-api.airtechloja.workers.dev/api/pix/status";
const statusTitle = document.querySelector("#status-title");
const statusMessage = document.querySelector("#payment-status-message");
const orderReference = document.querySelector("#payment-order-reference");
const params = new URLSearchParams(window.location.search);
const paymentMethod = params.get("payment_method") || "credit_card";
const paymentId = params.get("payment_id");
const orderId = params.get("order_id");
const ORDER_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PAYMENT_ID_PATTERN = /^[A-Za-z0-9._-]{1,128}$/;

function showStatus(title, message) {
  statusTitle.textContent = title;
  statusMessage.textContent = message;
}

async function checkPaymentStatus() {
  const isPix = paymentMethod === "pix";
  const reference = isPix ? paymentId : orderId;
  const isValidReference = isPix
    ? typeof paymentId === "string" && PAYMENT_ID_PATTERN.test(paymentId)
    : paymentMethod === "credit_card" &&
      typeof orderId === "string" && ORDER_ID_PATTERN.test(orderId);
  if (!isValidReference) {
    showStatus("Não foi possível verificar o pagamento", "Não recebemos uma referência válida de pedido. Consulte o suporte antes de tentar pagar novamente.");
    return;
  }

  orderReference.hidden = false;
  orderReference.textContent = `${isPix ? "Transação Pix" : "Pedido"}: ${reference}`;

  try {
    const response = await fetch(isPix ? PIX_STATUS_API_URL : CARD_STATUS_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(isPix ? { paymentId } : { orderId }),
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || data?.ok !== true) {
      throw new Error(data?.error || "Não foi possível confirmar o pagamento.");
    }

    if (data.status === "paid") {
      const provider = isPix ? "O Pix foi confirmado" : "A Cakto confirmou o pagamento";
      showStatus("Pagamento confirmado", `${provider}. Seu pedido foi registrado; guarde a referência abaixo para atendimento.`);
      return;
    }
    if (data.status === "declined") {
      showStatus("Pagamento não aprovado", "A Cakto não confirmou o pagamento. Não houve confirmação de compra; fale com seu banco ou volte ao checkout.");
      return;
    }
    if (data.status === "refunded") {
      showStatus("Transação estornada", "A Cakto informou que esta transação foi estornada. Entre em contato com o suporte para orientações.");
      return;
    }
    if (data.status !== "pending") {
      throw new Error("Status de pagamento não reconhecido.");
    }

    showStatus("Pagamento em confirmação", `${isPix ? "O Pix" : "A Cakto"} ainda não confirmou o pagamento. Aguarde um pouco e atualize esta página; não tente pagar novamente.`);
  } catch {
    showStatus("Confirmação pendente", `Não foi possível consultar ${isPix ? "o Pix" : "a Cakto"} agora. Seu pagamento não está confirmado nesta página; aguarde e atualize o status antes de tentar novamente.`);
  }
}

void checkPaymentStatus();
