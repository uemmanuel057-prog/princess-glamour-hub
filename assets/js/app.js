/* =========================================================
   PRINCESS GLAMOUR HUB — SITE ENGINE
   You normally don't need to edit this file.
   Business details  -> assets/js/config.js
   Products & prices -> assets/js/products.js
   ========================================================= */
(function () {
  "use strict";
  var C = window.PGH_CONFIG, P = window.PGH_PRODUCTS || [], CATS = window.PGH_CATEGORIES || [];

  /* ---------- helpers ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function naira(n) { return "₦" + Number(n).toLocaleString("en-NG"); }
  function param(k) { return new URLSearchParams(location.search).get(k); }
  function catName(id) { var c = CATS.filter(function (x) { return x.id === id; })[0]; return c ? c.name : id; }
  function byId(id) { return P.filter(function (p) { return p.id === id; })[0]; }
  function newest(a, b) { return (b.added || "").localeCompare(a.added || ""); }
  function productUrl(p) { return "product.html?id=" + encodeURIComponent(p.id); }
  function absUrl(rel) { return C.siteUrl.replace(/\/$/, "") + "/" + rel; }
  function waLink(text) { return "https://wa.me/" + C.whatsappNumber + (text ? "?text=" + encodeURIComponent(text) : ""); }
  function discount(p) { return p.oldPrice && p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0; }

  var ICON = {
    wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>',
    ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" d="M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4z"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor"/></svg>',
    tt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.6 2h-3.3v13.2a2.9 2.9 0 1 1-2-2.8V9a6.3 6.3 0 1 0 5.3 6.2V8.6a7.9 7.9 0 0 0 4.4 1.4V6.7a4.6 4.6 0 0 1-4.4-4.7z"/></svg>',
    fb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14 8V6.2c0-.8.2-1.2 1.4-1.2H17V2h-2.6C11.3 2 10.5 3.6 10.5 6v2H8v3h2.5v11H14V11h2.6l.4-3z"/></svg>',
    bag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" d="M5 8h14l-1 13H6L5 8zm3 0V6a4 4 0 0 1 8 0v2"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path stroke="currentColor" stroke-width="1.6" d="M16 16l4.5 4.5"/></svg>',
    menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path stroke="currentColor" stroke-width="1.6" d="M3 7h18M3 12h18M3 17h18"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path stroke="currentColor" stroke-width="1.6" d="M5 5l14 14M19 5L5 19"/></svg>',
    truck: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.5" d="M2 6h12v10H2zM14 9h4l3 3v4h-7M6 19a2 2 0 1 0 0-.1M17 19a2 2 0 1 0 0-.1"/></svg>',
    shield: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.5" d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3zm-3.5 9l2.5 2.5 4.5-5"/></svg>',
    chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.5" d="M4 5h16v11H9l-5 4V5z"/></svg>',
    tag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.5" d="M3 12V4h8l10 10-8 8L3 12z"/><circle cx="7.5" cy="8.5" r="1.4" fill="currentColor"/></svg>',
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.5" d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
    phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.5" d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.5" d="M3 5h18v14H3zM3 6l9 7 9-7"/></svg>'
  };

  /* ---------- order bag (WhatsApp now; ready for a real cart & payments later) ---------- */
  var Bag = {
    key: "pgh_bag_v1",
    items: function () { try { return JSON.parse(localStorage.getItem(this.key)) || []; } catch (e) { return []; } },
    save: function (items) { localStorage.setItem(this.key, JSON.stringify(items)); renderBag(); },
    add: function (id, size, color, qty) {
      var items = this.items(), found = items.filter(function (i) { return i.id === id && i.size === size && i.color === color; })[0];
      if (found) found.qty += qty; else items.push({ id: id, size: size || "", color: color || "", qty: qty || 1 });
      this.save(items);
    },
    setQty: function (idx, qty) { var items = this.items(); if (qty < 1) items.splice(idx, 1); else items[idx].qty = qty; this.save(items); },
    clear: function () { this.save([]); },
    lines: function () { return this.items().map(function (i) { var p = byId(i.id); return p ? { item: i, p: p, total: p.price * i.qty } : null; }).filter(Boolean); },
    count: function () { return this.items().reduce(function (s, i) { return s + i.qty; }, 0); },
    total: function () { return this.lines().reduce(function (s, l) { return s + l.total; }, 0); }
  };

  function itemMessage(p, size, color, qty) {
    var t = "Hello " + C.brandName + "! 👑\nI'd like to order:\n\n• " + p.name + " — " + naira(p.price);
    if (size) t += "\n  Size: " + size;
    if (color) t += "\n  Colour: " + color;
    if (qty && qty > 1) t += "\n  Quantity: " + qty;
    t += "\n\nProduct link: " + absUrl(productUrl(p)) + "\n\nIs it available?";
    return t;
  }

  function bagMessage(details) {
    var lines = Bag.lines(), t = "Hello " + C.brandName + "! 👑\nI'd like to place this order:\n";
    lines.forEach(function (l, n) {
      var opts = [l.item.size && "Size " + l.item.size, l.item.color].filter(Boolean).join(", ");
      t += "\n" + (n + 1) + ". " + l.p.name + (opts ? " (" + opts + ")" : "") + " × " + l.item.qty + " — " + naira(l.total);
    });
    t += "\n\nItems total: " + naira(Bag.total()) + " (delivery fee to be confirmed)";
    if (details.name) t += "\n\nName: " + details.name;
    if (details.phone) t += "\nPhone: " + details.phone;
    if (details.address) t += "\nDelivery address: " + details.address;
    return t;
  }

  /* ---------- layout: header, footer, bag drawer ---------- */
  function socialLinks(cls) {
    var s = C.socials, out = "";
    [["instagram", "ig", "Instagram"], ["tiktok", "tt", "TikTok"], ["facebook", "fb", "Facebook"]].forEach(function (x) {
      if (s[x[0]]) out += '<a class="' + cls + '" href="' + esc(s[x[0]]) + '" target="_blank" rel="noopener" aria-label="' + x[2] + '">' + ICON[x[1]] + "</a>";
    });
    return out + '<a class="' + cls + '" href="' + waLink("") + '" target="_blank" rel="noopener" aria-label="WhatsApp">' + ICON.wa + "</a>";
  }

  function renderLayout() {
    var page = document.body.getAttribute("data-page") || "";
    var nav = [["index.html", "Home", "home"], ["shop.html", "Shop", "shop"], ["shop.html?filter=new", "New Arrivals", "new"], ["sales.html", "Sales", "sales"], ["about.html", "About", "about"], ["delivery.html", "Delivery & Policies", "delivery"], ["contact.html", "Contact", "contact"]];
    var navHtml = nav.map(function (n) {
      var active = n[2] === page || (n[2] === "new" && page === "shop" && param("filter") === "new");
      if (n[2] === "shop" && page === "shop" && param("filter") === "new") active = false;
      return '<a href="' + n[0] + '"' + (active ? ' class="active" aria-current="page"' : "") + ">" + n[1] + "</a>";
    }).join("");

    var header = $("#site-header");
    if (header) header.innerHTML =
      '<div class="announce">' + esc(C.announcement) + "</div>" +
      '<div class="nav-wrap container">' +
      '<button class="icon-btn menu-btn" aria-label="Open menu" aria-expanded="false">' + ICON.menu + "</button>" +
      '<a class="brand" href="index.html" aria-label="' + esc(C.brandName) + ' home"><img src="assets/img/logo-horizontal.png" alt="' + esc(C.brandName) + '" width="168" height="40"></a>' +
      '<nav class="main-nav" aria-label="Main">' + navHtml + "</nav>" +
      '<div class="nav-actions">' +
      '<a class="icon-btn" href="shop.html#search" aria-label="Search products">' + ICON.search + "</a>" +
      '<button class="icon-btn bag-btn" aria-label="Open order bag">' + ICON.bag + '<span class="bag-count" hidden>0</span></button>' +
      "</div></div>" +
      '<div class="mobile-nav" hidden><div class="mobile-nav-inner">' + navHtml +
      '<a class="btn btn-wa" href="' + waLink("Hello " + C.brandName + "! I'd like to make an enquiry.") + '" target="_blank" rel="noopener">' + ICON.wa + " Chat on WhatsApp</a></div></div>";

    var footer = $("#site-footer");
    if (footer) footer.innerHTML =
      '<div class="container footer-grid">' +
      '<div class="footer-brand"><img src="assets/img/logo-vertical.png" alt="' + esc(C.brandName) + '" width="160" height="90" loading="lazy">' +
      '<p class="muted">Accessible luxury fashion for women and men — clothing, footwear, bags and accessories, delivered nationwide.</p>' +
      '<div class="socials">' + socialLinks("social") + "</div></div>" +
      '<div><h4>Shop</h4>' + CATS.map(function (c) { return '<a href="shop.html?cat=' + c.id + '">' + esc(c.name) + "</a>"; }).join("") + '<a href="shop.html?filter=new">New Arrivals</a><a href="sales.html">Sales & Offers</a></div>' +
      '<div><h4>Help</h4><a href="delivery.html">Delivery</a><a href="delivery.html#payment">Payment</a><a href="delivery.html#returns">Returns & Exchanges</a><a href="about.html">About Us</a><a href="contact.html">Contact Us</a></div>' +
      '<div><h4>Visit & Contact</h4><p class="muted">' + C.locations.map(esc).join("<br>") + "<br>" + esc(C.deliveryNote) + "</p>" +
      C.phones.map(function (p) { return '<a href="tel:' + p.replace(/\s/g, "") + '">' + esc(p) + "</a>"; }).join("") +
      (C.email ? '<a href="mailto:' + esc(C.email) + '">' + esc(C.email) + "</a>" : "") + "</div>" +
      "</div>" +
      '<div class="container footer-bottom"><span>© ' + new Date().getFullYear() + " " + esc(C.brandName) + '. All rights reserved.</span><span class="gold">' + esc(C.tagline) + "</span></div>";

    // floating WhatsApp button
    var fab = document.createElement("a");
    fab.className = "wa-fab"; fab.href = waLink("Hello " + C.brandName + "! I'd like to make an enquiry."); fab.target = "_blank"; fab.rel = "noopener";
    fab.setAttribute("aria-label", "Chat with us on WhatsApp"); fab.innerHTML = ICON.wa;
    document.body.appendChild(fab);

    // bag drawer
    var drawer = document.createElement("div");
    drawer.className = "drawer"; drawer.hidden = true;
    drawer.innerHTML = '<div class="drawer-backdrop" data-close></div><aside class="drawer-panel" role="dialog" aria-modal="true" aria-label="Your order bag">' +
      '<div class="drawer-head"><h3>Your Order Bag</h3><button class="icon-btn" data-close aria-label="Close">' + ICON.close + "</button></div>" +
      '<div class="drawer-body"></div></aside>';
    document.body.appendChild(drawer);

    // events
    var menuBtn = $(".menu-btn"), mnav = $(".mobile-nav");
    if (menuBtn) menuBtn.addEventListener("click", function () {
      var open = mnav.hidden; mnav.hidden = !open; menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.innerHTML = open ? ICON.close : ICON.menu; document.body.classList.toggle("no-scroll", open);
    });
    $$(".bag-btn").forEach(function (b) { b.addEventListener("click", openBag); });
    drawer.addEventListener("click", function (e) { if (e.target.closest("[data-close]")) closeBag(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeBag(); });
    renderBag();
  }

  function openBag() { var d = $(".drawer"); d.hidden = false; requestAnimationFrame(function () { d.classList.add("open"); }); document.body.classList.add("no-scroll"); }
  function closeBag() { var d = $(".drawer"); if (!d || d.hidden) return; d.classList.remove("open"); document.body.classList.remove("no-scroll"); setTimeout(function () { d.hidden = true; }, 250); }

  function renderBag() {
    var n = Bag.count();
    $$(".bag-count").forEach(function (b) { b.textContent = n; b.hidden = n === 0; });
    var body = $(".drawer-body"); if (!body) return;
    var lines = Bag.lines();
    if (!lines.length) {
      body.innerHTML = '<div class="empty"><p>Your bag is empty.</p><p class="muted small">Add items you like, then send the whole order to us on WhatsApp in one message.</p><a class="btn btn-gold" href="shop.html">Start shopping</a></div>';
      return;
    }
    body.innerHTML = '<ul class="bag-list">' + lines.map(function (l, i) {
      var opts = [l.item.size && "Size " + l.item.size, l.item.color].filter(Boolean).join(" · ");
      return '<li class="bag-item">' + thumb(l.p, "bag-thumb") +
        '<div class="bag-info"><a href="' + productUrl(l.p) + '">' + esc(l.p.name) + "</a>" + (opts ? '<span class="muted small">' + esc(opts) + "</span>" : "") +
        '<div class="qty"><button data-q="' + i + '" data-d="-1" aria-label="Decrease quantity">−</button><span>' + l.item.qty + '</span><button data-q="' + i + '" data-d="1" aria-label="Increase quantity">+</button></div></div>' +
        '<strong class="bag-price">' + naira(l.total) + "</strong></li>";
    }).join("") + "</ul>" +
      '<div class="bag-total"><span>Items total</span><strong>' + naira(Bag.total()) + '</strong></div><p class="muted small">Delivery fee is confirmed on WhatsApp based on your location.</p>' +
      '<form class="bag-form"><label>Your name<input name="name" autocomplete="name"></label><label>Phone number<input name="phone" type="tel" autocomplete="tel"></label><label>Delivery address (city & state)<textarea name="address" rows="2" autocomplete="street-address"></textarea></label>' +
      '<button class="btn btn-wa btn-block" type="submit">' + ICON.wa + ' Send order on WhatsApp</button><button class="link-btn" type="button" data-clear>Clear bag</button></form>';
    $$("[data-q]", body).forEach(function (b) { b.addEventListener("click", function () { var i = +b.dataset.q; Bag.setQty(i, Bag.items()[i].qty + +b.dataset.d); }); });
    $("[data-clear]", body).addEventListener("click", function () { Bag.clear(); });
    $(".bag-form", body).addEventListener("submit", function (e) {
      e.preventDefault(); var f = e.target;
      window.open(waLink(bagMessage({ name: f.name.value.trim(), phone: f.phone.value.trim(), address: f.address.value.trim() })), "_blank", "noopener");
    });
  }

  function toast(msg) {
    var t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status");
    t.innerHTML = msg + ' <button class="link-btn">View bag</button>';
    document.body.appendChild(t); $("button", t).addEventListener("click", function () { t.remove(); openBag(); });
    setTimeout(function () { t.classList.add("show"); }, 10); setTimeout(function () { t.classList.remove("show"); setTimeout(function () { t.remove(); }, 300); }, 3500);
  }

  /* ---------- product rendering ---------- */
  function thumb(p, cls, eager) {
    if (p.images && p.images.length) return '<img class="' + cls + '" src="' + esc(p.images[0]) + '" alt="' + esc(p.name) + '"' + (eager ? "" : ' loading="lazy"') + ' width="600" height="600">';
    return '<div class="' + cls + ' placeholder"><img src="assets/img/logo-icon.png" alt="" width="60" height="56"><span>Photo coming soon</span></div>';
  }

  function card(p) {
    var off = discount(p), badges = "";
    if (!p.inStock) badges += '<span class="badge badge-dark">Sold out</span>';
    else if (off) badges += '<span class="badge badge-gold">−' + off + "%</span>";
    if (p.isNew) badges += '<span class="badge">New</span>';
    return '<article class="card">' +
      '<a class="card-media" href="' + productUrl(p) + '">' + thumb(p, "card-img") + '<div class="badges">' + badges + "</div></a>" +
      '<div class="card-body"><span class="eyebrow">' + esc(catName(p.category)) + '</span>' +
      '<h3 class="card-title"><a href="' + productUrl(p) + '">' + esc(p.name) + "</a></h3>" +
      '<div class="price">' + naira(p.price) + (off ? " <s>" + naira(p.oldPrice) + "</s>" : "") + "</div>" +
      '<a class="btn btn-wa btn-sm" href="' + waLink(itemMessage(p)) + '" target="_blank" rel="noopener">' + ICON.wa + " Order on WhatsApp</a>" +
      "</div></article>";
  }

  function grid(el, list, emptyMsg) {
    if (!el) return;
    el.innerHTML = list.length ? list.map(card).join("") : '<p class="empty muted">' + (emptyMsg || "No products here yet — check back soon or chat with us on WhatsApp.") + "</p>";
  }

  /* ---------- pages ---------- */
  function pageHome() {
    var cats = $("#home-categories");
    if (cats) cats.innerHTML = CATS.map(function (c) {
      return '<a class="cat-tile" href="shop.html?cat=' + c.id + '">' +
        (c.image ? '<img src="' + c.image + '" alt="" loading="lazy" width="400" height="500">' : '<div class="placeholder"><img src="assets/img/logo-icon.png" alt="" width="60" height="56"></div>') +
        "<span>" + esc(c.name) + "</span></a>";
    }).join("");
    grid($("#home-featured"), P.filter(function (p) { return p.featured; }).slice(0, 8));
    grid($("#home-new"), P.filter(function (p) { return p.isNew; }).sort(newest).slice(0, 4));
    var promo = $("#home-promo");
    if (promo && C.promotions.length) promo.innerHTML = '<span class="eyebrow">Now on</span><h2>' + esc(C.promotions[0].title) + "</h2><p>" + esc(C.promotions[0].text) + '</p><a class="btn btn-dark" href="sales.html">Shop the sale</a>';
  }

  function pageShop() {
    var state = { cat: param("cat") || "all", filter: param("filter") || "", q: param("q") || "", sort: param("sort") || "newest" };
    var chips = $("#shop-chips"), search = $("#shop-search"), sort = $("#shop-sort"), title = $("#shop-title"), count = $("#shop-count");
    search.value = state.q; sort.value = state.sort;
    var all = [["all", "All"]].concat(CATS.map(function (c) { return [c.id, c.name]; }));

    function apply() {
      var list = P.slice();
      if (state.cat !== "all") list = list.filter(function (p) { return p.category === state.cat; });
      if (state.filter === "new") list = list.filter(function (p) { return p.isNew; });
      if (state.filter === "sale") list = list.filter(function (p) { return discount(p) > 0; });
      if (state.q) { var q = state.q.toLowerCase(); list = list.filter(function (p) { return (p.name + " " + p.description + " " + catName(p.category) + " " + p.colors.join(" ")).toLowerCase().indexOf(q) > -1; }); }
      list.sort(state.sort === "price-asc" ? function (a, b) { return a.price - b.price; } : state.sort === "price-desc" ? function (a, b) { return b.price - a.price; } : newest);
      list.sort(function (a, b) { return (b.inStock ? 1 : 0) - (a.inStock ? 1 : 0); });

      chips.innerHTML = all.map(function (c) { return '<button class="chip' + (state.cat === c[0] ? " active" : "") + '" data-cat="' + c[0] + '">' + esc(c[1]) + "</button>"; }).join("") +
        '<button class="chip chip-gold' + (state.filter === "new" ? " active" : "") + '" data-filter="new">New In</button>' +
        '<button class="chip chip-gold' + (state.filter === "sale" ? " active" : "") + '" data-filter="sale">On Sale</button>';
      var t = state.filter === "new" ? "New Arrivals" : state.filter === "sale" ? "On Sale" : state.cat === "all" ? "Shop All" : catName(state.cat);
      title.textContent = t; document.title = t + " | " + C.brandName;
      count.textContent = list.length + (list.length === 1 ? " item" : " items");
      grid($("#shop-grid"), list, state.q ? "No results for “" + esc(state.q) + "”. Try another word, or ask us on WhatsApp — we may have it in stock." : null);

      var u = new URLSearchParams();
      if (state.cat !== "all") u.set("cat", state.cat); if (state.filter) u.set("filter", state.filter);
      if (state.q) u.set("q", state.q); if (state.sort !== "newest") u.set("sort", state.sort);
      history.replaceState(null, "", "shop.html" + (u.toString() ? "?" + u : ""));
    }
    chips.addEventListener("click", function (e) {
      var b = e.target.closest(".chip"); if (!b) return;
      if (b.dataset.cat) state.cat = b.dataset.cat;
      if (b.dataset.filter) state.filter = state.filter === b.dataset.filter ? "" : b.dataset.filter;
      apply();
    });
    search.addEventListener("input", function () { state.q = search.value.trim(); apply(); });
    sort.addEventListener("change", function () { state.sort = sort.value; apply(); });
    if (location.hash === "#search") setTimeout(function () { search.focus(); }, 50);
    apply();
  }

  function pageProduct() {
    var p = byId(param("id")), box = $("#product");
    if (!p) { box.innerHTML = '<div class="empty"><h1>Product not found</h1><p class="muted">It may have sold out or moved.</p><a class="btn btn-gold" href="shop.html">Back to shop</a></div>'; return; }
    document.title = p.name + " | " + C.brandName;
    var md = $('meta[name="description"]'); if (md) md.setAttribute("content", p.description);
    var off = discount(p);
    var gallery = p.images.length ? '<div class="gallery"><div class="gallery-main">' + thumb(p, "gallery-img", true) + "</div>" +
      (p.images.length > 1 ? '<div class="gallery-thumbs">' + p.images.map(function (src, i) { return '<button data-src="' + esc(src) + '"' + (i === 0 ? ' class="active"' : "") + '><img src="' + esc(src) + '" alt="" width="80" height="80"></button>'; }).join("") + "</div>" : "") + "</div>"
      : '<div class="gallery"><div class="gallery-main">' + thumb(p, "gallery-img") + "</div></div>";

    function options(label, name, vals) {
      if (!vals || !vals.length) return "";
      return '<fieldset class="opt"><legend>' + label + '</legend><div class="opt-list">' + vals.map(function (v, i) {
        return '<label><input type="radio" name="' + name + '" value="' + esc(v) + '"' + (vals.length === 1 && i === 0 ? " checked" : "") + "><span>" + esc(v) + "</span></label>";
      }).join("") + "</div></fieldset>";
    }

    box.innerHTML = '<nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a> / <a href="shop.html?cat=' + p.category + '">' + esc(catName(p.category)) + "</a> / <span>" + esc(p.name) + "</span></nav>" +
      '<div class="product-grid">' + gallery +
      '<div class="product-info"><span class="eyebrow">' + esc(catName(p.category)) + (p.isNew ? " · New arrival" : "") + "</span>" +
      "<h1>" + esc(p.name) + "</h1>" +
      '<div class="price price-lg">' + naira(p.price) + (off ? " <s>" + naira(p.oldPrice) + '</s> <span class="badge badge-gold">Save ' + off + "%</span>" : "") + "</div>" +
      '<p class="stock ' + (p.inStock ? "in" : "out") + '">' + (p.inStock ? "● In stock — ready to ship" : "● Sold out — ask us about restock") + "</p>" +
      '<p class="desc">' + esc(p.description) + "</p>" +
      '<form id="order-form">' + options("Size", "size", p.sizes) + options("Colour", "color", p.colors) +
      '<div class="opt"><span class="legend">Quantity</span><div class="qty qty-lg"><button type="button" data-d="-1" aria-label="Decrease">−</button><span id="qty">1</span><button type="button" data-d="1" aria-label="Increase">+</button></div></div>' +
      '<p class="form-note" id="form-note" role="alert"></p>' +
      '<div class="product-ctas"><button class="btn btn-wa btn-block" type="submit" name="wa">' + ICON.wa + " " + (p.inStock ? "Order on WhatsApp" : "Ask about restock") + "</button>" +
      (p.inStock ? '<button class="btn btn-outline btn-block" type="button" id="add-bag">' + ICON.bag + " Add to order bag</button>" : "") + "</div></form>" +
      '<ul class="assurances"><li>' + ICON.truck + "<span><strong>Nationwide delivery</strong> from Bayelsa & Aba. Fee confirmed on WhatsApp.</span></li>" +
      "<li>" + ICON.chat + "<span><strong>Real people, quick replies.</strong> Ask about fit, colour or more photos.</span></li>" +
      "<li>" + ICON.shield + '<span><strong>Quality checked</strong> before dispatch. <a href="delivery.html#returns">Returns policy</a></span></li></ul>' +
      "</div></div>";

    var qty = 1, qEl = $("#qty"), form = $("#order-form"), note = $("#form-note");
    $$(".qty-lg button", box).forEach(function (b) { b.addEventListener("click", function () { qty = Math.max(1, qty + +b.dataset.d); qEl.textContent = qty; }); });
    $$(".gallery-thumbs button", box).forEach(function (b) { b.addEventListener("click", function () { $(".gallery-img", box).src = b.dataset.src; $$(".gallery-thumbs button", box).forEach(function (x) { x.classList.toggle("active", x === b); }); }); });
    function chosen(name) { var r = form.querySelector('input[name="' + name + '"]:checked'); return r ? r.value : ""; }
    function check() {
      var miss = [];
      if (p.sizes.length && !chosen("size")) miss.push("a size");
      if (p.colors.length > 1 && !chosen("color")) miss.push("a colour");
      note.textContent = miss.length ? "Please choose " + miss.join(" and ") + "." : "";
      return !miss.length;
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (p.inStock && !check()) return;
      var msg = p.inStock ? itemMessage(p, chosen("size"), chosen("color"), qty) : "Hello " + C.brandName + "! When will the " + p.name + " be back in stock?\n" + absUrl(productUrl(p));
      window.open(waLink(msg), "_blank", "noopener");
    });
    var add = $("#add-bag");
    if (add) add.addEventListener("click", function () { if (!check()) return; Bag.add(p.id, chosen("size"), chosen("color"), qty); toast("Added to your bag ✓"); });

    grid($("#related"), P.filter(function (x) { return x.category === p.category && x.id !== p.id; }).concat(P.filter(function (x) { return x.featured && x.category !== p.category; })).slice(0, 4));

    // structured data for Google
    var ld = document.createElement("script"); ld.type = "application/ld+json";
    ld.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.description, image: p.images.map(absUrl), brand: { "@type": "Brand", name: C.brandName },
      offers: { "@type": "Offer", priceCurrency: "NGN", price: p.price, availability: "https://schema.org/" + (p.inStock ? "InStock" : "OutOfStock"), url: absUrl(productUrl(p)) } });
    document.head.appendChild(ld);
  }

  function pageSales() {
    var promos = $("#promos");
    if (promos) promos.innerHTML = C.promotions.map(function (x) {
      return '<div class="promo-card">' + ICON.tag + "<h3>" + esc(x.title) + "</h3><p>" + esc(x.text) + "</p>" + (x.code ? '<p class="code">Use code <strong>' + esc(x.code) + "</strong></p>" : "") + "</div>";
    }).join("");
    grid($("#sale-grid"), P.filter(function (p) { return discount(p) > 0; }).sort(function (a, b) { return discount(b) - discount(a); }), "No items on sale right now — follow us so you don't miss the next one.");
  }

  function pageContact() {
    var box = $("#contact-cards"); if (!box) return;
    var s = C.socials;
    var cards = [
      { icon: ICON.wa, title: "WhatsApp", text: "Fastest way to order or ask a question.", href: waLink("Hello " + C.brandName + "! I'd like to make an enquiry."), cta: "Chat now", primary: true },
      { icon: ICON.phone, title: "Call us", text: C.phones.join("  ·  "), href: "tel:" + C.phones[0].replace(/\s/g, ""), cta: "Call " + C.phones[0] },
      { icon: ICON.ig, title: "Instagram", text: "New drops, styling ideas and reviews.", href: s.instagram, cta: "Follow us" },
      { icon: ICON.tt, title: "TikTok", text: "Try-ons, unboxings and behind the scenes.", href: s.tiktok, cta: "Follow us" },
      { icon: ICON.fb, title: "Facebook", text: "Updates and community.", href: s.facebook, cta: "Like our page" }
    ];
    if (C.email) cards.push({ icon: ICON.mail, title: "Email", text: C.email, href: "mailto:" + C.email, cta: "Send an email" });
    box.innerHTML = cards.map(function (c) {
      var link = c.href ? '<a class="btn ' + (c.primary ? "btn-wa" : "btn-outline") + ' btn-sm" href="' + esc(c.href) + '"' + (/^http/.test(c.href) ? ' target="_blank" rel="noopener"' : "") + ">" + esc(c.cta) + "</a>" : '<span class="muted small">Link coming soon</span>';
      return '<div class="contact-card">' + c.icon + "<h3>" + c.title + "</h3><p class=\"muted\">" + esc(c.text) + "</p>" + link + "</div>";
    }).join("");
    var loc = $("#contact-locations"); if (loc) loc.innerHTML = C.locations.map(function (l) { return "<li>" + ICON.pin + "<span>" + esc(l) + "</span></li>"; }).join("") + "<li>" + ICON.truck + "<span>" + esc(C.deliveryNote) + "</span></li>";
  }

  /* ---------- shared bits on any page ---------- */
  function wireWhatsAppLinks() {
    $$("[data-wa]").forEach(function (a) { a.href = waLink(a.getAttribute("data-wa") || "Hello " + C.brandName + "!"); a.target = "_blank"; a.rel = "noopener"; });
    $$("[data-icon]").forEach(function (el) { el.insertAdjacentHTML("afterbegin", ICON[el.getAttribute("data-icon")] || ""); });
    $$("[data-phones]").forEach(function (el) { el.textContent = C.phones.join("  ·  "); });
  }

  document.addEventListener("DOMContentLoaded", function () {
    renderLayout();
    wireWhatsAppLinks();
    var page = document.body.getAttribute("data-page");
    ({ home: pageHome, shop: pageShop, product: pageProduct, sales: pageSales, contact: pageContact }[page] || function () {})();
  });
})();
