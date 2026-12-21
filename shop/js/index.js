// MODULE S1 · Catalogue  ·  Owner: Suhayb
// Shop home: departments, sub-categories, search (by the start of each word), brand,
// sort, price range and pagination.
// Endpoints: GET /categories ·
//   GET /products?search=&category=&sort=&min_price=&max_price=&page=&per_page=
const PER_PAGE = 12;
const state = {
  q: getParam("q") || "",
  dept: getParam("dept") || "",
  category: getParam("category") || "",
  brand: "",
  sort: "newest",
  min: "",
  max: "",
  page: 1,
};
const grid = $("#products");
const status = $("#status");
const pager = $("#pagination");
const suggestions = $("#search-suggestions");
let categories = [];
let allProducts = []; // loaded once: brands, deals and counts
let lastRequest = 0;
const categoryById = (id) => categories.find((c) => String(c.id) === String(id));
const departmentByKey = (key) => DEPARTMENTS.find((d) => d.key === key);
const categoriesOf = (dept) => categories.filter((c) => departmentOf(c.name).key === dept);
const countOf = (cats) => cats.reduce((n, c) => n + Number(c.products_count ?? 0), 0);
// =====================================================================
//  Departments, sub-categories and the category <select>
// =====================================================================
function renderDepartments() {
  const visible = [...DEPARTMENTS, departmentOf("")].filter((d) => categoriesOf(d.key).length);
  $("#department-tiles").replaceChildren(
    ...visible.map((d) =>
      el(
        "button",
        {
          type: "button",
          className: "department-tile",
          "aria-pressed": String(state.dept === d.key),
          onclick: () => selectDepartment(state.dept === d.key && !state.category ? "" : d.key),
        },
        [
          el("img", { src: `../assets/images/categories/${d.picture}.svg`, alt: "" }),
          el("span", { className: "department-tile__body" }, [
            el("span", { className: "department-tile__name", text: d.name }),
            el("span", {
              className: "department-tile__count",
              text: `${countOf(categoriesOf(d.key))} products`,
            }),
          ]),
        ],
      ),
    ),
  );
}
function renderSubcategories() {
  const box = $("#subcategory-chips");
  const dept = departmentByKey(state.dept) ?? (state.dept === "more" ? departmentOf("") : null);
  if (!dept) {
    box.hidden = true;
    return;
  }
  const chip = (label, id, count) =>
    el(
      "button",
      {
        type: "button",
        className: "chip",
        "aria-pressed": String(state.category === id),
        onclick: () => selectCategory(id),
      },
      [label, el("span", { className: "chip__count", text: String(count) })],
    );
  const cats = categoriesOf(dept.key);
  box.replaceChildren(
    chip(`All ${dept.name}`, "", countOf(cats)),
    ...cats.map((c) => chip(c.name, String(c.id), c.products_count ?? 0)),
  );
  box.hidden = false;
}
function fillCategorySelect() {
  const select = $("#category");
  const groups = [...DEPARTMENTS, departmentOf("")]
    .map((d) => ({ d, cats: categoriesOf(d.key) }))
    .filter((g) => g.cats.length)
    .map(({ d, cats }) =>
      el(
        "optgroup",
        { label: d.name },
        cats.map((c) => el("option", { value: String(c.id), text: c.name })),
      ),
    );
  select.replaceChildren(el("option", { value: "", text: "All categories" }), ...groups);
  select.value = state.category;
}
function fillBrandSelect() {
  const pool = allProducts.filter(
    (p) =>
      (!state.category || String(p.category_id ?? p.category?.id) === state.category) &&
      (!state.dept || state.category || departmentOf(p.category?.name).key === state.dept),
  );
  const brands = [...new Set(pool.map(brandOf))].sort((a, b) => a.localeCompare(b));
  if (state.brand && !brands.includes(state.brand)) state.brand = "";
  $("#brand").replaceChildren(
    el("option", { value: "", text: "All brands" }),
    ...brands.map((b) => el("option", { value: b, text: b })),
  );
  $("#brand").value = state.brand;
}
function renderHeading() {
  const dept = departmentByKey(state.dept);
  const cat = categoryById(state.category);
  const crumbs = $("#breadcrumb");
  crumbs.replaceChildren();
  if (dept || cat) {
    crumbs.append(
      el("a", {
        href: "index.html#catalogue",
        text: "All products",
        onclick: (e) => {
          e.preventDefault();
          selectDepartment("");
        },
      }),
    );
    if (dept)
      crumbs.append(
        " › ",
        cat
          ? el("a", {
              href: `index.html?dept=${dept.key}#catalogue`,
              text: dept.name,
              onclick: (e) => {
                e.preventDefault();
                selectCategory("");
              },
            })
          : dept.name,
      );
    if (cat) crumbs.append(" › ", cat.name);
  }
  $("#products-title").textContent = state.q
    ? `Results for “${state.q}”`
    : (cat?.name ?? dept?.name ?? "All products");
}
function selectDepartment(key) {
  state.dept = key;
  state.category = "";
  state.page = 1;
  refreshFilters();
  $("#catalogue").scrollIntoView({ behavior: "smooth", block: "start" });
}
function selectCategory(id) {
  state.category = id;
  if (id) state.dept = departmentOf(categoryById(id)?.name).key;
  state.page = 1;
  refreshFilters();
}
function refreshFilters() {
  $("#category").value = state.category;
  renderDepartments();
  renderSubcategories();
  fillBrandSelect();
  renderHeading();
  syncUrl();
  loadProducts();
}
function syncUrl() {
  const params = new URLSearchParams();
  if (state.dept) params.set("dept", state.dept);
  if (state.category) params.set("category", state.category);
  if (state.q) params.set("q", state.q);
  history.replaceState(
    null,
    "",
    `${location.pathname}${params.toString() ? `?${params}` : ""}${location.hash}`,
  );
}
// =====================================================================
//  Products
//  Simple browsing uses the API's own paging. Search by word start, brand
//  and a whole department need the full list, so we filter and page here.
// =====================================================================
function apiParams() {
  const params = new URLSearchParams({ sort: state.sort });
  if (state.category) params.set("category", state.category);
  if (state.min !== "") params.set("min_price", state.min);
  if (state.max !== "") params.set("max_price", state.max);
  return params;
}
function priceIsValid() {
  const error = $("#price-error");
  const bad = state.min !== "" && state.max !== "" && Number(state.min) > Number(state.max);
  error.textContent = bad ? "Min price can't be more than max price." : "";
  error.hidden = !bad;
  return !bad;
}
async function loadProducts() {
  if (!priceIsValid()) return;
  const requestId = ++lastRequest; // ignore old answers if the user typed again
  const localMode = Boolean(state.q || state.brand || (state.dept && !state.category));
  showMessage(status, "Loading products…", "info");
  grid.setAttribute("aria-busy", "true");
  try {
    let products;
    let pageInfo;
    if (!localMode) {
      const params = apiParams();
      params.set("page", state.page);
      params.set("per_page", PER_PAGE);
      const res = await api(`/products?${params}`);
      products = listFrom(res);
      pageInfo = res;
    } else {
      const params = apiParams();
      // The API narrows the list with the first word, then we check every word.
      if (state.q) params.set("search", searchTerms(state.q)[0]);
      let list = await fetchAll(`/products?${params}`);
      if (state.q) list = list.filter((p) => matchesWordStart(p, state.q));
      if (state.brand) list = list.filter((p) => brandOf(p) === state.brand);
      if (state.dept && !state.category)
        list = list.filter((p) => departmentOf(p.category?.name).key === state.dept);
      const last = Math.max(1, Math.ceil(list.length / PER_PAGE));
      state.page = Math.min(state.page, last);
      products = list.slice((state.page - 1) * PER_PAGE, state.page * PER_PAGE);
      pageInfo = { current_page: state.page, last_page: last, total: list.length, all: list };
    }
    if (requestId !== lastRequest) return;
    grid.replaceChildren(...products.map((p) => productCard(p, state.q)));
    const total = pageInfo.total ?? products.length;
    $("#result-count").textContent = `${total} product${total === 1 ? "" : "s"}`;
    if (products.length) showMessage(status, "");
    else
      showMessage(
        status,
        "No products found. Try another word, category, brand or price.",
        "info",
      );
    renderSuggestions(pageInfo.all ?? products);
    renderPagination(pager, pageInfo, (page) => {
      state.page = page;
      loadProducts();
      $("#catalogue").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  } catch (error) {
    if (requestId !== lastRequest) return;
    grid.replaceChildren();
    pager.replaceChildren();
    $("#result-count").textContent = "";
    showMessage(
      status,
      error.status === 0
        ? "Cannot reach the shop server. It may be waking up, try again in a minute."
        : error.message,
      "error",
    );
  } finally {
    if (requestId === lastRequest) grid.removeAttribute("aria-busy");
  }
}
// =====================================================================
//  Search suggestions (under the search box)
// =====================================================================
function renderSuggestions(list) {
  const input = $("#search");
  if (!state.q || document.activeElement !== input) {
    closeSuggestions();
    return;
  }
  const top = list.slice(0, 6);
  if (!top.length) {
    closeSuggestions();
    return;
  }
  suggestions.replaceChildren(
    ...top.map((p) => {
      const label = el("span", { className: "suggestion__name" });
      highlightName(label, p.name, state.q);
      return el(
        "li",
        { role: "option" },
        el(
          "a",
          { href: `product.html?id=${encodeURIComponent(p.id)}`, className: "suggestion" },
          [
            label,
            el("span", {
              className: "suggestion__meta",
              text: `${p.category?.name ?? ""} · ${formatPrice(p.price)}`,
            }),
          ],
        ),
      );
    }),
  );
  suggestions.hidden = false;
  input.setAttribute("aria-expanded", "true");
}
function closeSuggestions() {
  suggestions.hidden = true;
  $("#search").setAttribute("aria-expanded", "false");
}
$("#search").addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown" && !suggestions.hidden) {
    e.preventDefault();
    $("a", suggestions)?.focus();
  }
  if (e.key === "Escape") closeSuggestions();
});
suggestions.addEventListener("keydown", (e) => {
  const links = $$("a", suggestions);
  const i = links.indexOf(document.activeElement);
  if (e.key === "ArrowDown") {
    e.preventDefault();
    links[Math.min(i + 1, links.length - 1)]?.focus();
  }
  if (e.key === "ArrowUp") {
    e.preventDefault();
    (i <= 0 ? $("#search") : links[i - 1]).focus();
  }
  if (e.key === "Escape") {
    closeSuggestions();
    $("#search").focus();
  }
});
document.addEventListener("click", (e) => {
  if (!e.target.closest(".search-box")) closeSuggestions();
});
// =====================================================================
//  Deals: products that have an old price
// =====================================================================
function renderDeals() {
  const deals = allProducts
    .filter((p) => discountOf(p) && Number(p.stock) > 0)
    .sort((a, b) => discountOf(b).percent - discountOf(a).percent)
    .slice(0, 4);
  $("#deals").hidden = !deals.length;
  $("#deals-row").replaceChildren(...deals.map((p) => productCard(p)));
}
// =====================================================================
//  Filter events
// =====================================================================
const reload = () => {
  state.page = 1;
  syncUrl();
  renderHeading();
  loadProducts();
};
$("#filters").addEventListener("submit", (e) => e.preventDefault());
$("#search").addEventListener(
  "input",
  debounce((e) => {
    state.q = e.target.value.trim();
    reload();
  }, 300),
);
$("#category").addEventListener("change", (e) => selectCategory(e.target.value));
$("#brand").addEventListener("change", (e) => {
  state.brand = e.target.value;
  reload();
});
$("#sort").addEventListener("change", (e) => {
  state.sort = e.target.value;
  reload();
});
function setPrice(min, max) {
  state.min = min;
  state.max = max;
  $("#min-price").value = min;
  $("#max-price").value = max;
  $$(".price-chips .chip").forEach((c) =>
    c.setAttribute("aria-pressed", String(c.dataset.min === min && c.dataset.max === max)),
  );
  reload();
}
$$(".price-chips .chip").forEach((chip) => {
  chip.setAttribute("aria-pressed", "false");
  chip.addEventListener("click", () =>
    chip.getAttribute("aria-pressed") === "true"
      ? setPrice("", "")
      : setPrice(chip.dataset.min, chip.dataset.max),
  );
});
$("#min-price").addEventListener(
  "input",
  debounce((e) => setPrice(e.target.value, state.max), 500),
);
$("#max-price").addEventListener(
  "input",
  debounce((e) => setPrice(state.min, e.target.value), 500),
);
$("#clear-filters").addEventListener("click", () => {
  Object.assign(state, { q: "", dept: "", category: "", brand: "", sort: "newest", page: 1 });
  $("#search").value = "";
  $("#sort").value = "newest";
  setPrice("", "");
  refreshFilters();
});
// =====================================================================
//  Start
// =====================================================================
async function init() {
  $("#search").value = state.q;
  try {
    categories = listFrom(await api("/categories"));
  } catch (error) {
    showMessage(status, `Could not load categories: ${error.message}`, "error");
  }
  if (state.category && !state.dept)
    state.dept = departmentOf(categoryById(state.category)?.name).key;
  fillCategorySelect();
  renderDepartments();
  renderSubcategories();
  renderHeading();
  loadProducts();
try {
allProducts = await fetchAll("/products?sort=newest");
fillBrandSelect();
renderDeals();
} catch {
/* brands and deals are extras: the page still works */
}
}
init();