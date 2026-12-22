/**
 * js/utils.js
 * ---------------------------------------------------------------
 * Funções utilitárias reutilizáveis (sem dependência de tela):
 * dinheiro, criação segura de elementos, texto, telefone e datas.
 * ---------------------------------------------------------------
 */
"use strict";

window.Utils = (() => {
  const currencyFormatter = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

  /* Dinheiro: cálculos em CENTAVOS (inteiros) para evitar erros de arredondamento. */
  function toCents(value) {
    const number = Number(value);
    if (!Number.isFinite(number) || number < 0) return 0;
    return Math.round(number * 100);
  }

  function formatBRL(cents) {
    const safe = Number.isFinite(cents) ? cents : 0;
    return currencyFormatter.format(safe / 100).replace(/\u00a0/g, " ");
  }

  /**
   * Converte o que o cliente digitou ("50", "50,00", "R$ 1.250,50") em centavos.
   * Retorna null se o valor for inválido.
   */
  function parseMoneyToCents(text) {
    let value = String(text ?? "").replace(/[^\d,.]/g, "");
    if (!value) return null;
    if (value.includes(",")) value = value.replace(/\./g, "").replace(",", ".");
    else if (/\.\d{3}$/.test(value)) value = value.replace(/\./g, "");
    const number = Number(value);
    if (!Number.isFinite(number) || number <= 0 || number > 100000) return null;
    return Math.round(number * 100);
  }

  /** Cria elementos com segurança (textContent, nunca innerHTML). */
  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (value === null || value === undefined || value === false) continue;
      if (key === "class") node.className = value;
      else if (key === "text") node.textContent = value;
      else if (key === "dataset") Object.assign(node.dataset, value);
      else if (key.startsWith("on") && typeof value === "function") node.addEventListener(key.slice(2).toLowerCase(), value);
      else if (value === true) node.setAttribute(key, "");
      else node.setAttribute(key, String(value));
    }
    const list = Array.isArray(children) ? children : [children];
    for (const child of list) {
      if (child === null || child === undefined || child === false) continue;
      node.append(child instanceof Node ? child : document.createTextNode(String(child)));
    }
    return node;
  }

  /* Texto */
  function cleanText(value, maxLength = 200) {
    return String(value ?? "")
      .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "")
      .replace(/[ \t]+/g, " ")
      .trim()
      .slice(0, maxLength);
  }

  const cleanLine = (value, maxLength = 120) => cleanText(String(value ?? "").replace(/[\r\n]+/g, " "), maxLength);
  const onlyDigits = (value) => String(value ?? "").replace(/\D/g, "");

  function initials(name) {
    return String(name || "?")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("");
  }

  function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
    return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }

  /* Telefone: (81) 99999-9999 */
  function formatPhone(value) {
    const digits = onlyDigits(value).slice(0, 11);
    if (digits.length <= 2) return digits.length ? `(${digits}` : "";
    if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }

  function isValidPhone(value) {
    const digits = onlyDigits(value);
    return digits.length === 10 || digits.length === 11;
  }

  /* Datas */
  const WEEKDAY_INDEX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const WEEKDAY_NAMES = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

  function parseTime(text) {
    const match = /^(\d{1,2}):(\d{2})$/.exec(String(text || ""));
    if (!match) return null;
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (hours > 23 || minutes > 59) return null;
    return hours * 60 + minutes;
  }

  function formatTime(totalMinutes) {
    const h = Math.floor(totalMinutes / 60) % 24;
    const m = totalMinutes % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }

  /** Data/hora atuais no fuso do estabelecimento (não no do aparelho). */
  function nowInTimeZone(timeZone, date = new Date()) {
    let parts = null;
    try {
      parts = new Intl.DateTimeFormat("en-US", {
        timeZone, year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23",
      }).formatToParts(date);
    } catch (error) {
      console.warn("Fuso horário inválido, usando o do aparelho.", error);
    }
    if (!parts) {
      const y = date.getFullYear();
      const mo = String(date.getMonth() + 1).padStart(2, "0");
      const d = String(date.getDate()).padStart(2, "0");
      return { dateISO: `${y}-${mo}-${d}`, weekday: date.getDay(), minutes: date.getHours() * 60 + date.getMinutes() };
    }
    const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    return {
      dateISO: `${map.year}-${map.month}-${map.day}`,
      weekday: WEEKDAY_INDEX[map.weekday],
      minutes: (Number(map.hour) % 24) * 60 + Number(map.minute),
    };
  }

  function addDaysISO(dateISO, days) {
    const [y, m, d] = dateISO.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
  }

  function weekdayOfISO(dateISO) {
    const [y, m, d] = dateISO.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  }

  function isValidISODate(dateISO) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateISO))) return false;
    const [y, m, d] = dateISO.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
  }

  function formatDateBR(dateISO) {
    const [y, m, d] = dateISO.split("-");
    return `${WEEKDAY_NAMES[weekdayOfISO(dateISO)]}, ${d}/${m}/${y}`;
  }

  return {
    toCents, formatBRL, parseMoneyToCents, el, cleanText, cleanLine, onlyDigits, initials, createId, formatPhone,
    isValidPhone, parseTime, formatTime, nowInTimeZone, addDaysISO, weekdayOfISO, isValidISODate, formatDateBR,
    WEEKDAY_NAMES,
  };
})();
