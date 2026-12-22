/**
 * js/main.js
 * ---------------------------------------------------------------
 * Interface do cardápio: cabeçalho, busca, categorias, produtos,
 * modal do produto, carrinho, "Meus dados", toast e modais.
 * ---------------------------------------------------------------
 */
"use strict";

(() => {
  const { el, formatBRL, toCents, initials, cleanText, formatPhone } = window.Utils;
  const Catalog = window.Catalog;
  const Cart = window.Cart;
  const Checkout = window.Checkout;
  const CustomerStore = window.CustomerStore;
  const config = window.STORE_CONFIG;

  const $ = (id) => document.getElementById(id);
  const state = { category: "all", search: "", product: null };

  /* =============================== MODAIS =============================== */
  const Modal = {
    open(dialog) {
      if (!dialog.open) {
        if (typeof dialog.showModal === "function") dialog.showModal();
        else dialog.setAttribute("open", "");
      }
      document.documentElement.classList.add("is-locked");
    },
    close(dialog) {
      if (dialog.open) {
        if (typeof dialog.close === "function") dialog.close();
        else dialog.removeAttribute("open");
      }
      if (!document.querySelector("dialog[open]")) document.documentElement.classList.remove("is-locked");
    },
  };

  function setupDialogs() {
    document.querySelectorAll("dialog").forEach((dialog) => {
      dialog.addEventListener("click", (event) => {
        if (event.target.closest("[data-close]") || event.target === dialog) Modal.close(dialog);
      });
      dialog.addEventListener("close", () => {
        if (!document.querySelector("dialog[open]")) document.documentElement.classList.remove("is-locked");
      });
    });
  }

  /* =============================== TOAST =============================== */
  let toastTimer = null;
  function toast(message, type = "success") {
    const node = $("toast");
    node.textContent = message;
    node.classList.toggle("toast--error", type === "error");
    node.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove("is-visible"), 2400);
  }

  /* ============================== CABEÇALHO ============================== */
  function renderHeader() {
    const { store } = config;
    document.title = `${store.name} · Cardápio`;
    $("store-name").textContent = store.name;
    $("store-tagline").textContent = store.tagline || "";
    $("store-tagline").hidden = !store.tagline;
    $("demo-banner").hidden = !config.demoMode;
    $("footer-text").textContent = `© ${new Date().getFullYear()} ${store.name}`;
    $("footer-address").textContent = store.address ? `📍 ${store.address}` : "";

    const logo = $("brand-logo");
    if (store.logo) {
      const img = el("img", { src: store.logo, alt: "", width: 104, height: 104 });
      img.addEventListener("error", () => logo.replaceChildren(initials(store.name)), { once: true });
      logo.replaceChildren(img);
    } else {
      logo.textContent = initials(store.name);
    }

    if (store.coverImage) {
      const hero = document.querySelector(".hero");
      const cover = $("hero-cover-img");
      cover.addEventListener("error", () => {
        $("hero-cover").hidden = true;
        hero.classList.remove("hero--with-cover");
      });
      cover.src = store.coverImage;
      $("hero-cover").hidden = false;
      hero.classList.add("hero--with-cover");
    }

    if (store.address) {
      $("store-address").textContent = `📍 ${store.address}`;
      $("store-address").hidden = false;
    }
    if (store.instagram) {
      $("store-instagram").textContent = `Instagram: @${store.instagram.replace(/^@/, "")}`;
      $("store-instagram").hidden = false;
    }

    const toggle = $("hours-toggle");
    const panel = $("hours-panel");
    const hasHours = Catalog.hasOpeningHours();
    if (hasHours || store.address || store.instagram) {
      const closedLabel = hasHours ? "Horários e endereço" : "Ver endereço";
      const openLabel = hasHours ? "Ocultar horários" : "Ocultar endereço";
      toggle.textContent = closedLabel;
      toggle.hidden = false;
      toggle.addEventListener("click", () => {
        panel.hidden = !panel.hidden;
        toggle.setAttribute("aria-expanded", String(!panel.hidden));
        toggle.textContent = panel.hidden ? closedLabel : openLabel;
      });
    }
    if (hasHours) {
      const todayIndex = window.Utils.nowInTimeZone(config.timeZone).weekday;
      $("hours-list").replaceChildren(
        ...Catalog.getOpeningHoursSummary().map((row) =>
          el("li", { class: row.weekday === todayIndex ? "is-today" : "" }, [el("span", { text: row.day }), el("span", { text: row.text })])
        )
      );
    } else {
      $("hours-list").hidden = true;
    }

    updateStatus();
    setInterval(updateStatus, 60 * 1000);
  }

  function updateStatus() {
    const status = Catalog.getStoreStatus();
    const badge = $("store-status");
    if (status.unknown) {
      badge.hidden = true;
      return;
    }
    badge.hidden = false;
    badge.textContent = status.label;
    badge.classList.toggle("status-badge--open", status.open);
    badge.classList.toggle("status-badge--closed", !status.open);
  }

  /* ============================== MEUS DADOS ============================== */
  const PROFILE_LABELS = [
    ["name", "Nome"],
    ["phone", "Telefone"],
    ["orderType", "Preferência"],
    ["address", "Endereço"],
    ["payment", "Pagamento"],
  ];

  function describeProfile(saved) {
    const payment = (config.paymentMethods || []).find((p) => p.id === saved.payment);
    const addressParts = [saved.street && `${saved.street}${saved.number ? `, ${saved.number}` : ""}`, saved.complement, saved.neighborhood].filter(Boolean);
    return {
      name: saved.name,
      phone: saved.phone ? formatPhone(saved.phone) : "",
      orderType: saved.orderType === "delivery" ? "Entrega" : saved.orderType === "pickup" ? "Retirada" : "",
      address: addressParts.join(" - ") + (saved.reference ? ` (Ref.: ${saved.reference})` : ""),
      payment: payment ? payment.label : "",
    };
  }

  function renderProfile() {
    const saved = CustomerStore.load();
    const has = Object.keys(saved).length > 0;
    $("profile-empty").hidden = has;
    $("profile-list").hidden = !has;
    $("profile-clear").hidden = !has;
    if (has) {
      const info = describeProfile(saved);
      $("profile-list").replaceChildren(
        ...PROFILE_LABELS.filter(([key]) => info[key]).map(([key, label]) =>
          el("div", { class: "profile__row" }, [el("dt", { text: label }), el("dd", { text: info[key] })])
        )
      );
    }
    $("profile-button-label").textContent = has && saved.name ? `Olá, ${saved.name.split(" ")[0]}` : "Meus dados";
  }

  function setupProfile() {
    $("profile-button").addEventListener("click", () => {
      renderProfile();
      Modal.open($("profile-dialog"));
    });
    $("profile-clear").addEventListener("click", () => {
      if (!window.confirm("Apagar seus dados salvos neste aparelho?")) return;
      CustomerStore.clear();
      Checkout.resetForm();
      renderProfile();
      toast("Seus dados foram apagados deste aparelho");
    });
    $("checkout-dialog").addEventListener("close", renderProfile);
    renderProfile();
  }

  /* ============================ CATEGORIAS ============================ */
  function renderCategories() {
    const categories = [{ id: "all", name: "Todos", icon: "" }, ...Catalog.getCategories()];
    $("category-chips").replaceChildren(
      ...categories.map((category) =>
        el(
          "button",
          {
            type: "button",
            class: "chip",
            "aria-pressed": String(state.category === category.id),
            dataset: { category: category.id },
            onClick: () => selectCategory(category.id),
          },
          [category.icon ? `${category.icon} ${category.name}` : category.name]
        )
      )
    );
  }

  function selectCategory(categoryId) {
    state.category = categoryId;
    document.querySelectorAll(".chip").forEach((chip) => {
      chip.setAttribute("aria-pressed", String(chip.dataset.category === categoryId));
    });
    const active = document.querySelector(`.chip[data-category="${CSS.escape(categoryId)}"]`);
    if (active) active.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    renderProducts();
    const nav = document.querySelector(".category-nav");
    const menuTop = $("menu").getBoundingClientRect().top + window.scrollY - nav.offsetHeight;
    if (window.scrollY > menuTop) window.scrollTo({ top: menuTop, behavior: "smooth" });
  }

  /* ============================= PRODUTOS ============================= */
  const normalize = (text) =>
    String(text || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();

  /** Foto do produto; sem foto, usa o logo da loja; sem logo, um ícone. */
  function createMedia(product) {
    const src = product.image || config.store.logo;
    const fallbackIcon = () => {
      const category = Catalog.getCategories().find((c) => c.id === product.category);
      return (category && category.icon) || "🍽️";
    };
    if (!src) return el("div", { class: "media media--placeholder", "aria-hidden": "true" }, [fallbackIcon()]);
    const wrapper = el("div", { class: `media${product.image ? "" : " media--placeholder"}` });
    const img = el("img", { src, alt: product.image ? product.name : "", loading: "lazy", decoding: "async", width: 640, height: 640 });
    img.addEventListener(
      "error",
      () => {
        wrapper.classList.add("media--placeholder");
        wrapper.replaceChildren(fallbackIcon());
      },
      { once: true }
    );
    wrapper.append(img);
    return wrapper;
  }

  function quantityInCart(productId) {
    return Cart.getDetailedItems()
      .filter((item) => item.productId === productId)
      .reduce((sum, item) => sum + item.quantity, 0);
  }

  function createProductCard(product) {
    const available = Catalog.isProductAvailable(product);
    const inCart = quantityInCart(product.id);
    const price = formatBRL(toCents(product.price));
    return el(
      "button",
      {
        type: "button",
        class: `product-card${available ? "" : " is-unavailable"}`,
        "aria-disabled": available ? null : "true",
        "aria-label": `${product.name}, ${price}${available ? "" : ", esgotado"}`,
        onClick: () => (available ? openProduct(product.id) : toast("Produto esgotado no momento.", "error")),
      },
      [
        el("div", { class: "product-card__info" }, [
          el("h3", { class: "product-card__name", text: product.name }),
          product.description ? el("p", { class: "product-card__description", text: product.description }) : null,
          el("div", { class: "product-card__footer" }, [
            el("span", { class: "price", text: price }),
            !available ? el("span", { class: "tag tag--soldout", text: "Esgotado" }) : null,
            inCart > 0 ? el("span", { class: "tag tag--count", text: `${inCart} no carrinho` }) : null,
          ]),
        ]),
        el("div", { class: "product-card__media" }, [
          createMedia(product),
          available ? el("span", { class: "add-badge", "aria-hidden": "true", text: "+" }) : null,
        ]),
      ]
    );
  }

  function renderFeatured() {
    const featured = Catalog.getFeatured();
    const show = featured.length > 0 && state.category === "all" && !state.search;
    $("featured-section").hidden = !show;
    if (!show) return;
    $("featured-list").replaceChildren(
      ...featured.map((product) =>
        el(
          "button",
          { type: "button", class: "featured-card", "aria-label": `${product.name}, ${formatBRL(toCents(product.price))}`, onClick: () => openProduct(product.id) },
          [
            createMedia(product),
            el("div", { class: "featured-card__body" }, [
              el("span", { class: "featured-card__name", text: product.name }),
              el("span", { class: "featured-card__price", text: formatBRL(toCents(product.price)) }),
            ]),
          ]
        )
      )
    );
  }

  function renderProducts() {
    renderFeatured();
    const query = normalize(state.search.trim());
    const sections = [];
    for (const category of Catalog.getCategories()) {
      if (state.category !== "all" && state.category !== category.id) continue;
      const products = Catalog.getProducts().filter(
        (p) => p.category === category.id && (!query || normalize(`${p.name} ${p.description || ""}`).includes(query))
      );
      if (!products.length) continue;
      const titleId = `cat-${category.id}`;
      sections.push(
        el("section", { class: "category-section", "aria-labelledby": titleId }, [
          el("h2", { class: "section-title", id: titleId, text: category.name }),
          el("div", { class: "product-grid" }, products.map(createProductCard)),
        ])
      );
    }
    $("product-sections").replaceChildren(...sections);
    $("empty-state").hidden = sections.length > 0;
    $("empty-state").textContent = query ? `Nenhum produto encontrado para "${state.search.trim()}".` : "Nenhum produto disponível nesta categoria.";
  }

  function setupSearch() {
    let timer = null;
    $("search-input").addEventListener("input", (event) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        state.search = cleanText(event.target.value, 40);
        renderProducts();
      }, 150);
    });
  }

  /* ========================= MODAL DO PRODUTO ========================= */
  function openProduct(productId, editingKey = null) {
    const product = Catalog.getProduct(productId);
    if (!Catalog.isProductAvailable(product)) {
      toast("Produto indisponível no momento.", "error");
      return;
    }
    const existing = editingKey ? Cart.getItem(editingKey) : null;
    state.product = {
      product,
      editingKey: existing ? editingKey : null,
      quantity: existing ? existing.quantity : 1,
      selections: existing ? existing.selections : {},
      note: existing ? existing.note : "",
    };

    $("pd-media").replaceChildren(createMedia(product));
    $("pd-title").textContent = product.name;
    $("pd-description").textContent = product.description || "";
    $("pd-description").hidden = !product.description;
    $("pd-price").textContent = formatBRL(toCents(product.price));
    renderAddonGroups();

    $("pd-notes-field").hidden = product.allowNotes === false;
    const notes = $("pd-notes");
    notes.maxLength = Cart.MAX_NOTE;
    notes.value = state.product.note;
    updateNotesCounter();

    $("pd-error").hidden = true;
    updateProductFooter();
    Modal.open($("product-dialog"));
    $("product-dialog").querySelector(".sheet__body").scrollTop = 0;
  }

  function groupHint(group) {
    const min = Number(group.min) || 0;
    const max = Number(group.max) || group.items.length;
    if (min > 0 && min === max) return `Obrigatório · escolha ${min}`;
    if (min > 0) return `Obrigatório · escolha de ${min} a ${max}`;
    return max === 1 ? "Opcional · escolha até 1" : `Opcional · escolha até ${max}`;
  }

  function renderAddonGroups() {
    const { product, selections } = state.product;
    $("pd-addons").replaceChildren(
      ...product.addonGroups.map((group) => {
        const min = Number(group.min) || 0;
        const max = Number(group.max) || group.items.length;
        const useRadio = min === 1 && max === 1;
        const titleId = `grp-${product.id}-${group.id}`;
        const chosen = selections[group.id] || [];
        const options = group.items.map((item) => {
          const disabled = item.available === false;
          const input = el("input", { type: useRadio ? "radio" : "checkbox", name: `addon-${group.id}`, value: item.id, checked: chosen.includes(item.id), disabled });
          input.addEventListener("change", () => onAddonChange(group, item.id, input.checked, useRadio));
          const price = Number(item.price) > 0 ? `+ ${formatBRL(toCents(item.price))}` : "";
          return el("label", { class: `addon-option${disabled ? " is-disabled" : ""}` }, [
            input,
            el("span", { class: "addon-option__name", text: item.name }),
            el("span", { class: "addon-option__price", text: disabled ? "Indisponível" : price }),
          ]);
        });
        return el("div", { class: "addon-group", role: "group", "aria-labelledby": titleId, dataset: { group: group.id } }, [
          el("div", { class: "addon-group__header" }, [
            el("span", { class: "addon-group__title", id: titleId, text: group.title }),
            el("span", { class: "addon-group__hint", text: groupHint(group) }),
          ]),
          ...options,
        ]);
      })
    );
    enforceMaxSelections();
  }

  function onAddonChange(group, itemId, checked, isRadio) {
    const current = new Set(state.product.selections[group.id] || []);
    if (isRadio) {
      current.clear();
      current.add(itemId);
    } else if (checked) current.add(itemId);
    else current.delete(itemId);
    state.product.selections = { ...state.product.selections, [group.id]: [...current] };
    const groupNode = document.querySelector(`.addon-group[data-group="${CSS.escape(group.id)}"]`);
    if (groupNode) groupNode.classList.remove("has-error");
    $("pd-error").hidden = true;
    enforceMaxSelections();
    updateProductFooter();
  }

  function enforceMaxSelections() {
    const { product, selections } = state.product;
    for (const group of product.addonGroups) {
      const max = Number(group.max) || group.items.length;
      if (Number(group.min) === 1 && max === 1) continue;
      const count = (selections[group.id] || []).length;
      document.querySelectorAll(`input[name="addon-${CSS.escape(group.id)}"]`).forEach((input) => {
        const item = group.items.find((i) => i.id === input.value);
        input.disabled = (item && item.available === false) || (!input.checked && count >= max);
        input.closest(".addon-option").classList.toggle("is-disabled", input.disabled);
      });
    }
  }

  function updateNotesCounter() {
    $("pd-notes-count").textContent = `${$("pd-notes").value.length}/${Cart.MAX_NOTE}`;
  }

  function updateProductFooter() {
    const { product, selections, quantity, editingKey } = state.product;
    const total = Catalog.getUnitPriceCents(product, selections) * quantity;
    $("pd-qty").textContent = String(quantity);
    $("pd-qty-minus").disabled = quantity <= 1;
    $("pd-qty-plus").disabled = quantity >= Cart.MAX_QTY;
    $("pd-submit").textContent = `${editingKey ? "Salvar" : "Adicionar"} · ${formatBRL(total)}`;
  }

  function setupProductDialog() {
    $("pd-qty-minus").addEventListener("click", () => {
      state.product.quantity = Math.max(1, state.product.quantity - 1);
      updateProductFooter();
    });
    $("pd-qty-plus").addEventListener("click", () => {
      state.product.quantity = Math.min(Cart.MAX_QTY, state.product.quantity + 1);
      updateProductFooter();
    });
    $("pd-notes").addEventListener("input", (event) => {
      state.product.note = event.target.value;
      updateNotesCounter();
    });

    $("product-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const { product, selections, quantity, note, editingKey } = state.product;
      const check = Catalog.normalizeSelections(product, selections);
      if (!check.valid) {
        $("pd-error").textContent = check.errors[0];
        $("pd-error").hidden = false;
        for (const group of product.addonGroups) {
          if ((check.selections[group.id] || []).length < (Number(group.min) || 0)) {
            const node = document.querySelector(`.addon-group[data-group="${CSS.escape(group.id)}"]`);
            if (node) {
              node.classList.add("has-error");
              node.scrollIntoView({ behavior: "smooth", block: "center" });
            }
            break;
          }
        }
        return;
      }
      const payload = { productId: product.id, quantity, selections: check.selections, note };
      const result = editingKey ? Cart.update(editingKey, payload) : Cart.add(payload);
      if (!result.ok) {
        toast(result.error, "error");
        return;
      }
      Modal.close($("product-dialog"));
      if (editingKey) {
        toast("Item atualizado");
        openCart();
      } else {
        toast(`${quantity}× ${product.name} adicionado`);
        bumpCartBar();
      }
    });
  }

  /* ============================== CARRINHO ============================== */
  function bumpCartBar() {
    const bar = $("cart-bar");
    bar.classList.remove("is-bumping");
    void bar.offsetWidth;
    bar.classList.add("is-bumping");
  }

  function renderCartBar(snapshot) {
    $("cart-bar").hidden = snapshot.count === 0;
    $("cart-bar-count").textContent = String(snapshot.count);
    $("cart-bar-total").textContent = formatBRL(snapshot.subtotalCents);
    $("cart-bar-button").setAttribute("aria-label", `Ver carrinho: ${snapshot.count} ${snapshot.count === 1 ? "item" : "itens"}, ${formatBRL(snapshot.subtotalCents)}`);
  }

  function createCartItem(item) {
    const details = item.addons.map((addon) => el("li", { text: `+ ${addon.name}${addon.priceCents > 0 ? ` (${formatBRL(addon.priceCents)})` : ""}` }));
    const editable = item.product.addonGroups.length || item.product.allowNotes !== false;
    return el("li", { class: "cart-item" }, [
      el("div", { class: "cart-item__top" }, [
        el("div", {}, [
          el("span", { class: "cart-item__name", text: item.product.name }),
          details.length ? el("ul", { class: "cart-item__details" }, details) : null,
          item.note ? el("p", { class: "cart-item__note", text: `Obs.: ${item.note}` }) : null,
        ]),
        el("strong", { class: "price", text: formatBRL(item.totalCents) }),
      ]),
      el("div", { class: "cart-item__actions" }, [
        el("div", { class: "stepper stepper--sm", role: "group", "aria-label": `Quantidade de ${item.product.name}` }, [
          el("button", {
            type: "button",
            class: "stepper__btn",
            "aria-label": item.quantity === 1 ? `Remover ${item.product.name}` : "Diminuir quantidade",
            text: "−",
            onClick: () => Cart.setQuantity(item.key, item.quantity - 1),
          }),
          el("output", { class: "stepper__value", text: String(item.quantity) }),
          el("button", {
            type: "button",
            class: "stepper__btn",
            "aria-label": "Aumentar quantidade",
            disabled: item.quantity >= Cart.MAX_QTY,
            text: "+",
            onClick: () => Cart.setQuantity(item.key, item.quantity + 1),
          }),
        ]),
        el("div", { class: "cart-item__links" }, [
          editable
            ? el("button", {
                type: "button",
                class: "link-button",
                text: "Editar",
                onClick: () => {
                  Modal.close($("cart-dialog"));
                  openProduct(item.productId, item.key);
                },
              })
            : null,
          el("button", {
            type: "button",
            class: "link-button link-button--danger",
            text: "Remover",
            onClick: () => {
              Cart.remove(item.key);
              toast("Item removido");
            },
          }),
        ]),
      ]),
    ]);
  }

  function renderCartDialog(snapshot) {
    const empty = snapshot.items.length === 0;
    $("cart-list").replaceChildren(...snapshot.items.map(createCartItem));
    $("cart-empty").hidden = !empty;
    $("cart-footer").hidden = empty;
    $("cart-subtotal").textContent = formatBRL(snapshot.subtotalCents);
    $("cart-fee-note").textContent = Checkout.getFeeNote();
    const check = empty ? { ok: true } : Checkout.canStart();
    $("cart-error").textContent = check.ok ? "" : check.message;
    $("cart-error").hidden = check.ok;
    $("cart-checkout").disabled = !check.ok;
  }

  function openCart() {
    renderCartDialog(Cart.getSnapshot());
    Modal.open($("cart-dialog"));
  }

  function setupCart() {
    $("cart-bar-button").addEventListener("click", openCart);
    $("cart-clear").addEventListener("click", () => {
      if (window.confirm("Deseja remover todos os itens do carrinho?")) {
        Cart.clear();
        toast("Carrinho limpo");
      }
    });
    $("cart-checkout").addEventListener("click", () => {
      const check = Checkout.canStart();
      if (!check.ok) {
        $("cart-error").textContent = check.message;
        $("cart-error").hidden = false;
        return;
      }
      Modal.close($("cart-dialog"));
      Checkout.open();
    });
    Cart.subscribe((snapshot) => {
      renderCartBar(snapshot);
      if ($("cart-dialog").open) renderCartDialog(snapshot);
      renderProducts();
    });
  }

  /* ============================ INICIALIZAÇÃO ============================ */
  function init() {
    try {
      setupDialogs();
      renderHeader();
      renderCategories();
      renderProducts();
      setupSearch();
      setupProductDialog();
      setupCart();
      Checkout.init({ Modal, toast, openCart });
      setupProfile();
      renderCartBar(Cart.getSnapshot());
    } catch (error) {
      console.error("[Cardápio] Falha ao iniciar.", error);
      $("menu").replaceChildren(el("p", { class: "empty-state", text: "Não foi possível carregar o cardápio. Atualize a página." }));
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
