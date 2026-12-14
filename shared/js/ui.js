// MODULE M0 · Foundation (whole team)  ·  Owner: [name]
// =====================================================================
//  Small helpers for the page. Use them, extend them.
// =====================================================================

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/** 12.5 -> "12.50 LYD" */
const formatPrice = (n) => `${Number(n).toFixed(2)} LYD`;

/** "2026-12-05T10:00:00Z" -> local date + time */
const formatDate = (iso) => new Date(iso).toLocaleString();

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
  if (loading) { button.dataset.label = button.textContent; button.textContent = text; }
  else if (button.dataset.label) button.textContent = button.dataset.label;
  button.disabled = loading;
}

// =====================================================================
//  M0 · Header behaviour (runs on every page that has a header).
//  The markup lives in each page; this fills in the dynamic parts.
// =====================================================================

/** Mark the current page's link in the nav (CSS styles [aria-current]). */
function highlightNav() {
  const alias = { "product.html": "index.html", "product-form.html": "products.html", "order.html": "orders.html",
                  "checkout.html": "cart.html" };
  const file = location.pathname.split("/").pop() || "index.html";
  $$(".site-nav a").forEach((link) => {
    if (link.getAttribute("href") === (alias[file] || file)) link.setAttribute("aria-current", "page");
  });
}

/** Shop header: "Log in / Sign up" or "Hi, name · Log out". */
function renderAuthNav() {
  const box = $("#auth-nav");
  if (!box) return;
  box.replaceChildren();
  if (auth.isLoggedIn()) {
    const hello = document.createElement("span");
    hello.textContent = `Hi, ${auth.user()?.name ?? "there"}`;   // API text → textContent
    const out = document.createElement("button");
    out.type = "button";
    out.className = "btn btn--secondary btn--sm";
    out.textContent = "Log out";
    out.addEventListener("click", () => logout("login.html"));
    box.append(hello, out);
  } else {
    const login = document.createElement("a");
    login.href = "login.html";
    login.textContent = "Log in";
    const signup = document.createElement("a");
    signup.href = "register.html";
    signup.className = "btn btn--sm";
    signup.textContent = "Sign up";
    box.append(login, signup);
  }
}

/** Update the cart badge. Call it again after any cart change (S3). */
async function refreshCartCount() {
  const badge = $("#cart-count");
  if (!badge) return;
  if (!auth.isLoggedIn()) { badge.textContent = "0"; return; }
  try { badge.textContent = (await api("/cart")).count ?? 0; } catch { badge.textContent = "0"; }
}

highlightNav();
if (AUTH_SCOPE === "shop") { renderAuthNav(); refreshCartCount(); }
