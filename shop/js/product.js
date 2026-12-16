// MODULE S1 · Catalogue (display) · Owner: Suhayb
// MODULE S3 · Cart ("Add to cart" part at the bottom) · Owner: Wael
// One product page: product.html?id=5
// Endpoints: GET /products/{id} · POST /cart { product_id, quantity }
const productId = getParam("id");
const box = $("#product");
const message = $("#message");
// =====================================================================
// S1 · Show the product
// =====================================================================
function renderNotFound() {
box.replaceChildren(
emptyState("Product not found", "This product does not exist or was removed."),
);
const back = link("index.html", "Browse products", "btn");
box.firstChild.append(back);
}
function renderProduct(product) {
const inStock = product.stock > 0;
const media = el("div", "product-detail__media");
media.append(productImage(product.image_url, product.name));
const info = el("div", "product-detail__info");
const stockBadge = inStock
? el("span", "badge badge--success", `In stock · ${product.stock} available`)
: el("span", "badge badge--danger", "Out of stock");
info.append(
el("span", "product-card__category", product.category?.name ?? "Uncategorised"),
el("h1", "", product.name),
el("p", "product-detail__price", formatPrice(product.price)),
stockBadge,
el("p", "product-detail__description", product.description || "No description available."),
);
const cartBox = el("div", "product-detail__cart");
info.append(cartBox);
box.replaceChildren(media, info);
document.title = `${product.name} · Voltix`;
renderAddToCart(product, cartBox);
}
async function loadProduct() {
if (!productId) return renderNotFound();
showMessage(message, "Loading product…", "info");
try {
const product = asItem(await api(`/products/${encodeURIComponent(productId)}`));
showMessage(message, "");
renderProduct(product);
} catch (error) {
showMessage(message, "");
if (error.status === 404) return renderNotFound();
showMessage(message, error.message, "error");
}
}
// =====================================================================
// S3 · Add to cart (Wael fills this in)
// =====================================================================
function renderAddToCart(product, container) {
// TODO (S3 · Wael): quantity (1 … stock) + "Add to cart" button inside container
}
loadProduct();