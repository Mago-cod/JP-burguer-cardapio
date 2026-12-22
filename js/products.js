/**
 * js/products.js
 * ---------------------------------------------------------------
 * DADOS DO CARDÁPIO — JP Burguer
 * Transcritos das artes "Cardápio" e "Cardápio Combo" enviadas pelo cliente.
 * Itens marcados com ⚠️ precisam de confirmação.
 *
 * Produto:
 * { id, name, description, price, category, image, available,
 *   featured, allowNotes, addonGroups: [{ id, title, min, max, items: [{id, name, price}] }] }
 * ---------------------------------------------------------------
 */
"use strict";

(() => {
  // Adicionais (R$ 2,00 cada). ⚠️ Confirmar em quais produtos são permitidos.
  const ADICIONAIS = {
    id: "adicionais",
    title: "Adicionais (R$ 2,00 cada)",
    min: 0,
    max: 4,
    items: [
      { id: "calabresa", name: "Calabresa", price: 2.0, available: true },
      { id: "bacon", name: "Bacon", price: 2.0, available: true },
      { id: "queijo-coalho", name: "Queijo coalho", price: 2.0, available: true },
      { id: "cheddar", name: "Cheddar", price: 2.0, available: true },
    ],
  };

  // Escolha "bacon ou calabresa" (sem custo extra).
  const BACON_OU_CALABRESA = {
    id: "bacon-ou-calabresa",
    title: "Escolha: bacon ou calabresa",
    min: 1,
    max: 1,
    items: [
      { id: "bacon", name: "Bacon", price: 0, available: true },
      { id: "calabresa", name: "Calabresa", price: 0, available: true },
    ],
  };

  const BASE = "cebola no shoyu, cenoura ralada, tomate, alface e molho da casa.";

  const item = (p) => ({ image: "", available: true, featured: false, allowNotes: true, addonGroups: [], ...p });

  window.MENU_DATA = {
    categories: [
      { id: "hamburgueres", name: "Hambúrgueres", icon: "🍔" },
      { id: "combos", name: "Combos", icon: "🍱" },
      { id: "lanches", name: "Lanches", icon: "🌭" },
      { id: "porcoes", name: "Porções", icon: "🍟" },
      { id: "bebidas", name: "Bebidas", icon: "🥤" },
    ],

    products: [
      /* Hambúrgueres */
      item({ id: "duplo-cheddar", name: "Duplo Cheddar", description: `Pão, 2 hambúrgueres, queijo cheddar, presunto, ${BASE}`, price: 14.0, category: "hamburgueres", featured: true, addonGroups: [ADICIONAIS] }),
      item({ id: "coalheeg-bacon-ou-calabresa", name: "Coalheeg Bacon ou Calabresa", description: `Pão, hambúrguer, queijo coalho, bacon ou calabresa, ${BASE}`, price: 15.0, category: "hamburgueres", featured: true, addonGroups: [BACON_OU_CALABRESA, ADICIONAIS] }),
      item({ id: "coalheeg", name: "Coalheeg", description: `Pão, hambúrguer, queijo coalho, ${BASE}`, price: 14.0, category: "hamburgueres", addonGroups: [ADICIONAIS] }),

      /* Combos — arte "Cardápio" (⚠️ não informa se incluem batata/refrigerante) */
      item({ id: "combo-3queijos", name: "Combo 3Queijos", description: `Pão, hambúrguer, queijo cheddar, mussarela e coalho, presunto, ${BASE}`, price: 38.0, category: "combos", featured: true, addonGroups: [ADICIONAIS] }),
      item({ id: "combo-duplo-coalheeg", name: "Combo Duplo Coalheeg Bacon ou Calabresa", description: `Pão, 2 hambúrgueres, queijo coalho, bacon ou calabresa, ${BASE}`, price: 42.0, category: "combos", addonGroups: [BACON_OU_CALABRESA, ADICIONAIS] }),
      item({ id: "combo-duplo-cheddar", name: "Combo Duplo Cheddar", description: `Pão, 2 hambúrgueres, queijo cheddar, presunto, ${BASE}`, price: 40.0, category: "combos", addonGroups: [ADICIONAIS] }),

      /* Combos — arte "Cardápio Combo" */
      item({ id: "combo-simples", name: "Combo Simples", description: "5 Hambúrguer + Batata + Refrigerante", price: 44.0, category: "combos" }), // ⚠️ confirmar composição
      item({ id: "combo-duplo", name: "Combo Duplo", description: "2 X-Burguer + Batata + Refrigerante", price: 28.0, category: "combos" }),
      item({ id: "combo-familia", name: "Combo Família", description: "5 X-Burger + Batata + Refrigerante", price: 49.0, category: "combos", featured: true }),
      item({ id: "combo-duplo-egg", name: "Combo Duplo Egg", description: "2 X-Egg Bacon ou Calabresa + Batata + Refrigerante", price: 32.0, category: "combos", addonGroups: [BACON_OU_CALABRESA] }),
      item({ id: "combo-triplo-egg", name: "Combo Triplo Egg", description: "3 X-Egg Bacon ou Calabresa + Batata + Refrigerante", price: 42.0, category: "combos", addonGroups: [BACON_OU_CALABRESA] }),
      item({ id: "combo-quategg", name: "Combo Quategg", description: "4 X-Egg Bacon ou Calabresa + Batata + Refrigerante", price: 50.0, category: "combos", addonGroups: [BACON_OU_CALABRESA] }),
      item({ id: "combo-quintegg", name: "Combo Quíntegg", description: "5 X-Egg Bacon ou Calabresa + Batata + Refrigerante", price: 60.0, category: "combos", addonGroups: [BACON_OU_CALABRESA] }),
      item({ id: "combo-x-tudo", name: "Combo X-Tudo", description: "X-Tudo + Batata + Refrigerante", price: 42.0, category: "combos" }),

      /* Lanches */
      item({ id: "cachorro-quente", name: "Cachorro Quente", description: "", price: 6.0, category: "lanches" }),
      item({ id: "coxinha", name: "Coxinha", description: "", price: 4.0, category: "lanches" }),

      /* Porções */
      item({ id: "batata-frita", name: "Batata Frita", description: "Porção", price: 8.0, category: "porcoes" }),

      /* Bebidas */
      item({ id: "guarana-do-amazonas", name: "Guaraná do Amazonas", description: "", price: 8.0, category: "bebidas", allowNotes: false }),
      item({ id: "refrigerante-250ml", name: "Refrigerante 250ml", description: "", price: 2.5, category: "bebidas" }),
      item({ id: "refrigerante-1l", name: "Refrigerante 1L", description: "", price: 7.0, category: "bebidas" }),
      item({ id: "refrigerante-lata", name: "Refrigerante Lata", description: "", price: 5.0, category: "bebidas" }),
      item({ id: "agua-mineral", name: "Água Mineral", description: "", price: 3.0, category: "bebidas", allowNotes: false }),
    ],
  };
})();
