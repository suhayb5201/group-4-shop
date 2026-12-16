// MODULE S1 · Catalogue · Owner: Suhayb
// Products list: search, category filter, sort and pagination.
// Endpoints: GET /categories · GET /products?search=&category=&sort=&page=&per_page=
const PER_PAGE = 12;
const grid = $("#products");
const statusBox = $("#status");
const pager = $("#pagination");
const countText = $("#result-count");
const state = { page: 1 };
const categories = new Map(); // id → category (for the filter)
let categoryKey = "slug"; // what we send as ?category= (slug or id, see loadProducts)
let requestId = 0; // lets us ignore answers that arrive late
let searchTimer;
/** One product card: image, category, name, price, link to product.html?id= */
function buildCard(product) {
const href = `product.html?id=${encodeURIComponent(product.id)}`;
const card = el("article", "card product-card");
const media = link(href, "", "product-card__media");
media.append(productImage(product.image_url, product.name));
if (product.stock <= 0)
media.append(el("span", "badge badge--danger product-card__flag", "Out of stock"));
else if (product.stock < 5)
media.append(
el("span", "badge badge--warning product-card__flag", `Only ${product.stock} left`),
);
const body = el("div", "product-card__body");
const title = el("h2", "product-card__name");
title.append(link(href, product.name));
body.append(
el("span", "product-card__category", product.category?.name ?? "Uncategorised"),
title,
);
const footer = el("div", "product-card__footer");
footer.append(
el("span", "product-card__price", formatPrice(product.price)),
link(href, "View", "btn btn--sm"),
);
card.append(media, body, footer);
return card;
}
/** Build the query string from the filters. */
function buildQuery() {
const params = new URLSearchParams({
page: state.page,
per_page: PER_PAGE,
sort: $("#sort").value,
});
const search = $("#search").value.trim();
if (search) params.set("search", search);
const category = categories.get($("#category").value);
if (category) params.set("category", category[categoryKey] ?? category.id);
return params;
}
async function loadProducts() {
const current = ++requestId;
showMessage(statusBox, "Loading products…", "info");
grid.replaceChildren();
pager.replaceChildren();
countText.textContent = "";
try {
const data = await api(`/products?${buildQuery()}`);
if (current !== requestId) return; // a newer search started meanwhile
const products = asList(data);
// If the API ignored our category value, send the id instead and try again once.
const selected = $("#category").value;
const wrongFilter =
selected &&
products.length &&
!products.every((p) => String(p.category?.id ?? p.category_id) === selected);
if (wrongFilter && categoryKey === "slug") {
categoryKey = "id";
return loadProducts();
}
if (products.length === 0) {
showMessage(statusBox, "");
grid.append(emptyState("No products found", "Try another search word or category."));
return;
}
showMessage(statusBox, "");
const total = data.total ?? products.length;
countText.textContent = `${total} product${total === 1 ? "" : "s"}`;
grid.append(...products.map(buildCard));
renderPagination(pager, data, goToPage);
} catch (error) {
if (current !== requestId) return;
showMessage(statusBox, error.message, "error");
}
}
function goToPage(page) {
state.page = page;
loadProducts();
window.scrollTo({ top: 0, behavior: "smooth" });
}
async function loadCategories() {
try {
asList(await api("/categories")).forEach((category) => {
categories.set(String(category.id), category);
const option = el("option", "", category.name);
option.value = category.id;
$("#category").append(option);
});
} catch {
// The product list shows its own error; the filter just stays on "All categories".
}
}
// ---- Events ----
$("#filters").addEventListener("submit", (event) => event.preventDefault());
// Search waits until the user stops typing for 350 ms.
$("#search").addEventListener("input", () => {
clearTimeout(searchTimer);
searchTimer = setTimeout(() => goToPage(1), 350);
});
$("#category").addEventListener("change", () => goToPage(1));
$("#sort").addEventListener("change", () => goToPage(1));
loadCategories();
loadProducts();
