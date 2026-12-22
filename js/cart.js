/**
 * js/cart.js
 * ---------------------------------------------------------------
 * Estado do carrinho + persistência no LocalStorage.
 * Salva apenas ids, quantidades, escolhas e observações; os PREÇOS
 * são sempre recalculados a partir do cardápio.
 * ---------------------------------------------------------------
 */
"use strict";

window.Cart = (() => {
  const { cleanText, createId } = window.Utils;
  const Catalog = window.Catalog;
  const settings = window.STORE_CONFIG.cart;
  const MAX_QTY = Math.max(1, Number(settings.maxQuantityPerItem) || 20);
  const MAX_NOTE = Math.max(0, Number(settings.maxNoteLength) || 140);

  let items = [];
  const listeners = new Set();
  const clone = (value) => JSON.parse(JSON.stringify(value));

  function clampQuantity(value) {
    const qty = Math.floor(Number(value));
    if (!Number.isFinite(qty)) return 1;
    return Math.min(MAX_QTY, Math.max(1, qty));
  }

  function sanitizeItem(raw) {
    if (!raw || typeof raw !== "object") return null;
    const product = Catalog.getProduct(raw.productId);
    if (!Catalog.isProductAvailable(product)) return null;
    const { selections, valid } = Catalog.normalizeSelections(product, raw.selections);
    if (!valid) return null;
    return {
      key: typeof raw.key === "string" && raw.key ? raw.key : createId(),
      productId: product.id,
      quantity: clampQuantity(raw.quantity),
      selections,
      note: product.allowNotes === false ? "" : cleanText(raw.note, MAX_NOTE),
    };
  }

  function signature(item) {
    const sel = Object.keys(item.selections)
      .sort()
      .map((g) => `${g}:${[...item.selections[g]].sort().join(",")}`)
      .join("|");
    return `${item.productId}#${sel}#${item.note.toLowerCase()}`;
  }

  function save() {
    try {
      localStorage.setItem(settings.storageKey, JSON.stringify({ version: 1, savedAt: Date.now(), items }));
    } catch (error) {
      console.warn("[Carrinho] Não foi possível salvar no LocalStorage.", error);
    }
  }

  function load() {
    try {
      const raw = localStorage.getItem(settings.storageKey);
      if (!raw) return;
      const data = JSON.parse(raw);
      const list = Array.isArray(data && data.items) ? data.items : [];
      items = list.map(sanitizeItem).filter(Boolean);
      if (items.length !== list.length) save();
    } catch (error) {
      console.warn("[Carrinho] Dados salvos inválidos. O carrinho foi reiniciado.", error);
      items = [];
      try {
        localStorage.removeItem(settings.storageKey);
      } catch (_) {
        /* ignora */
      }
    }
  }

  function notify() {
    listeners.forEach((fn) => {
      try {
        fn(getSnapshot());
      } catch (error) {
        console.error("[Carrinho] Erro ao atualizar a interface.", error);
      }
    });
  }

  function commit() {
    save();
    notify();
  }

  function add(rawItem) {
    const item = sanitizeItem({ ...rawItem, key: null });
    if (!item) return { ok: false, error: "Não foi possível adicionar este produto." };
    const existing = items.find((i) => signature(i) === signature(item));
    if (existing) existing.quantity = clampQuantity(existing.quantity + item.quantity);
    else items.push(item);
    commit();
    return { ok: true };
  }

  function update(key, rawItem) {
    const index = items.findIndex((i) => i.key === key);
    if (index === -1) return { ok: false, error: "Item não encontrado no carrinho." };
    const item = sanitizeItem({ ...rawItem, key });
    if (!item) return { ok: false, error: "Não foi possível atualizar este item." };
    items[index] = item;
    commit();
    return { ok: true };
  }

  function setQuantity(key, quantity) {
    const item = items.find((i) => i.key === key);
    if (!item) return;
    if (Number(quantity) < 1) return remove(key);
    item.quantity = clampQuantity(quantity);
    commit();
  }

  function remove(key) {
    items = items.filter((i) => i.key !== key);
    commit();
  }

  function clear() {
    items = [];
    commit();
  }

  function getItem(key) {
    const item = items.find((i) => i.key === key);
    return item ? clone(item) : null;
  }

  function getDetailedItems() {
    return items.map((item) => {
      const product = Catalog.getProduct(item.productId);
      const unitCents = Catalog.getUnitPriceCents(product, item.selections);
      return { ...clone(item), product, addons: Catalog.describeSelections(product, item.selections), unitCents, totalCents: unitCents * item.quantity };
    });
  }

  const getSubtotalCents = () => getDetailedItems().reduce((sum, i) => sum + i.totalCents, 0);
  const getCount = () => items.reduce((sum, i) => sum + i.quantity, 0);
  const getSnapshot = () => ({ items: getDetailedItems(), count: getCount(), subtotalCents: getSubtotalCents() });

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  // Sincroniza entre abas abertas.
  window.addEventListener("storage", (event) => {
    if (event.key !== settings.storageKey) return;
    load();
    notify();
  });

  load();

  return { MAX_QTY, MAX_NOTE, add, update, setQuantity, remove, clear, getItem, getDetailedItems, getSubtotalCents, getCount, getSnapshot, subscribe };
})();
