// MODULE M0 · Foundation (whole team) · Owner: Suhayb
// =====================================================================
// Small helpers for every page (shop + admin). Use them, extend them.
// =====================================================================
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
/** 12.5 -> "12.50 LYD" */
const formatPrice = (n) => `${Number(n).toFixed(2)} LYD`;
/** "2026-12-05T10:00:00Z" -> "Dec 5, 2026, 12:00 PM" (local time) */
const formatDate = (iso) =>
iso
? new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })
: "—";
/** Read ?id=5 from the URL: getParam("id") -> "5" */
const getParam = (name) => new URLSearchParams(location.search).get(name);
/** Show a message in an element: type = "info" | "error" | "success" */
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
} else if (button.dataset.label) {
button.textContent = button.dataset.label;
}
button.disabled = loading;
}
// =====================================================================
// Helpers for building the page safely
// =====================================================================
/**
* Create an element. Text is set with textContent, so text that comes
* from the API can never run as HTML: el("p", "price", "12.00 LYD")
*/
function el(tag, className, text) {
const node = document.createElement(tag);
if (className) node.className = className;
if (text !== undefined && text !== null) node.textContent = text;
return node;
}
/** A link element: link("order.html?id=5", "Order #5", "btn btn--sm") */
function link(href, text, className) {
const a = el("a", className, text);
a.href = href;
return a;
}
/** The API sometimes wraps lists in { data: [...] }. This always gives the array. */
const asList = (result) =>
Array.isArray(result) ? result : Array.isArray(result?.data) ? result.data : [];
/** Same idea for one object: { data: {...} } or {...} → {...} */
const asItem = (result) =>
result && result.data && !Array.isArray(result.data) ? result.data : result;
/** Product picture, or a grey placeholder if there is no image (or it fails to load). */
function productImage(url, alt) {
const placeholder = () => {
const box = el("span", "img-placeholder");
box.setAttribute("role", "img");
box.setAttribute("aria-label", `${alt} (no image)`);
return box;
};
if (!url) return placeholder();
const img = el("img");
img.src = url;
img.alt = alt;
img.loading = "lazy";
img.addEventListener("error", () => img.replaceWith(placeholder()));
return img;
}
/** Coloured badge for an order status: pending, paid, shipped, delivered, cancelled */
const statusBadge = (status) => el("span", `badge badge--${status}`, status);
/** A table body row built from cells (each cell is text or an element). */
function tableRow(cells) {
const tr = el("tr");
cells.forEach((cell) => {
const td = el("td");
if (cell instanceof Node) td.append(cell);
else td.textContent = cell ?? "";
tr.append(td);
});
return tr;
}
/** Fill a <table> with a header row. Returns the <tbody> to add rows to. */
function startTable(table, headings) {
const head = el("thead");
const row = el("tr");
headings.forEach((text) => {
const th = el("th", "", text);
th.scope = "col";
row.append(th);
});
head.append(row);
const body = el("tbody");
table.replaceChildren(head, body);
return body;
}
/**
* Previous / Page X of Y / Next.
* data = the API answer { current_page, last_page }, onPage(page) loads that page.
*/
function renderPagination(nav, data, onPage) {
nav.replaceChildren();
if (!data || !data.last_page || data.last_page <= 1) return;
const prev = el("button", "btn btn--secondary btn--sm", "← Previous");
const next = el("button", "btn btn--secondary btn--sm", "Next →");
prev.type = "button";
next.type = "button";
prev.disabled = data.current_page <= 1;
next.disabled = data.current_page >= data.last_page;
prev.addEventListener("click", () => onPage(data.current_page - 1));
next.addEventListener("click", () => onPage(data.current_page + 1));
nav.append(prev, el("span", "", `Page ${data.current_page} of ${data.last_page}`), next);
}
/** Friendly box for empty lists: emptyState("No orders yet", "Orders will appear here.") */
function emptyState(title, text) {
const box = el("div", "card empty-state");
box.append(el("h2", "", title));
if (text) box.append(el("p", "", text));
return box;
}
// =====================================================================
// M0 · Header behaviour (runs on every page that has a header).
// The markup lives in each page; this fills in the dynamic parts.
// =====================================================================
/** Mark the current page's link in the nav (CSS styles [aria-current]). */
function highlightNav() {
const alias = {
"product.html": "index.html",
"product-form.html": "products.html",
"order.html": "orders.html",
"checkout.html": "cart.html",
};
const file = location.pathname.split("/").pop() || "index.html";
$$(".site-nav a").forEach((a) => {
if (a.getAttribute("href") === (alias[file] || file))
a.setAttribute("aria-current", "page");
});
}
/** Shop header: "Log in / Sign up" or "Hi, name · Log out". */
function renderAuthNav() {
const box = $("#auth-nav");
if (!box) return;
box.replaceChildren();
if (auth.isLoggedIn()) {
const out = el("button", "btn btn--secondary btn--sm", "Log out");
out.type = "button";
out.addEventListener("click", () => logout("login.html"));
box.append(el("span", "", `Hi, ${auth.user()?.name ?? "there"}`), out);
} else {
box.append(link("login.html", "Log in"), link("register.html", "Sign up", "btn btn--sm"));
}
}
/** Update the cart badge. S3 calls it again after every cart change. */
async function refreshCartCount() {
const badge = $("#cart-count");
if (!badge) return;
if (!auth.isLoggedIn()) {
badge.textContent = "0";
return;
}
try {
badge.textContent = (await api("/cart")).count ?? 0;
} catch {
badge.textContent = "0";
}
}
highlightNav();
if (AUTH_SCOPE === "shop") {
renderAuthNav();
refreshCartCount();
}
