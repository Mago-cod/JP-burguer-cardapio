/**
 * js/config.js
 * ---------------------------------------------------------------
 * CONFIGURAÇÕES DO ESTABELECIMENTO — JP Burguer
 *
 * ⚠️ PENDENTE (confirmar com o cliente):
 *  - delivery (se faz entrega, qual taxa e bairros atendidos)
 *  - scheduling (se o agendamento deve existir no site)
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

  minOrderValue: 0,

  scheduling: {
    /**
     * ⚠️ PENDENTE: validar com o cliente se o agendamento deve existir.
     * Com false, fora do horário o site informa que está fechado e não
     * permite finalizar. Com true, fora do horário o cliente agenda.
     */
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
};
