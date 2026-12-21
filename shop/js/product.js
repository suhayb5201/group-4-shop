// MODULE S1 · Catalogue (display)  ·  Owner: Suhayb
// MODULE S3 · Cart (Add to cart)   ·  Owner: Mouen
// Product page.  Endpoints: GET /products/{id} · GET /products?category= (S1) · POST /cart (S3)
// =====================================================================
//  S1 · Show the product
// =====================================================================
const productId = getParam("id");
const message = $("#message");
const HIGHLIGHT_KEYS = [
  "Processor",
  "CPU",
  "GPU",
  "RAM",
  "Storage",
  "Size",
  "Rear Camera",
  "Battery Capacity",
  "Battery Life",
  "Resolution",
  "Refresh Rate",
  "Memory",
  "Capacity",
  "Noise Cancelling",
  "Max Output",
  "Cores / Threads",
];
function renderBreadcrumb(p) {
  const crumbs = $("#breadcrumb");
  crumbs.replaceChildren(el("a", { href: "index.html", text: "Shop" }));
  if (p.category) {
    const dept = departmentOf(p.category.name);
    if (dept.key !== "more")
      crumbs.append(
        " › ",
        el("a", { href: `index.html?dept=${dept.key}#catalogue`, text: dept.name }),
      );
    crumbs.append(
      " › ",
      el("a", {
        href: `index.html?category=${encodeURIComponent(p.category.id)}#catalogue`,
        text: p.category.name,
      }),
    );
  }
  crumbs.append(" › ", el("span", { "aria-current": "page", text: p.name }));
}
function renderProduct(p) {
  const details = parseDetails(p.description);
  document.title = `${p.name} · Voltix`;
  renderBreadcrumb(p);
  setProductImage($("#product-image"), p);
  $("#product-brand").textContent = brandOf(p);
  $("#product-name").textContent = p.name;
  const category = $("#product-category");
  category.textContent = p.category?.name ?? "Uncategorised";
  category.href = p.category
    ? `index.html?category=${encodeURIComponent(p.category.id)}#catalogue`
    : "index.html";
  // Price + old price + discount
  $("#product-price").textContent = formatPrice(p.price);
  const deal = discountOf(p);
  $("#product-was").hidden = !deal;
  $("#product-save").hidden = !deal;
  if (deal) {
    $("#product-was").textContent = formatPrice(deal.was);
    $("#product-save").textContent = `Save ${deal.percent}%`;
  }
  // Stock
  const stock = Number(p.stock) || 0;
  const stockEl = $("#product-stock");
  stockEl.replaceChildren();
  if (stock <= 0) {
    stockEl.className = "stock stock--out";
    stockEl.append(el("span", { className: "badge badge--out", text: "Out of stock" }));
  } else if (stock < 5) {
    stockEl.className = "stock stock--low";
    stockEl.textContent = `Only ${stock} left in stock`;
  } else {
    stockEl.className = "stock stock--in";
    stockEl.textContent = `In stock (${stock} available)`;
  }
  // Summary + up to 5 key specs
  $("#product-summary").textContent = details.summary || "No description yet.";
  const highlights = [];
  for (const key of HIGHLIGHT_KEYS) {
    const value = specValue(details, key);
    if (value && highlights.length < 5 && !highlights.some(([k]) => k === key))
      highlights.push([key, value]);
  }
  $("#product-highlights").replaceChildren(
    ...highlights.map(([k, v]) =>
      el("li", {}, [
        el("span", { className: "highlights__key", text: k }),
        el("span", { text: v }),
      ]),
    ),
  );
  const warranty = specValue(details, "Warranty");
  $("#perk-warranty").textContent = warranty ? `Warranty: ${warranty}` : "Official warranty";
  renderSpecs(details);
  $("#product").hidden = false;
}
// ---------- Full specifications: a two-column table per group ----------
function renderSpecs(details) {
  const toggle = $("#toggle-specs");
  if (!details.groups.length) {
    toggle.hidden = true;
    return;
  }
  $("#specs-groups").replaceChildren(
    ...details.groups.map((g) =>
      el("section", { className: "specs__group" }, [
        el("h3", { text: g.title }),
        el("table", { className: "specs__table" }, [
          el("caption", { className: "sr-only", text: g.title }),
          el(
            "thead",
            { className: "sr-only" },
            el("tr", {}, [
              el("th", { scope: "col", text: "Specification" }),
              el("th", { scope: "col", text: "Details" }),
            ]),
          ),
          el(
            "tbody",
            {},
            g.rows.map(([k, v]) =>
              el("tr", {}, [el("th", { scope: "row", text: k }), el("td", { text: v })]),
            ),
          ),
        ]),
      ]),
    ),
  );
}
$("#toggle-specs").addEventListener("click", (e) => {
  const specs = $("#specs");
  const open = specs.hidden;
  specs.hidden = !open;
  e.currentTarget.setAttribute("aria-expanded", String(open));
  e.currentTarget.textContent = open ? "Hide specifications" : "Show full specifications";
  if (open) specs.scrollIntoView({ behavior: "smooth", block: "start" });
});
// ---------- More products from the same category ----------
async function loadRelated(p) {
  if (!p.category) return;
  try {
    const res = await api(
      `/products?category=${encodeURIComponent(p.category.id)}&per_page=5&sort=newest`,
    );
    const others = listFrom(res)
      .filter((x) => x.id !== p.id)
      .slice(0, 4);
    if (!others.length) return;
    $("#related-title").textContent = `More in ${p.category.name}`;
    $("#related-row").replaceChildren(...others.map((x) => productCard(x)));
    $("#related").hidden = false;
  } catch {
    /* optional section */
  }
}
async function loadProduct() {
  if (!productId) {
    showMessage(message, "Product not found.", "error");
    return;
  }
  showMessage(message, "Loading…", "info");
  try {
    const product = unwrap(await api(`/products/${encodeURIComponent(productId)}`));
    renderProduct(product);
    showMessage(message, "");
    loadRelated(product);
  } catch (error) {
    document.title = "Product not found · Voltix";
    showMessage(message, error.status === 404 ? "Product not found." : error.message, "error");
  }
}
// =====================================================================
//  S3 · Add to cart: Mouen adds this part (until then the button does nothing)
// =====================================================================
$("#add-to-cart").addEventListener("submit", (event) => event.preventDefault());
loadProduct();