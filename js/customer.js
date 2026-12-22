/**
 * js/customer.js
 * ---------------------------------------------------------------
 * "Lembrar meus dados": guarda nome, telefone, modalidade, endereço
 * e forma de pagamento SOMENTE no aparelho do cliente (LocalStorage).
 * Nada é enviado a servidor. O cliente pode apagar a qualquer momento
 * pelo botão "Meus dados".
 * ---------------------------------------------------------------
 */
"use strict";

window.CustomerStore = (() => {
  const U = window.Utils;
  const STORAGE_KEY = (window.STORE_CONFIG.customer && window.STORE_CONFIG.customer.storageKey) || "cardapio:customer:v1";
  const FIELDS = {
    name: 60,
    phone: 11,
    orderType: 10,
    street: 100,
    number: 10,
    neighborhood: 60,
    complement: 60,
    reference: 80,
    payment: 20,
  };

  function sanitize(raw) {
    const data = {};
    if (!raw || typeof raw !== "object") return data;
    for (const [field, max] of Object.entries(FIELDS)) {
      const value = field === "phone" ? U.onlyDigits(raw[field]).slice(0, max) : U.cleanLine(raw[field], max);
      if (value) data[field] = value;
    }
    if (data.orderType && !["delivery", "pickup"].includes(data.orderType)) delete data.orderType;
    return data;
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return sanitize(parsed && parsed.data);
    } catch (error) {
      console.warn("[Cliente] Dados salvos inválidos. Foram descartados.", error);
      clear();
      return {};
    }
  }

  function save(raw) {
    const data = sanitize(raw);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, savedAt: Date.now(), data }));
      return true;
    } catch (error) {
      console.warn("[Cliente] Não foi possível salvar os dados.", error);
      return false;
    }
  }

  function clear() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (_) {
      /* ignora */
    }
  }

  const hasData = () => Object.keys(load()).length > 0;

  return { load, save, clear, hasData };
})();
