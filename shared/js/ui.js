// MODULE M0 · Foundation (whole team)  ·  Owner: Suhayb, Mouen, Wael, Musab
// =====================================================================
//  Small helpers for every page (shop + admin). Use them, extend them.
//  Sections marked S2 / S3 are the shop header parts owned by those modules.
// =====================================================================
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
/** 12695 -> "12,695 LYD" · 16.99 -> "16.99 LYD" */
function formatPrice(n) {
  const value = Number(n || 0);
  const decimals = Number.isInteger(value) ? 0 : 2;
  const text = value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: 2,
  });
  return `${text} LYD`;
}
/** "2026-12-05T10:00:00Z" -> local date + time */
const formatDate = (iso) => (iso ? new Date(iso).toLocaleString() : "—");
/** "2026-12-05T10:00:00Z" -> local date only */
const formatDay = (iso) => (iso ? new Date(iso).toLocaleDateString() : "—");
/** Read ?id=5 from the URL: getParam("id") -> "5" */
const getParam = (name) => new URLSearchParams(location.search).get(name);
/** Show a message in an element: type = "info" | "error" | "success". Empty text hides it. */
function showMessage(el, text, type = "info") {
  el.textContent = text;
  el.className = `message message--${type}`;
  el.hidden = !text;
}
/** Show 422 errors under each form field: <small data-error-for="email"></small> */
function showFieldErrors(form, errors = {}) {
  $$("[data-error-for]", form).forEach((el) => {
    el.textContent = errors[el.dataset.errorFor]?.[0] ?? "";
  });
}
/** Disable a button while waiting, e.g. setLoading(btn, true) */
function setLoading(button, loading, text = "Please wait…") {
  if (loading) {
    button.dataset.label = button.textContent;
    button.textContent = text;
  } else if (button.dataset.label) button.textContent = button.dataset.label;
  button.disabled = loading;
}
/** Wait until the user stops typing: input.addEventListener("input", debounce(load, 300)) */
function debounce(fn, ms = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}
/**
 * Build an element safely (text always goes in with textContent, never innerHTML).
 *   el("a", { href: "x.html", className: "btn", text: "Open" })
 *   el("li", {}, [el("strong", { text: name }), " × 2"])
 *   el("button", { type: "button", onclick: () => … })   → addEventListener, not an attribute
 */
function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === "text") node.textContent = value;
    else if (key === "className") node.className = value;
    else if (key === "dataset") Object.assign(node.dataset, value);
    else if (key.startsWith("on") && typeof value === "function")
      node.addEventListener(key.slice(2), value);
    else if (value === true) node.setAttribute(key, "");
    else node.setAttribute(key, value);
  }
  for (const child of [].concat(children)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : String(child)); // strings become safe text
  }
  return node;
}
/** SVG elements need their own namespace: svg("rect", { x: 0, y: 0, width: 10, height: 10 }) */
function svg(tag, attrs = {}, children = []) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attrs))
    if (value !== undefined && value !== null) node.setAttribute(key, value);
  for (const child of [].concat(children))
    if (child) node.append(child instanceof Node ? child : String(child));
  return node;
}
/** Lists can come as [...] or { data: [...] } (paginated). This always returns the array. */
const listFrom = (res) => (Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : []);
/** One object can come as {...} or { data: {...} }. This always returns the object. */
const unwrap = (res) =>
  res &&
  typeof res === "object" &&
  !Array.isArray(res) &&
  res.data &&
  typeof res.data === "object" &&
  !Array.isArray(res.data) &&
  !("id" in res)
    ? res.data
    : res;
/** Load EVERY page of a paginated list: await fetchAll("/products?sort=name") */
async function fetchAll(path, perPage = 100) {
  const join = path.includes("?") ? "&" : "?";
  let page = 1;
  let all = [];
  while (true) {
    const res = await api(`${path}${join}per_page=${perPage}&page=${page}`);
    all = all.concat(listFrom(res));
    if (!res?.last_page || page >= res.last_page || page >= 20) return all;
    page += 1;
  }
}
// =====================================================================
//  Store information: change the contact details in ONE place.
// =====================================================================
const SHOP_INFO = {
  name: "Voltix",
  email: "support@voltix.ly",
  phone: "091-000-0000", // ← put the real number here
  whatsapp: "218910000000", // ← same number in international format, no + or spaces
  address: "Omar Al-Mukhtar Street, Tripoli, Libya",
  hours: "Saturday – Thursday, 10:00 – 22:00",
};
/** Fill every element that has data-contact="email|phone|whatsapp|address|hours". */
function fillContactInfo(root = document) {
  $$("[data-contact]", root).forEach((node) => {
    const kind = node.dataset.contact;
    if (kind === "email") {
      node.textContent = SHOP_INFO.email;
      node.href = `mailto:${SHOP_INFO.email}`;
    } else if (kind === "phone") {
      node.textContent = SHOP_INFO.phone;
      node.href = `tel:${SHOP_INFO.phone.replace(/[^\d+]/g, "")}`;
    } else if (kind === "whatsapp") {
      node.href = `https://wa.me/${SHOP_INFO.whatsapp}`;
    } else if (SHOP_INFO[kind]) node.textContent = SHOP_INFO[kind];
  });
}
// =====================================================================
//  Departments: the API has one flat list of categories, so we group
//  them here into departments (Phones & Tablets → Smartphones, Tablets …).
//  A category whose name is not listed goes to "More".
// =====================================================================
const DEPARTMENTS = [
  {
    key: "phones",
    name: "Phones & Tablets",
    picture: "phones",
    categories: ["Smartphones", "Tablets"],
  },
  {
    key: "computers",
    name: "Computers",
    picture: "laptops",
    categories: ["Laptops", "Desktop PCs", "Monitors"],
  },
  {
    key: "components",
    name: "PC Components",
    picture: "components",
    categories: ["Graphics Cards", "Processors", "Memory & Storage"],
  },
  {
    key: "gaming",
    name: "Gaming",
    picture: "gaming",
    categories: ["Consoles", "Controllers", "Keyboards & Mice"],
  },
  {
    key: "audio",
    name: "Audio",
    picture: "audio",
    categories: ["Headphones & Earbuds", "Speakers"],
  },
  {
    key: "wearables",
    name: "Wearables",
    picture: "wearables",
    categories: ["Smartwatches & Bands"],
  },
  {
    key: "accessories",
    name: "Accessories",
    picture: "accessories",
    categories: ["Chargers & Power Banks"],
  },
];
/** Which department a category belongs to: departmentOf("Tablets") → { key: "phones", … } */
function departmentOf(categoryName) {
  return (
    DEPARTMENTS.find((d) => d.categories.includes(categoryName)) ?? {
      key: "more",
      name: "More",
      picture: "default",
      categories: [],
    }
  );
}
// --------------------------------------------------------------------
//  Pictures: assets/images/categories/*.svg until real photos are added
// --------------------------------------------------------------------
const CATEGORY_PICTURES = {
  Smartphones: "phones",
  Tablets: "tablets",
  Laptops: "laptops",
  "Desktop PCs": "desktop",
  Monitors: "monitor",
  "Graphics Cards": "gpu",
  Processors: "cpu",
  "Memory & Storage": "memory",
  Consoles: "console",
  Controllers: "gaming",
  "Keyboards & Mice": "keyboard",
  "Headphones & Earbuds": "audio",
  Speakers: "speaker",
  "Smartwatches & Bands": "wearables",
  "Chargers & Power Banks": "accessories",
};
const PICTURE_WORDS = [
  ["phones", ["phone", "mobile"]],
  ["tablets", ["tablet", "ipad"]],
  ["laptops", ["laptop", "notebook"]],
  ["monitor", ["monitor", "screen"]],
  ["gpu", ["graphic", "gpu"]],
  ["cpu", ["processor", "cpu"]],
  ["memory", ["memory", "storage", "ssd", "ram"]],
  ["console", ["console", "playstation"]],
  ["keyboard", ["keyboard", "mice", "mouse"]],
  ["audio", ["headphone", "earbud", "audio"]],
  ["speaker", ["speaker"]],
  ["wearables", ["watch", "band", "wear"]],
  ["accessories", ["charger", "power", "cable"]],
  ["desktop", ["desktop", "pc"]],
  ["gaming", ["gam", "controller"]],
];
/** Path from the current page (shop/ or admin/) to a category picture. */
function categoryImage(category) {
  const name = category?.name ?? category ?? "";
  let file = CATEGORY_PICTURES[name];
  if (!file) {
    const text = `${category?.slug ?? ""} ${name}`.toLowerCase();
    file =
      PICTURE_WORDS.find(([, words]) => words.some((w) => text.includes(w)))?.[0] ?? "default";
  }
  return `../assets/images/categories/${file}.svg`;
}
/** Put a product picture in an <img>.
 *  Falls back to the category picture if the URL is empty or broken. */
function setProductImage(img, product) {
  const fallback = categoryImage(product?.category);
  img.alt = product?.name ?? "Product";
  img.loading = "lazy";
  const usePlaceholder = () => {
    img.classList.add("is-placeholder");
    img.src = fallback;
  };
  img.addEventListener(
    "error",
    () => {
      if (!img.classList.contains("is-placeholder")) usePlaceholder();
    },
    { once: true },
  );
  if (product?.image_url) img.src = product.image_url;
  else usePlaceholder();
}
// =====================================================================
//  Product details: the API only has ONE "description" text, so we write
//  it in a simple format and read it back here:
//
//      Short summary sentence.
//      ## Performance              ← a group of the specifications table
//      RAM: 8GB                    ← one row: Specification: Details
//      @was 12999                  ← optional old price (shows a discount)
// =====================================================================
function parseDetails(description = "") {
  const details = { summary: "", groups: [], was: null };
  const summary = [];
  let group = null;
  for (const raw of String(description ?? "").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("@was")) {
      details.was = Number(line.replace(/[^\d.]/g, "")) || null;
      continue;
    }
    if (line.startsWith("## ")) {
      group = { title: line.slice(3).trim(), rows: [] };
      details.groups.push(group);
      continue;
    }
    const colon = line.indexOf(":");
    if (group && colon > 0)
      group.rows.push([line.slice(0, colon).trim(), line.slice(colon + 1).trim()]);
    else if (!group) summary.push(line);
  }
  details.summary = summary.join(" ");
  details.groups = details.groups.filter((g) => g.rows.length);
  return details;
}
/** Turn a summary + groups + old price back into the description text (used by the admin form). */
function buildDetails({ text = "", was = null }) {
  const body = String(text)
    .split(/\r?\n/)
    .filter((l) => !l.trim().startsWith("@was"))
    .join("\n")
    .trim();
  return was ? `${body}\n@was ${was}` : body;
}
/** Find one spec value by name: specValue(details, "RAM") → "8GB" */
function specValue(details, ...names) {
  for (const group of details.groups) {
    for (const [key, value] of group.rows)
      if (names.some((n) => key.toLowerCase() === n.toLowerCase())) return value;
  }
  return null;
}
/** "Samsung Galaxy S25 Ultra" → "Samsung" (brand = first word, or the Brand spec) */
function brandOf(product) {
  return (
    specValue(parseDetails(product?.description), "Brand") ??
    String(product?.name ?? "").split(" ")[0]
  );
}
/** Discount from the old price: { was, percent } or null */
function discountOf(product) {
  const was = parseDetails(product?.description).was;
  const price = Number(product?.price);
  if (!was || !price || was <= price) return null;
  return { was, percent: Math.round(((was - price) / was) * 100) };
}
// =====================================================================
//  Search by the START of each word:
//    "gal ul" finds "Samsung Galaxy S25 Ultra"   ·   "la" finds "Laptop", not "Flat"
// =====================================================================
const wordsOf = (text) =>
  String(text ?? "")
    .toLowerCase()
    .split(/[\s\-_/(),.+]+/)
    .filter(Boolean);
const searchTerms = (query) => wordsOf(query);
function matchesWordStart(product, query) {
  const terms = searchTerms(query);
  if (!terms.length) return true;
  const words = [...wordsOf(product.name), ...wordsOf(product.category?.name)];
  return terms.every((term) => words.some((w) => w.startsWith(term)));
}
/** Put the name in an element with the matching word starts in <mark> (safe: text only). */
function highlightName(target, name, query) {
  const terms = searchTerms(query);
  target.replaceChildren();
  String(name)
    .split(/(\s+)/)
    .forEach((part) => {
      const term = terms
        .filter((t) => part.toLowerCase().startsWith(t))
        .sort((a, b) => b.length - a.length)[0];
      if (term)
        target.append(
          el("mark", { text: part.slice(0, term.length) }),
          part.slice(term.length),
        );
      else target.append(part);
    });
}
// =====================================================================
//  Payment methods. The API has NO payment field and no payment gateway,
//  so the customer only CHOOSES how they will pay; the money is handled
//  by hand (cash, POS at the door, a QR / payment request in the bank's
//  own app, or a bank transfer). The choice is saved at the end of the
//  shipping_address text:  "Tripoli, Hay Al-Andalus\nPayment: MobiCash"
// =====================================================================
const PAYMENT_GROUPS = [
  { title: "Pay on delivery", methods: ["cod", "pos"] },
  { title: "Bank wallet apps", methods: ["edfaali", "mobicash", "yussor", "lypay", "onepay"] },
  { title: "Other", methods: ["transfer"] },
];
const PAYMENT_METHODS = {
  cod: {
    label: "Cash on delivery",
    provider: "Pay the courier in cash",
    icon: "cash",
    kind: "delivery",
  },
  pos: {
    label: "Card on delivery",
    provider: "Bank card on the courier's POS machine",
    icon: "card",
    kind: "delivery",
  },
  edfaali: {
    label: "Edfa'li · \u0627\u062F\u0641\u0639 \u0644\u064A",
    provider: "Bank of Commerce & Development",
    icon: "wallet",
    kind: "wallet",
  },
  mobicash: { label: "MobiCash", provider: "Wahda Bank", icon: "wallet", kind: "wallet" },
  yussor: {
    label: "Yussor Pay",
    provider: "National Commercial Bank",
    icon: "wallet",
    kind: "wallet",
  },
  lypay: {
    label: "LYPay",
    provider: "Central Bank of Libya instant payment",
    icon: "wallet",
    kind: "wallet",
  },
  onepay: {
    label: "One Pay",
    provider: "Works with many bank wallets",
    icon: "wallet",
    kind: "wallet",
  },
  transfer: {
    label: "Bank transfer",
    provider: "Transfer, then send the receipt on WhatsApp",
    icon: "bank",
    kind: "transfer",
  },
};
const PAYMENT_HOW = {
  delivery: "You pay when the order arrives.",
  wallet:
    "After we confirm your order, pay by scanning our QR code at delivery " +
    "or through the payment request we send to your app.",
  transfer:
    "After we confirm your order, we send our bank details. " +
    "Send a photo of the receipt on WhatsApp.",
};
/** Put the payment choice into the address text the API stores. */
const withPayment = (address, key) =>
  `${address.trim()}\nPayment: ${PAYMENT_METHODS[key].label}`;
/** Read it back: splitPayment("Tripoli\nPayment: MobiCash")
 *  → { address: "Tripoli", method: {…MobiCash} } */
function splitPayment(text = "") {
  const lines = String(text ?? "").split(/\r?\n/);
  const line = lines.find((l) => l.startsWith("Payment: "));
  const label = line?.slice("Payment: ".length).trim();
  const key = Object.keys(PAYMENT_METHODS).find((k) => PAYMENT_METHODS[k].label === label);
  return {
    address: lines
      .filter((l) => l !== line)
      .join("\n")
      .trim(),
    key: key ?? null,
    method: key
      ? PAYMENT_METHODS[key]
      : label
        ? { label, provider: "", icon: "wallet", kind: "wallet" }
        : null,
  };
}
/** Small "icon + name" element for a payment method. */
const paymentTag = (method) =>
  method
    ? el("span", { className: "payment-tag" }, [
        el("img", {
          src: `../assets/images/payment/${method.icon}.svg`,
          alt: "",
          width: "20",
          height: "20",
        }),
        method.label,
      ])
    : el("span", { className: "muted", text: "Not chosen" });
// =====================================================================
//  Order status: the API has 5 statuses. Customers see friendly names.
// =====================================================================
const ORDER_STEPS = ["pending", "paid", "shipped", "delivered"];
const STATUS_LABELS = {
  pending: "Order placed",
  paid: "Confirmed / Paid",
  shipped: "On the way",
  delivered: "Delivered",
  cancelled: "Cancelled",
};
/** <span class="badge badge--paid">paid</span>; friendly = true shows "Confirmed" instead */
const statusBadge = (status, friendly = false) =>
  el("span", {
    className: `badge badge--${status}`,
    text: (friendly ? STATUS_LABELS[status] : status) ?? status ?? "unknown",
  });
/** Fill a <table>: renderTable(table, ["Name", "Price"], [["Lamp", "12.00 LYD"], …])
 *  Cells can be text or elements. */
function renderTable(table, headers, rows, rowClass = () => "") {
  const head = el(
    "thead",
    {},
    el(
      "tr",
      {},
      headers.map((h) => el("th", { scope: "col", text: h })),
    ),
  );
  const body = el(
    "tbody",
    {},
    rows.map((cells, i) =>
      el(
        "tr",
        { className: rowClass(i) || null },
        cells.map((cell) => el("td", {}, cell)),
      ),
    ),
  );
  table.replaceChildren(head, body);
}
/**
 * Pagination: renderPagination(nav, response, (page) => load(page))
 * Uses current_page / last_page from a paginated response. Shows "Page X of Y".
 */
function renderPagination(
  nav,
  { current_page: current = 1, last_page: last = 1 } = {},
  onChange,
) {
  nav.replaceChildren();
  if (!last || last <= 1) return;
  const button = (label, page, { current: isCurrent = false, disabled = false, aria } = {}) =>
    el("button", {
      type: "button",
      className: `page-btn${isCurrent ? " is-current" : ""}`,
      text: label,
      disabled: disabled || isCurrent,
      "aria-current": isCurrent ? "page" : null,
      "aria-label": aria ?? `Page ${page}`,
      onclick: () => onChange(page),
    });
  const pages = [];
  for (let p = 1; p <= last; p++) {
    if (p === 1 || p === last || Math.abs(p - current) <= 1) pages.push(p);
    else if (pages[pages.length - 1] !== "…") pages.push("…");
  }
  nav.append(
    button("‹ Prev", current - 1, { disabled: current <= 1, aria: "Previous page" }),
    ...pages.map((p) =>
      p === "…"
        ? el("span", { className: "page-gap", text: "…" })
        : button(String(p), p, { current: p === current }),
    ),
    button("Next ›", current + 1, { disabled: current >= last, aria: "Next page" }),
    el("span", { className: "page-info", text: `Page ${current} of ${last}` }),
  );
}
/** Show/hide password buttons:
 *  <button type="button" data-toggle-password="password">Show</button> */
function setupPasswordToggles(root = document) {
  $$("[data-toggle-password]", root).forEach((btn) => {
    const input = document.getElementById(btn.dataset.togglePassword);
    btn.addEventListener("click", () => {
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.textContent = show ? "Hide" : "Show";
      btn.setAttribute("aria-pressed", String(show));
      btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
    });
  });
}
// =====================================================================
//  MODULE S1 · Catalogue  ·  Owner: Suhayb
//  One product card, used on the home page, deals and "More in this category".
// =====================================================================
function productCard(p, query = "") {
  const outOfStock = Number(p.stock) <= 0;
  const lowStock = !outOfStock && Number(p.stock) < 5;
  const deal = discountOf(p);
  const img = el("img", { width: "400", height: "400" });
  setProductImage(img, p);
  const name = el("h3", { className: "product-card__name" });
  highlightName(name, p.name, query);
  return el(
    "article",
    { className: `product-card${outOfStock ? " is-out" : ""}` },
    el(
      "a",
      { className: "product-card__link", href: `product.html?id=${encodeURIComponent(p.id)}` },
      [
        el("div", { className: "product-card__media" }, [
          img,
          el("div", { className: "product-card__badges" }, [
            deal
              ? el("span", { className: "badge badge--deal", text: `-${deal.percent}%` })
              : null,
            outOfStock
              ? el("span", { className: "badge badge--out", text: "Out of stock" })
              : null,
            lowStock
              ? el("span", { className: "badge badge--low", text: `Only ${p.stock} left` })
              : null,
          ]),
        ]),
        el("div", { className: "product-card__body" }, [
          el("span", {
            className: "product-card__category",
            text: p.category?.name ?? "Uncategorised",
          }),
          name,
          el("div", { className: "product-card__footer" }, [
            el("span", { className: "product-card__prices" }, [
              el("span", { className: "product-card__price", text: formatPrice(p.price) }),
              deal ? el("s", { className: "price-was", text: formatPrice(deal.was) }) : null,
            ]),
            el("span", { className: "product-card__view", text: "View →" }),
          ]),
        ]),
      ],
    ),
  );
}
// =====================================================================
//  MODULE S2 · Accounts  ·  Owner: Suhayb
//  Shop header login state: "Log in"  or  "Hi, name · Log out"
// =====================================================================
function renderHeaderAuth() {
  const area = $("#nav-auth");
  if (!area) return;
  area.replaceChildren();
  if (auth.isLoggedIn()) {
    area.append(
      el("span", { className: "nav-hello", text: `Hi, ${auth.user()?.name ?? "there"}` }),
      el("button", {
        type: "button",
        className: "btn btn--ghost btn--sm",
        text: "Log out",
        onclick: () => logout("index.html"),
      }),
    );
} else {
const page = location.pathname.split("/").pop() || "index.html";
const onAuthPage = page === "login.html" || page === "register.html";
const href = onAuthPage
? "login.html"
: `login.html?next=${encodeURIComponent(page + location.search)}`;
area.append(el("a", { href, className: "btn btn--sm", text: "Log in" }));
}
}
async function initShopHeader() {
renderHeaderAuth();
if (typeof refreshCartCount === "function") refreshCartCount(); // added by S3
if (!auth.isLoggedIn()) return;
try {
const me = unwrap(await api("/auth/me"));
const user = me?.user ?? me;
if (user?.name) auth.save({ user, token: auth.token() }); // keep the name up to date
} catch {
/* 401 → api() already cleared the login */
}
renderHeaderAuth();
}
// Run on every page.
fillContactInfo();
if ($(".site-header")) initShopHeader();
if ($(".admin-sidebar") && typeof initAdminShell === "function") initAdminShell(); // added by A1