/**
 * js/catalog.js
 * ---------------------------------------------------------------
 * Acesso aos dados do cardápio e às regras do estabelecimento:
 * produtos/categorias, validação de adicionais, preço unitário,
 * status aberto/fechado e horários para agendamento.
 * ---------------------------------------------------------------
 */
"use strict";

window.Catalog = (() => {
  const { toCents, parseTime, formatTime, nowInTimeZone, addDaysISO, weekdayOfISO, WEEKDAY_NAMES } = window.Utils;
  const config = window.STORE_CONFIG;
  const menu = window.MENU_DATA || { categories: [], products: [] };

  /* Validação inicial dos dados */
  const productMap = new Map();
  for (const product of menu.products) {
    if (!product || !product.id || !product.name) {
      console.error("[Cardápio] Produto ignorado por falta de id ou nome:", product);
      continue;
    }
    if (productMap.has(product.id)) {
      console.error(`[Cardápio] id de produto repetido: "${product.id}".`);
      continue;
    }
    if (!Number.isFinite(Number(product.price)) || Number(product.price) < 0) {
      console.error(`[Cardápio] Preço inválido no produto "${product.id}".`);
      continue;
    }
    productMap.set(product.id, { ...product, addonGroups: Array.isArray(product.addonGroups) ? product.addonGroups : [] });
  }
  const categoryIds = new Set(menu.categories.map((c) => c.id));
  for (const product of productMap.values()) {
    if (!categoryIds.has(product.category)) console.warn(`[Cardápio] Produto "${product.id}" usa categoria inexistente.`);
  }

  /* Consultas */
  const getProduct = (id) => productMap.get(id) || null;
  const getProducts = () => Array.from(productMap.values());
  function getCategories() {
    const used = new Set(getProducts().map((p) => p.category));
    return menu.categories.filter((c) => used.has(c.id));
  }
  const getFeatured = () => getProducts().filter((p) => p.featured && p.available !== false);
  const isProductAvailable = (product) => Boolean(product) && product.available !== false;

  /* Adicionais */
  function normalizeSelections(product, selections = {}) {
    const normalized = {};
    const errors = [];
    for (const group of product.addonGroups) {
      const min = Math.max(0, Number(group.min) || 0);
      const max = Math.max(min, Number(group.max) || group.items.length);
      const validIds = new Set(group.items.filter((i) => i.available !== false).map((i) => i.id));
      const chosen = Array.isArray(selections[group.id]) ? selections[group.id] : [];
      const unique = [...new Set(chosen)].filter((id) => validIds.has(id)).slice(0, max);
      if (unique.length) normalized[group.id] = unique;
      if (unique.length < min) {
        errors.push(min === 1 ? `Escolha uma opção em "${group.title}".` : `Escolha pelo menos ${min} opções em "${group.title}".`);
      }
    }
    return { selections: normalized, errors, valid: errors.length === 0 };
  }

  function describeSelections(product, selections = {}) {
    const result = [];
    for (const group of product.addonGroups) {
      for (const itemId of selections[group.id] || []) {
        const item = group.items.find((i) => i.id === itemId);
        if (item) result.push({ groupId: group.id, groupTitle: group.title, name: item.name, priceCents: toCents(item.price) });
      }
    }
    return result;
  }

  const getUnitPriceCents = (product, selections = {}) =>
    toCents(product.price) + describeSelections(product, selections).reduce((sum, a) => sum + a.priceCents, 0);

  /* Funcionamento */
  function getIntervals(weekday) {
    const raw = (config.openingHours && config.openingHours[weekday]) || [];
    return raw
      .map(([start, end]) => ({ start: parseTime(start), end: parseTime(end) }))
      .filter((i) => i.start !== null && i.end !== null && i.start !== i.end);
  }

  const hasOpeningHours = () => [0, 1, 2, 3, 4, 5, 6].some((d) => getIntervals(d).length > 0);

  function getStoreStatus(date = new Date()) {
    if (!hasOpeningHours()) return { open: true, label: "", unknown: true };
    const now = nowInTimeZone(config.timeZone, date);
    const today = now.weekday;
    const yesterday = (today + 6) % 7;
    for (const i of getIntervals(today)) {
      const overnight = i.end < i.start;
      if ((!overnight && now.minutes >= i.start && now.minutes < i.end) || (overnight && now.minutes >= i.start)) {
        return { open: true, label: `Aberto agora · fecha às ${formatTime(i.end)}` };
      }
    }
    for (const i of getIntervals(yesterday)) {
      if (i.end < i.start && now.minutes < i.end) return { open: true, label: `Aberto agora · fecha às ${formatTime(i.end)}` };
    }
    for (let offset = 0; offset <= 7; offset += 1) {
      const weekday = (today + offset) % 7;
      const starts = getIntervals(weekday)
        .map((i) => i.start)
        .filter((start) => offset > 0 || start > now.minutes)
        .sort((a, b) => a - b);
      if (starts.length) {
        const when = offset === 0 ? "hoje" : offset === 1 ? "amanhã" : WEEKDAY_NAMES[weekday];
        return { open: false, label: `Fechado · abre ${when} às ${formatTime(starts[0])}` };
      }
    }
    return { open: false, label: "Fechado no momento" };
  }

  function getOpeningHoursSummary() {
    // Exibe de segunda a domingo
    return [1, 2, 3, 4, 5, 6, 0].map((d) => {
      const intervals = getIntervals(d);
      return {
        weekday: d,
        day: WEEKDAY_NAMES[d],
        text: intervals.length ? intervals.map((i) => `${formatTime(i.start)} às ${formatTime(i.end)}`).join(", ") : "Fechado",
      };
    });
  }

  /* Agendamento */
  function getSchedulingDateRange(date = new Date()) {
    const now = nowInTimeZone(config.timeZone, date);
    const days = Math.max(0, Number(config.scheduling.maxDaysAhead) || 0);
    return { min: now.dateISO, max: addDaysISO(now.dateISO, days) };
  }

  function getTimeSlots(dateISO, date = new Date()) {
    const { min, max } = getSchedulingDateRange(date);
    if (!dateISO || dateISO < min || dateISO > max) return [];
    const step = Math.max(5, Number(config.scheduling.slotIntervalMinutes) || 30);
    const lead = Math.max(0, Number(config.scheduling.minLeadMinutes) || 0);
    const now = nowInTimeZone(config.timeZone, date);
    const earliest = dateISO === now.dateISO ? now.minutes + lead : -1;
    const slots = new Set();
    for (const i of getIntervals(weekdayOfISO(dateISO))) {
      const end = i.end < i.start ? 24 * 60 : i.end;
      for (let t = i.start; t < end; t += step) if (t >= earliest) slots.add(t);
    }
    return [...slots].sort((a, b) => a - b).map(formatTime);
  }

  return {
    getProduct, getProducts, getCategories, getFeatured, isProductAvailable, normalizeSelections, describeSelections,
    getUnitPriceCents, getStoreStatus, getOpeningHoursSummary, hasOpeningHours, getSchedulingDateRange, getTimeSlots,
  };
})();
