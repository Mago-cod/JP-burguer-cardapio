/**
 * js/config.js
 * ---------------------------------------------------------------
 * CONFIGURAÇÕES DO ESTABELECIMENTO — JP Burguer
 *
 * ⚠️ PENDENTE (confirmar com o cliente):
 *  - delivery (se faz entrega, qual taxa e bairros atendidos)
 *  - scheduling (se o agendamento deve existir no site)
 *  - paymentMethods (formas de pagamento aceitas)
 *  - minOrderValue (se existe pedido mínimo)
 * ---------------------------------------------------------------
 */
"use strict";

window.STORE_CONFIG = {
  demoMode: false,

  store: {
    name: "JP Burguer",
    tagline: "O melhor que tá tendo",
    logo: "assets/images/logo.webp",
    coverImage: "",
    address: "Rua Água Marinha, 35 - Vale das Pedreiras",
    instagram: "",
  },

  /** WhatsApp do estabelecimento (somente dígitos): 55 + DDD + número. */
  whatsappNumber: "558193614736",

  timeZone: "America/Recife",

  /** Horários por dia (0 = domingo ... 6 = sábado). Lista vazia = fechado. */
  openingHours: {
    0: [["18:00", "23:00"]], // domingo
    1: [], // segunda - fechado
    2: [["18:30", "23:00"]], // terça
    3: [["18:30", "23:00"]], // quarta
    4: [["18:30", "23:00"]], // quinta
    5: [["18:00", "23:00"]], // sexta
    6: [["18:00", "23:00"]], // sábado
  },

  orderTypes: {
    delivery: true, // ⚠️ confirmar se o estabelecimento faz entrega
    pickup: true,
  },

  delivery: {
    /** "fixed" | "neighborhood" | "toConfirm" — ⚠️ PENDENTE: taxa a combinar. */
    feeMode: "toConfirm",
    fixedFee: 0,
    neighborhoods: [
      // { name: "Vale das Pedreiras", fee: 0 },
    ],
  },

  /**
   * Formas de pagamento exibidas na finalização (pagamento feito na entrega/retirada).
   * ⚠️ Confirmar com o cliente quais são aceitas. Para remover, apague a linha.
   * "cash: true" mostra o campo de troco.
   */
  paymentMethods: [
    { id: "pix", label: "Pix" },
    { id: "credito", label: "Cartão de crédito" },
    { id: "debito", label: "Cartão de débito" },
    { id: "dinheiro", label: "Dinheiro", cash: true },
  ],

  minOrderValue: 0,

  scheduling: {
    /** ⚠️ PENDENTE: validar com o cliente se o agendamento deve existir. */
    enabled: false,
    maxDaysAhead: 6,
    slotIntervalMinutes: 30,
    minLeadMinutes: 40,
  },

  checkout: { requirePhone: true },

  cart: {
    maxQuantityPerItem: 20,
    maxNoteLength: 140,
    storageKey: "jp-burguer:cart:v1",
  },

  /** Dados do cliente salvos somente no aparelho dele (LocalStorage). */
  customer: {
    storageKey: "jp-burguer:customer:v1",
  },
};
