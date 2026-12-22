/**
 * js/checkout.js
 * ---------------------------------------------------------------
 * Finalização do pedido:
 *  - dados do cliente, entrega/retirada e endereço;
 *  - forma de pagamento (com troco para dinheiro);
 *  - número do pedido;
 *  - "lembrar meus dados" (via CustomerStore);
 *  - validação, total, mensagem e abertura do WhatsApp (wa.me).
 * Sem backend: o site apenas abre o WhatsApp com a mensagem pronta;
 * o cliente confirma o envio.
 * ---------------------------------------------------------------
 */
"use strict";

window.Checkout = (() => {
  const U = window.Utils;
  const Catalog = window.Catalog;
  const Cart = window.Cart;
  const CustomerStore = window.CustomerStore;
  const config = window.STORE_CONFIG;

  const $ = (id) => document.getElementById(id);
  let ui = null;
  let lastMessage = "";
  let lastUrl = "";
  let orderCode = "";

  /* ======================== Regras do estabelecimento ======================== */
  const deliveryEnabled = Boolean(config.orderTypes && config.orderTypes.delivery);
  const pickupEnabled = Boolean(config.orderTypes && config.orderTypes.pickup);
  const deliveryConfig = config.delivery || {};
  const feeMode = deliveryConfig.feeMode || "toConfirm";
  const neighborhoods = (deliveryConfig.neighborhoods || []).filter((n) => n && n.name && Number.isFinite(Number(n.fee)));
  const usesNeighborhoodList = feeMode === "neighborhood" && neighborhoods.length > 0;
  const schedulingEnabled = Boolean(config.scheduling && config.scheduling.enabled);
  const minOrderCents = U.toCents(config.minOrderValue);
  const paymentMethods = (config.paymentMethods || []).filter((p) => p && p.id && p.label);

  const isValidWhatsAppNumber = (number) => /^\d{12,13}$/.test(String(number || ""));
  const getPaymentMethod = (id) => paymentMethods.find((p) => p.id === id) || null;

  function getDeliveryFee(orderType, neighborhoodName = "") {
    if (orderType !== "delivery") return { cents: 0, toConfirm: false, label: "" };
    if (feeMode === "fixed") {
      const cents = U.toCents(deliveryConfig.fixedFee);
      return { cents, toConfirm: false, label: cents ? U.formatBRL(cents) : "Grátis" };
    }
    if (usesNeighborhoodList) {
      const match = neighborhoods.find((n) => n.name === neighborhoodName);
      if (!match) return { cents: 0, toConfirm: true, label: "Selecione o bairro" };
      const cents = U.toCents(match.fee);
      return { cents, toConfirm: false, label: cents ? U.formatBRL(cents) : "Grátis" };
    }
    return { cents: 0, toConfirm: true, label: "A combinar" };
  }

  function getFeeNote() {
    const parts = [];
    if (deliveryEnabled) {
      if (feeMode === "fixed") {
        const cents = U.toCents(deliveryConfig.fixedFee);
        parts.push(cents ? `Taxa de entrega: ${U.formatBRL(cents)}.` : "Entrega grátis.");
      } else if (usesNeighborhoodList) parts.push("Taxa de entrega calculada pelo bairro na próxima etapa.");
      else parts.push("Taxa de entrega a combinar pelo WhatsApp.");
    }
    if (minOrderCents > 0) parts.push(`Pedido mínimo: ${U.formatBRL(minOrderCents)}.`);
    return parts.join(" ");
  }

  function canStart() {
    const snapshot = Cart.getSnapshot();
    if (snapshot.count === 0) return { ok: false, message: "Seu carrinho está vazio." };
    if (minOrderCents > 0 && snapshot.subtotalCents < minOrderCents) {
      return { ok: false, message: `O pedido mínimo é de ${U.formatBRL(minOrderCents)}. Faltam ${U.formatBRL(minOrderCents - snapshot.subtotalCents)}.` };
    }
    const status = Catalog.getStoreStatus();
    if (!status.open && !schedulingEnabled) {
      return { ok: false, message: `Estamos fechados no momento (${status.label.replace(/^Fechado · /, "")}). Seu carrinho fica salvo até lá.` };
    }
    if (!deliveryEnabled && !pickupEnabled) return { ok: false, message: "Nenhuma modalidade de pedido está configurada." };
    return { ok: true };
  }

  /* ============================ Número do pedido ============================ */
  /** Ex.: "2212-1932-K7" (dia+mês - hora+minuto - 2 caracteres aleatórios). */
  function generateOrderCode() {
    const now = U.nowInTimeZone(config.timeZone);
    const [, month, day] = now.dateISO.split("-");
    const time = U.formatTime(now.minutes).replace(":", "");
    const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    const random = new Uint8Array(2);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(random);
    else random.forEach((_, i) => (random[i] = Math.floor(Math.random() * 256)));
    const suffix = Array.from(random, (n) => alphabet[n % alphabet.length]).join("");
    return `${day}${month}-${time}-${suffix}`;
  }

  /* ================================ Leitura ================================ */
  function getChecked(name) {
    const checked = document.querySelector(`input[name="${name}"]:checked`);
    return checked ? checked.value : "";
  }

  const getOrderType = () => getChecked("orderType");
  const getWhen = () => (schedulingEnabled ? getChecked("when") || "asap" : "asap");
  const getNeighborhood = () => (usesNeighborhoodList ? $("co-neighborhood-select").value : U.cleanLine($("co-neighborhood").value, 60));

  function readForm() {
    return {
      name: U.cleanLine($("co-name").value, 60),
      phone: U.onlyDigits($("co-phone").value),
      orderType: getOrderType(),
      street: U.cleanLine($("co-street").value, 100),
      number: U.cleanLine($("co-number").value, 10),
      neighborhood: getNeighborhood(),
      complement: U.cleanLine($("co-complement").value, 60),
      reference: U.cleanLine($("co-reference").value, 80),
      when: getWhen(),
      date: $("co-date").value,
      time: $("co-time").value,
      payment: getChecked("payment"),
      noChange: $("co-no-change").checked,
      changeFor: $("co-change").value,
      notes: U.cleanText($("co-notes").value, 200),
      remember: $("co-remember").checked,
    };
  }

  /** Total conhecido (subtotal + taxa) e se a taxa ainda está "a combinar". */
  function getTotals(orderType, neighborhood) {
    const snapshot = Cart.getSnapshot();
    const fee = getDeliveryFee(orderType, neighborhood);
    return { snapshot, fee, totalCents: snapshot.subtotalCents + fee.cents, feePending: orderType === "delivery" && fee.toConfirm };
  }

  /* =============================== Validação =============================== */
  function setFieldError(inputId, errorId, message) {
    const input = $(inputId);
    const error = $(errorId);
    if (error) error.textContent = message || "";
    if (input) {
      if (message) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    }
  }

  function clearErrors() {
    document.querySelectorAll("#checkout-form .field__error").forEach((node) => (node.textContent = ""));
    document.querySelectorAll('#checkout-form [aria-invalid="true"]').forEach((node) => node.removeAttribute("aria-invalid"));
    $("co-error").hidden = true;
  }

  function validate(data) {
    clearErrors();
    const errors = [];
    const fail = (inputId, errorId, message) => {
      setFieldError(inputId, errorId, message);
      errors.push({ inputId, message });
    };

    if (data.name.length < 2) fail("co-name", "co-name-error", "Informe seu nome.");
    if (config.checkout.requirePhone && !data.phone) fail("co-phone", "co-phone-error", "Informe um telefone para contato.");
    else if (data.phone && !U.isValidPhone(data.phone)) fail("co-phone", "co-phone-error", "Telefone inválido. Use DDD + número.");

    const typeAllowed = (data.orderType === "delivery" && deliveryEnabled) || (data.orderType === "pickup" && pickupEnabled);
    if (!typeAllowed) fail("co-type-delivery", "co-type-error", "Escolha entrega ou retirada.");

    if (data.orderType === "delivery") {
      if (data.street.length < 3) fail("co-street", "co-street-error", "Informe a rua.");
      if (!data.number) fail("co-number", "co-number-error", "Informe o número ou S/N.");
      if (usesNeighborhoodList) {
        if (!neighborhoods.some((n) => n.name === data.neighborhood)) fail("co-neighborhood-select", "co-neighborhood-error", "Selecione o bairro.");
      } else if (data.neighborhood.length < 2) fail("co-neighborhood", "co-neighborhood-error", "Informe o bairro.");
    }

    if (schedulingEnabled && data.when === "scheduled") {
      const range = Catalog.getSchedulingDateRange();
      if (!U.isValidISODate(data.date) || data.date < range.min || data.date > range.max) fail("co-date", "co-date-error", "Escolha uma data válida.");
      else if (!Catalog.getTimeSlots(data.date).includes(data.time)) fail("co-time", "co-time-error", "Escolha um horário disponível.");
    } else if (schedulingEnabled && !Catalog.getStoreStatus().open) {
      errors.push({ inputId: "co-when-scheduled", message: "Estamos fechados agora. Escolha data e horário." });
    }

    // Pagamento
    const method = getPaymentMethod(data.payment);
    if (paymentMethods.length && !method) {
      fail(`co-pay-${paymentMethods[0].id}`, "co-payment-error", "Escolha a forma de pagamento.");
    } else if (method && method.cash && !data.noChange) {
      const changeCents = U.parseMoneyToCents(data.changeFor);
      const { totalCents } = getTotals(data.orderType, data.neighborhood);
      if (changeCents === null) fail("co-change", "co-change-error", 'Informe o valor para troco ou marque "Não preciso de troco".');
      else if (changeCents < totalCents) fail("co-change", "co-change-error", `O valor deve ser maior que o total (${U.formatBRL(totalCents)}).`);
    }

    const cartCheck = canStart();
    if (!cartCheck.ok) errors.push({ inputId: null, message: cartCheck.message });
    return errors;
  }

  /* ============================ Mensagem / link ============================ */
  function formatAddress(data) {
    const parts = [`${data.street}, ${data.number}`];
    if (data.complement) parts.push(data.complement);
    parts.push(data.neighborhood);
    let text = parts.join(" - ");
    if (data.reference) text += `\n*Referência:* ${data.reference}`;
    return text;
  }

  function paymentLines(data, totals) {
    const method = getPaymentMethod(data.payment);
    if (!method) return [];
    const lines = [`*Pagamento:* ${method.label}`];
    if (method.cash) {
      if (data.noChange) {
        lines.push("*Troco:* não precisa");
      } else {
        const changeCents = U.parseMoneyToCents(data.changeFor);
        if (totals.feePending) {
          lines.push(`*Troco para:* ${U.formatBRL(changeCents)} (calcular após a taxa de entrega)`);
        } else {
          const back = changeCents - totals.totalCents;
          lines.push(`*Troco para:* ${U.formatBRL(changeCents)}${back > 0 ? ` (levar ${U.formatBRL(back)} de troco)` : " (valor exato)"}`);
        }
      }
    }
    return lines;
  }

  /**
   * Mensagem organizada para a cozinha e o balcão.
   * Formatação do WhatsApp: *negrito*, _itálico_.
   */
  function buildMessage(data, code) {
    const totals = getTotals(data.orderType, data.neighborhood);
    const { snapshot, fee, totalCents, feePending } = totals;
    const isDelivery = data.orderType === "delivery";
    const lines = [];

    lines.push(`*NOVO PEDIDO #${code}*`, `*${config.store.name}*`, "");
    lines.push(`*Cliente:* ${data.name}`);
    if (data.phone) lines.push(`*Telefone:* ${U.formatPhone(data.phone)}`);
    lines.push("", "*ITENS DO PEDIDO*");
    snapshot.items.forEach((item, index) => {
      lines.push(`${index + 1}) ${item.quantity}x ${item.product.name} - ${U.formatBRL(item.totalCents)}`);
      item.addons.forEach((addon) => lines.push(`   + ${addon.name}${addon.priceCents > 0 ? ` (${U.formatBRL(addon.priceCents)})` : ""}`));
      if (item.note) lines.push(`   Obs.: ${item.note}`);
    });

    lines.push("", `*Subtotal:* ${U.formatBRL(snapshot.subtotalCents)}`);
    if (isDelivery) lines.push(`*Taxa de entrega:* ${fee.toConfirm ? "a combinar" : fee.cents ? U.formatBRL(fee.cents) : "grátis"}`);
    lines.push(`*TOTAL:* ${U.formatBRL(totalCents)}${feePending ? " + taxa de entrega" : ""}`);

    const pay = paymentLines(data, totals);
    if (pay.length) lines.push("", ...pay);

    lines.push("", `*Modalidade:* ${isDelivery ? "ENTREGA" : "RETIRADA NO LOCAL"}`);
    if (isDelivery) lines.push(`*Endereço:* ${formatAddress(data)}`);

    if (schedulingEnabled) {
      if (data.when === "scheduled") {
        lines.push(`*Data e horário desejados:* ${U.formatDateBR(data.date)} às ${data.time}`);
        lines.push("_(horário sujeito à confirmação)_");
      } else lines.push("*Quando:* o quanto antes");
    }

    if (data.notes) lines.push("", `*Observações:* ${data.notes}`);
    lines.push("", "Pedido feito pelo cardápio digital. Aguardo a confirmação.");
    return lines.join("\n");
  }

  const buildWhatsAppUrl = (message) => `https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(message)}`;

  function openWhatsApp(url) {
    const win = window.open(url, "_blank");
    if (win) win.opener = null;
    else window.location.href = url; // bloqueador de pop-up: abre na mesma aba
  }

  /* ========================= Lembrar dados do cliente ========================= */
  function prefillFromStore() {
    const saved = CustomerStore.load();
    if (!Object.keys(saved).length) return;
    const fill = (id, value) => {
      if (value && !$(id).value) $(id).value = value;
    };
    fill("co-name", saved.name);
    if (saved.phone && !$("co-phone").value) $("co-phone").value = U.formatPhone(saved.phone);
    fill("co-street", saved.street);
    fill("co-number", saved.number);
    fill("co-complement", saved.complement);
    fill("co-reference", saved.reference);
    if (usesNeighborhoodList) {
      if (saved.neighborhood && neighborhoods.some((n) => n.name === saved.neighborhood) && !$("co-neighborhood-select").value) {
        $("co-neighborhood-select").value = saved.neighborhood;
      }
    } else fill("co-neighborhood", saved.neighborhood);
    if (!getOrderType() && saved.orderType) {
      const radio = $(`co-type-${saved.orderType}`);
      if (radio && !radio.disabled) radio.checked = true;
    }
    if (!getChecked("payment") && saved.payment) {
      const radio = $(`co-pay-${saved.payment}`);
      if (radio) radio.checked = true;
    }
  }

  function persistCustomer(data) {
    if (!data.remember) {
      CustomerStore.clear();
      return;
    }
    CustomerStore.save({
      name: data.name,
      phone: data.phone,
      orderType: data.orderType,
      street: data.street,
      number: data.number,
      neighborhood: data.neighborhood,
      complement: data.complement,
      reference: data.reference,
      payment: data.payment,
    });
  }

  /* ================================= Tela ================================= */
  function updateVisibility() {
    const orderType = getOrderType();
    $("co-address-fieldset").hidden = orderType !== "delivery";
    const pickupInfo = $("co-pickup-info");
    const showPickupInfo = orderType === "pickup" && Boolean(config.store.address);
    pickupInfo.hidden = !showPickupInfo;
    if (showPickupInfo) pickupInfo.textContent = `Retirada em: ${config.store.address}`;

    const scheduled = getWhen() === "scheduled";
    $("co-schedule-fields").hidden = !scheduled;
    $("co-schedule-note").hidden = !scheduled;

    const method = getPaymentMethod(getChecked("payment"));
    const isCash = Boolean(method && method.cash);
    $("co-change-box").hidden = !isCash;
    $("co-change-field").hidden = !isCash || $("co-no-change").checked;
    updateSummary();
  }

  function updateSummary() {
    const orderType = getOrderType();
    const { snapshot, fee, totalCents, feePending } = getTotals(orderType, getNeighborhood());
    $("co-subtotal").textContent = U.formatBRL(snapshot.subtotalCents);
    $("co-fee-row").hidden = orderType !== "delivery";
    $("co-fee").textContent = fee.toConfirm ? fee.label : fee.cents ? U.formatBRL(fee.cents) : "Grátis";
    const total = U.formatBRL(totalCents);
    $("co-total").textContent = feePending ? `${total} + entrega` : total;
  }

  function populateTimeSlots() {
    const select = $("co-time");
    const previous = select.value;
    const date = $("co-date").value;
    const slots = U.isValidISODate(date) ? Catalog.getTimeSlots(date) : [];
    const first = !date ? "Escolha a data" : slots.length ? "Selecione" : "Sem horários nesta data";
    select.replaceChildren(U.el("option", { value: "", text: first }), ...slots.map((slot) => U.el("option", { value: slot, text: slot })));
    select.disabled = slots.length === 0;
    if (slots.includes(previous)) select.value = previous;
  }

  function firstDateWithSlots(range) {
    let date = range.min;
    while (date <= range.max) {
      if (Catalog.getTimeSlots(date).length) return date;
      date = U.addDaysISO(date, 1);
    }
    return "";
  }

  function refreshScheduling() {
    if (!schedulingEnabled) return;
    const range = Catalog.getSchedulingDateRange();
    const dateInput = $("co-date");
    dateInput.min = range.min;
    dateInput.max = range.max;
    if (dateInput.value && (dateInput.value < range.min || dateInput.value > range.max)) dateInput.value = "";
    const isOpen = Catalog.getStoreStatus().open;
    $("co-when-asap").disabled = !isOpen;
    $("co-closed-hint").hidden = isOpen;
    if (!isOpen) {
      $("co-when-scheduled").checked = true;
      if (!dateInput.value) dateInput.value = firstDateWithSlots(range);
    }
    populateTimeSlots();
  }

  function showStep(step) {
    const isResult = step === "result";
    $("checkout-step-form").hidden = isResult;
    $("checkout-actions-form").hidden = isResult;
    $("checkout-step-result").hidden = !isResult;
    $("checkout-actions-result").hidden = !isResult;
    $("checkout-title").textContent = isResult ? "Pedido pronto" : "Finalizar pedido";
    $("checkout-dialog").querySelector(".sheet__body").scrollTop = 0;
  }

  function showResult(message, numberConfigured) {
    $("message-preview").textContent = message;
    $("result-code").textContent = `#${orderCode}`;
    $("result-box").classList.toggle("result--warning", !numberConfigured);
    if (numberConfigured) {
      $("result-title").textContent = "Quase lá! Confirme no WhatsApp";
      $("result-text").textContent = "Abrimos o WhatsApp com seu pedido preenchido. Toque em enviar por lá para concluir. O estabelecimento confirmará o pedido pelo WhatsApp.";
    } else {
      $("result-title").textContent = "WhatsApp ainda não configurado";
      $("result-text").textContent = "O número do estabelecimento não foi definido em js/config.js. Confira abaixo a mensagem que seria enviada.";
    }
    $("result-open").hidden = !numberConfigured;
    showStep("result");
  }

  function onSubmit(event) {
    event.preventDefault();
    const data = readForm();
    const errors = validate(data);
    if (errors.length) {
      $("co-error").textContent = errors.length === 1 ? errors[0].message : "Confira os campos destacados.";
      $("co-error").hidden = false;
      const first = errors.find((e) => e.inputId && $(e.inputId));
      if (first) {
        $(first.inputId).focus({ preventScroll: true });
        $(first.inputId).scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }

    if (!orderCode) orderCode = generateOrderCode();
    persistCustomer(data);
    lastMessage = buildMessage(data, orderCode);
    const configured = isValidWhatsAppNumber(config.whatsappNumber);
    if (configured) {
      lastUrl = buildWhatsAppUrl(lastMessage);
      openWhatsApp(lastUrl);
    } else {
      lastUrl = "";
      console.warn("[Checkout] whatsappNumber não configurado em js/config.js.");
    }
    showResult(lastMessage, configured);
  }

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(lastMessage);
      ui.toast("Mensagem copiada");
    } catch (_) {
      const range = document.createRange();
      range.selectNodeContents($("message-preview"));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      ui.toast("Selecione e copie a mensagem", "error");
    }
  }

  function setupOrderTypes() {
    $("co-type-delivery-label").hidden = !deliveryEnabled;
    $("co-type-pickup-label").hidden = !pickupEnabled;
    $("co-type-delivery").disabled = !deliveryEnabled;
    $("co-type-pickup").disabled = !pickupEnabled;
    if (deliveryEnabled && !pickupEnabled) $("co-type-delivery").checked = true;
    if (pickupEnabled && !deliveryEnabled) $("co-type-pickup").checked = true;
    if (deliveryEnabled !== pickupEnabled) $("co-type-options").classList.add("choice-grid--single");
    const hint = $("co-delivery-fee-hint");
    if (feeMode === "fixed") {
      const cents = U.toCents(deliveryConfig.fixedFee);
      hint.textContent = cents ? `Taxa ${U.formatBRL(cents)}` : "Entrega grátis";
    } else if (usesNeighborhoodList) hint.textContent = "Taxa conforme o bairro";
    else hint.textContent = "Taxa a combinar";
  }

  function setupPayments() {
    const fieldset = $("co-payment-fieldset");
    if (!paymentMethods.length) {
      fieldset.hidden = true;
      return;
    }
    $("co-payment-options").replaceChildren(
      ...paymentMethods.map((method) =>
        U.el("label", { class: "choice" }, [
          U.el("input", { type: "radio", name: "payment", value: method.id, id: `co-pay-${method.id}` }),
          U.el("span", { class: "choice__box" }, [U.el("strong", { text: method.label })]),
        ])
      )
    );
  }

  function setupNeighborhoods() {
    if (!usesNeighborhoodList) return;
    const select = $("co-neighborhood-select");
    $("co-neighborhood").hidden = true;
    select.hidden = false;
    document.querySelector('label[for="co-neighborhood"]').setAttribute("for", "co-neighborhood-select");
    select.replaceChildren(
      U.el("option", { value: "", text: "Selecione o bairro" }),
      ...neighborhoods.map((n) => U.el("option", { value: n.name, text: `${n.name} - ${U.toCents(n.fee) ? U.formatBRL(U.toCents(n.fee)) : "grátis"}` }))
    );
  }

  /* ================================ API ================================ */
  function init(deps) {
    ui = deps;
    setupOrderTypes();
    setupNeighborhoods();
    setupPayments();
    $("co-schedule-fieldset").hidden = !schedulingEnabled;
    $("co-phone-req").hidden = !config.checkout.requirePhone;

    const form = $("checkout-form");
    form.addEventListener("submit", onSubmit);
    form.addEventListener("change", (event) => {
      const { id, name } = event.target;
      if (["orderType", "when", "payment"].includes(name) || id === "co-no-change") updateVisibility();
      if (name === "payment") $("co-payment-error").textContent = "";
      if (id === "co-no-change") setFieldError("co-change", "co-change-error", "");
      if (id === "co-date") populateTimeSlots();
      if (id === "co-neighborhood-select") {
        setFieldError("co-neighborhood-select", "co-neighborhood-error", "");
        updateSummary();
      }
      if (id === "co-time" || id === "co-date") setFieldError("co-time", "co-time-error", "");
    });
    form.addEventListener("input", (event) => {
      const errorNode = $(`${event.target.id}-error`);
      if (errorNode) errorNode.textContent = "";
      event.target.removeAttribute("aria-invalid");
    });
    $("co-phone").addEventListener("input", (event) => {
      event.target.value = U.formatPhone(event.target.value);
    });
    $("co-change").addEventListener("input", (event) => {
      event.target.value = event.target.value.replace(/[^\d,.]/g, "").slice(0, 10);
    });

    $("checkout-back").addEventListener("click", () => {
      ui.Modal.close($("checkout-dialog"));
      ui.openCart();
    });
    $("result-edit").addEventListener("click", () => showStep("form"));
    $("result-copy").addEventListener("click", copyMessage);
    $("result-open").addEventListener("click", () => lastUrl && openWhatsApp(lastUrl));
    $("result-finish").addEventListener("click", () => {
      Cart.clear();
      // Limpa só os campos do pedido atual; os dados salvos voltam na próxima compra.
      $("co-notes").value = "";
      $("co-change").value = "";
      $("co-no-change").checked = false;
      orderCode = "";
      ui.Modal.close($("checkout-dialog"));
      ui.toast("Obrigado! Aguarde a confirmação pelo WhatsApp.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    Cart.subscribe(() => {
      if ($("checkout-dialog").open) updateSummary();
    });
  }

  function open() {
    showStep("form");
    clearErrors();
    $("co-remember").checked = true;
    prefillFromStore();
    refreshScheduling();
    updateVisibility();
    ui.Modal.open($("checkout-dialog"));
  }

  /** Apaga também o que estiver preenchido no formulário (botão "Apagar meus dados"). */
  function resetForm() {
    $("checkout-form").reset();
    setupOrderTypes();
  }

  return { init, open, resetForm, canStart, getFeeNote, getDeliveryFee, buildMessage, buildWhatsAppUrl };
})();
