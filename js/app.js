/* Sallatly storefront */
(function () {
  const api = window.SallatlyAPI;
  const C = api.catalog;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) =>
    Array.from((root || document).querySelectorAll(sel));
  const esc = (s) =>
    String(s == null ? "" : s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  /* riyals after the amount, Western digits: the convention on Saudi retail sites */
  const money = (n) => Number(n).toFixed(2) + " ر.س";
  const num = (n) => new Intl.NumberFormat("en-US").format(n);
  /* keep Latin words, codes and numbers from flipping an Arabic sentence */
  const bidi = (s) =>
    esc(s).replace(/[A-Za-z][A-Za-z0-9._%-]*/g, "<bdi>$&</bdi>");
  const dateAr = (iso) =>
    new Date(iso).toLocaleDateString("ar-SA-u-nu-latn", {
      calendar: "gregory",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  const ic = (name, cls) =>
    `<svg class="${cls || ""}"><use href="#i-${name}"/></svg>`;

  const state = {
    site: null,
    categories: [],
    products: [],
    allProducts: [],
    branches: [],
    offers: [],
    reviews: [],
    cart: [],
    sort: "default",
    query: "",
    visible: 8,
    step: 8,
  };

  /* ---------- boot ---------- */
  async function boot() {
    state.cart = api.cart.read();
    paintCartCount();
    paintFavoritesCount();
    await loadData();
    renderAll();
    wireEvents();
    renderAccount();
    /* the admin panel edits the same content store from another tab */
    api.onContentChange(async () => {
      await loadData();
      renderAll();
      toast("تم تحديث بيانات المتجر");
    });
  }

  async function loadData() {
    const [site, categories, products, branches, offers, reviews] =
      await Promise.all([
        api.getSite(),
        api.listCategories(),
        api.listProducts({}),
        api.listBranches(),
        api.listOffers(),
        api.listReviews(),
      ]);
    state.site = site;
    state.categories = categories;
    state.allProducts = products;
    state.branches = branches;
    state.offers = offers;
    state.reviews = reviews;
  }

  function renderAll() {
    renderChrome();
    renderCategories();
    applyFilter();
    renderOffers();
    renderBranches();
    renderReviews();
    renderFooterCats();
  }

  function renderChrome() {
    const s = state.site;
    $("#topPhone").textContent = s.phone;
    $("#topEmail").textContent = s.email;
    $("#infoPhone").textContent = s.phone;
    $("#infoWhats").textContent = s.whatsapp;
    $("#infoEmail").textContent = s.email;
    $("#infoHours").textContent = s.hours;
    $("#fPhone").textContent = s.phone;
    $("#fEmail").textContent = s.email;
    $("#fHours").textContent = s.hours;
    $("#navLinks").innerHTML = s.nav
      .map(
        (n, i) =>
          `<a href="${n.href}" class="${i === 0 ? "active" : ""}">${esc(n.labelAr)}</a>`,
      )
      .join("");
    const promo = $("#promoFree");
    if (promo) promo.textContent = s.freeDeliveryOver;
    const branchCount = $("#topBranches");
    if (branchCount) branchCount.textContent = state.branches.length;
    const citySelect = $("#citySelect");
    if (citySelect)
      citySelect.innerHTML = s.cities
        .map((c) => `<option>${esc(c)}</option>`)
        .join("");
  }

  function renderCategories() {
    $("#catTrack").innerHTML = state.categories
      .map(
        (c) => `
      <a class="cat-card" href="#products" data-cat="${esc(c.slug)}" style="background:linear-gradient(160deg,${c.color},${c.colorEnd || c.color})">
        <span class="cat-count">${c.productCount || 0} منتج</span>
        <h3>${esc(c.nameAr)}</h3>
        <p>${esc(c.taglineAr)}</p>
        <img src="${c.image}" alt="${esc(c.nameAr)}" loading="lazy" />
      </a>`,
      )
      .join("");
  }

  function productCard(p) {
    const fav = api.favorites.read().includes(p.slug);
    const off = p.discountPercent || 0;
    return `
      <article class="card" data-slug="${esc(p.slug)}">
        <div class="card-media" data-open="${esc(p.slug)}">
          ${p.badge ? `<span class="badge ${p.badgeTone || "orange"}">${esc(p.badge)}</span>` : ""}
          ${off ? `<span class="badge-off">خصم ${off}%</span>` : ""}
          <img src="${p.image}" alt="${esc(p.nameAr)}" loading="lazy" />
          <button class="fav-btn ${fav ? "on" : ""}" data-fav="${esc(p.slug)}" type="button" aria-label="أضف للمفضلة">${ic("heart")}</button>
        </div>
        <div class="card-body">
          <h3 class="card-title" data-open="${esc(p.slug)}">${esc(p.nameAr)}</h3>
          <p class="card-desc" dir="ltr">${esc(p.nameEn)}</p>
          <div class="rating">${ic("star")} <b>${p.rating}</b> <span>(${num(p.ratingCount)})</span> · ${esc(p.unit)}</div>
          <div class="price-row">
            <div class="price">
              <span class="now">${money(p.price)}</span>
              ${p.oldPrice ? `<span class="was">${money(p.oldPrice)}</span>` : ""}
            </div>
            <button class="add-btn" data-add="${esc(p.slug)}" type="button" aria-label="أضف إلى السلة">${ic("plus")}</button>
          </div>
          <div class="stock">
            <div class="stock-bar"><i style="width:${p.stockPercent || 0}%"></i></div>
            <div class="stock-label"><span>كمية محدودة متبقية</span><b>${p.stockLeft} من ${p.stockTotal}</b></div>
          </div>
        </div>
      </article>`;
  }

  function renderProducts() {
    const list = state.products.slice(0, state.visible);
    const grid = $("#productGrid");
    grid.innerHTML = list.length
      ? list.map(productCard).join("")
      : `<div class="empty" style="grid-column:1/-1">${ic("search")}<strong>لا توجد منتجات مطابقة</strong><p>جرّب كلمة بحث أخرى أو تصفح كل الفئات.</p></div>`;
    $("#loadMoreBtn").style.display =
      state.products.length > state.visible ? "" : "none";
  }

  function renderOffers() {
    $("#offerGrid").innerHTML = state.offers
      .map(
        (o) => `
      <div class="offer ${o.tone === "cream" ? "cream" : "green"}">
        <div class="offer-copy">
          <h3>${bidi(o.titleAr)}</h3>
          <p>${bidi(o.subtitleAr)}</p>
          <a class="btn ${o.tone === "cream" ? "" : "btn-primary"}" href="${o.href}">${esc(o.ctaAr)}</a>
        </div>
        <img src="${o.image}" alt="${esc(o.titleAr)}" />
      </div>`,
      )
      .join("");
  }

  function renderBranches() {
    $("#branchGrid").innerHTML = state.branches
      .map(
        (b) => `
      <article class="branch">
        <div class="branch-img"><img src="${b.image}" alt="${esc(b.nameAr)}" /></div>
        <div class="branch-body">
          <div class="branch-head"><h3>${esc(b.nameAr)}</h3><span class="branch-city">${esc(b.city)}</span></div>
          <p>${esc(b.addressAr)}</p>
          <div class="branch-meta">
            <span>${ic("phone")} <span class="num">${esc(b.phone)}</span></span>
            <span>${ic("clock")} ${esc(b.hours)}</span>
            <span>${ic("truck")} ${b.deliveryMinutes} دقيقة</span>
          </div>
        </div>
      </article>`,
      )
      .join("");
  }

  function renderReviews() {
    $("#reviewGrid").innerHTML = state.reviews
      .map(
        (r) => `
      <article class="review">
        <div class="stars">${Array.from({ length: 5 }, (_, i) => `<svg style="opacity:${i < r.rating ? 1 : 0.25}"><use href="#i-star"/></svg>`).join("")}</div>
        <p>${esc(r.textAr)}</p>
        <div class="review-who">
          <img class="avatar-photo" src="${esc(r.avatar || 'img/reviews/review-1.jpg')}" alt="${esc(r.name)}" width="38" height="38" />
          <span><strong>${esc(r.name)}</strong><small>${esc(r.city)} · ${esc(r.dateAr)}</small></span>
        </div>
      </article>`,
      )
      .join("");
  }

  function renderFooterCats() {
    $("#footerCats").innerHTML = state.categories
      .slice(0, 6)
      .map(
        (c) =>
          `<li><a href="#products" data-cat="${esc(c.slug)}">${esc(c.nameAr)}</a></li>`,
      )
      .join("");
  }

  /* ---------- cart ---------- */
  const productBySlug = (slug) =>
    state.allProducts.find((p) => p.slug === slug);

  function paintCartCount() {
    const total = state.cart.reduce((n, i) => n + i.qty, 0);
    const el = $("#cartCount");
    el.textContent = total;
    el.hidden = total === 0;
  }
  function paintFavoritesCount() {
    const list = api.favorites.read();
    const el = $("#favCount");
    el.textContent = list.length;
    el.hidden = list.length === 0;
  }

  function cartTotals() {
    const subtotal = state.cart.reduce((sum, i) => {
      const p = productBySlug(i.slug);
      return sum + (p ? p.price * i.qty : 0);
    }, 0);
    const fee =
      subtotal >= state.site.freeDeliveryOver || subtotal === 0
        ? 0
        : state.site.deliveryFee;
    return {
      subtotal: Math.round(subtotal * 100) / 100,
      fee,
      total: Math.round((subtotal + fee) * 100) / 100,
    };
  }

  function renderCart() {
    const body = $("#drawerBody");
    const foot = $("#drawerFoot");
    $("#drawerTitle").textContent = "سلة التسوق";
    if (!state.cart.length) {
      body.innerHTML = `<div class="empty">${ic("bag")}<strong>سلتك فارغة</strong><p>أضف منتجات من الأقسام وابدأ التسوق.</p></div>`;
      foot.innerHTML = `<a href="#products" class="btn btn-green btn-block" id="emptyShop">تصفح المنتجات</a>`;
      $("#emptyShop").addEventListener("click", closeDrawer);
      return;
    }
    const t = cartTotals();
    body.innerHTML = state.cart
      .map((item) => {
        const p = productBySlug(item.slug);
        if (!p) return "";
        return `
        <div class="cart-line">
          <img src="${p.image}" alt="${esc(p.nameAr)}" />
          <div class="info">
            <h4>${esc(p.nameAr)}</h4>
            <span class="unit">${esc(p.unit)} · ${money(p.price)}</span>
            <div class="line-foot">
              <div class="qty">
                <button data-dec="${esc(p.slug)}" type="button">−</button>
                <span>${item.qty}</span>
                <button data-inc="${esc(p.slug)}" type="button">+</button>
              </div>
              <span class="line-price">${money(p.price * item.qty)}</span>
            </div>
          </div>
        </div>`;
      })
      .join("");
    const remaining = state.site.freeDeliveryOver - t.subtotal;
    foot.innerHTML = `
      ${remaining > 0 ? `<div class="free-hint">${ic("truck")} أضف ${money(remaining)} للحصول على توصيل مجاني</div>` : `<div class="free-hint">${ic("check")} تأهلت للتوصيل المجاني</div>`}
      <div class="sum-row"><span>المجموع الفرعي</span><span>${money(t.subtotal)}</span></div>
      <div class="sum-row"><span>التوصيل</span><span>${t.fee ? money(t.fee) : "مجاني"}</span></div>
      <div class="sum-row total"><span>الإجمالي</span><b>${money(t.total)}</b></div>
      <button class="btn btn-primary btn-block" id="goCheckout" type="button" style="margin-top:12px">إتمام الطلب</button>`;
    $("#goCheckout").addEventListener("click", renderCheckout);
  }

  function renderCheckout() {
    const t = cartTotals();
    const session = api.session();
    const user = session && session.user;
    $("#drawerTitle").textContent = "إتمام الطلب";
    $("#drawerBody").innerHTML = `
      <form class="checkout" id="checkoutForm">
        <div class="alert" id="checkoutAlert"></div>
        <div class="field"><label for="cName">الاسم</label><input id="cName" required value="${user ? esc(user.name) : ""}" placeholder="الاسم الكامل" /></div>
        <div class="field"><label for="cPhone">رقم الجوال</label><input id="cPhone" required inputmode="tel" value="${user ? esc(user.phone || "") : ""}" placeholder="05X XXX XXXX" /></div>
        <div class="field-row">
          <div class="field"><label for="cCity">المدينة</label><select id="cCity" name="city">${state.site.cities.map((c) => `<option>${esc(c)}</option>`).join("")}</select></div>
          <div class="field"><label for="cBranch">أقرب فرع</label><select id="cBranch">${state.branches.map((b) => `<option value="${esc(b.slug)}">${esc(b.nameAr)}</option>`).join("")}</select></div>
        </div>
        <div class="field"><label for="cAddress">العنوان التفصيلي</label><input id="cAddress" required placeholder="الحي، الشارع، رقم المبنى" /></div>
        <div class="field"><label for="cNotes">ملاحظات على الطلب (اختياري)</label><input id="cNotes" placeholder="مثال: اتصل عند الوصول" /></div>
        <label style="font-size:12.5px;font-weight:800;color:#33463D;display:block;margin-bottom:6px">طريقة الدفع</label>
        <div class="pay-opts">
          <label class="pay-opt"><input type="radio" name="pay" value="cod" checked /><span>${ic("cash")} عند الاستلام</span></label>
          <label class="pay-opt"><input type="radio" name="pay" value="card" /><span>${ic("card")} بطاقة مدى</span></label>
        </div>
      </form>`;
    $("#drawerFoot").innerHTML = `
      <div class="sum-row"><span>المجموع الفرعي</span><span>${money(t.subtotal)}</span></div>
      <div class="sum-row"><span>التوصيل</span><span>${t.fee ? money(t.fee) : "مجاني"}</span></div>
      <div class="sum-row total"><span>الإجمالي</span><b>${money(t.total)}</b></div>
      <button class="btn btn-primary btn-block" id="placeOrder" type="button" style="margin-top:10px">تأكيد الطلب</button>
      <button class="btn btn-sm btn-block" id="backToCart" type="button" style="margin-top:8px;background:var(--cream-2)">رجوع إلى السلة</button>`;
    $("#backToCart").addEventListener("click", renderCart);
    $("#placeOrder").addEventListener("click", placeOrder);
  }

  async function placeOrder() {
    const alert = $("#checkoutAlert");
    const btn = $("#placeOrder");
    const payload = {
      customer: {
        name: $("#cName").value.trim(),
        phone: $("#cPhone").value.trim(),
        email:
          api.session() && api.session().user ? api.session().user.email : "",
        city: $("#cCity").value,
        address: $("#cAddress").value.trim(),
        branchSlug: $("#cBranch").value,
        notes: $("#cNotes").value.trim(),
      },
      items: state.cart.map((i) => ({ slug: i.slug, qty: i.qty })),
      paymentMethod: ($('input[name="pay"]:checked') || {}).value || "cod",
    };
    btn.disabled = true;
    btn.textContent = "جارٍ تأكيد الطلب...";
    try {
      const { order } = await api.createOrder(payload);
      state.cart = [];
      api.cart.clear();
      paintCartCount();
      const branch =
        state.branches.find((b) => b.slug === order.customer.branchSlug) ||
        state.branches[0] ||
        {};
      const branchName = branch.nameAr || "أقرب فرع";
      const branchMinutes = branch.deliveryMinutes || 30;
      $("#drawerTitle").textContent = "تم الطلب";
      $("#drawerBody").innerHTML = `
        <div class="success">
          <div class="tick">${ic("check")}</div>
          <h3>تم استلام طلبك بنجاح</h3>
          <p>سنبدأ بتجهيز طلبك من ${esc(branchName)} ويصلك خلال ${branchMinutes} دقيقة.</p>
          <span class="order-no">${esc(order.orderNumber)}</span>
          <p style="margin-top:10px">الإجمالي ${money(order.total)} · ${order.paymentMethod === "card" ? "بطاقة مدى" : "الدفع عند الاستلام"}</p>
          <p style="margin-top:6px;font-size:11.5px">رقم الطلب محفوظ في لوحة الإدارة ويمكن تتبعه من هناك.</p>
        </div>`;
      $("#drawerFoot").innerHTML =
        `<button class="btn btn-green btn-block" id="keepShopping" type="button">متابعة التسوق</button>`;
      $("#keepShopping").addEventListener("click", closeDrawer);
      toast("تم إرسال طلبك إلى الفرع");
    } catch (err) {
      alert.textContent = err.message || "تعذّر إتمام الطلب";
      alert.classList.add("show");
      btn.disabled = false;
      btn.textContent = "تأكيد الطلب";
    }
  }

  /* ---------- product modal ---------- */
  async function openProduct(slug) {
    const p = await api.getProduct(slug);
    const off = p.discountPercent || 0;
    $("#productModalBody").innerHTML = `
      <div class="pm-media">
        <img src="${p.image}" alt="${esc(p.nameAr)}" />
      </div>
      <div class="pm-body">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
          <div>
            <h3>${esc(p.nameAr)}</h3>
            <div class="pm-en" dir="ltr">${esc(p.nameEn)}</div>
          </div>
          <button class="modal-close" data-close="productModal" type="button">${ic("close")}</button>
        </div>
        <div class="rating" style="margin-top:10px">${ic("star")} <b>${p.rating}</b> <span>(${num(p.ratingCount)} تقييم)</span> · <span>${esc(p.unit)}</span>${off ? ` · <span style="color:#B41224;font-weight:800">خصم ${off}%</span>` : ""}</div>
        <p class="pm-desc">${esc(p.descriptionAr)}</p>
        <div class="stock" style="margin-top:0">
          <div class="stock-bar"><i style="width:${p.stockPercent || 0}%"></i></div>
          <div class="stock-label"><span>كمية محدودة متبقية</span><b>${p.stockLeft} من ${p.stockTotal}</b></div>
        </div>
        <div class="pm-price"><span class="now">${money(p.price)}</span>${p.oldPrice ? `<span class="was">${money(p.oldPrice)}</span>` : ""}</div>
        <div class="pm-actions">
          <div class="qty" style="padding:4px">
            <button type="button" id="pmDec">−</button><span id="pmQty">1</span><button type="button" id="pmInc">+</button>
          </div>
          <button class="btn btn-primary" style="flex:1;height:46px" id="pmAdd" type="button">أضف إلى السلة</button>
        </div>
      </div>`;
    openModal("productModal");
    let qty = 1;
    $("#pmInc").addEventListener("click", () => {
      qty = Math.min(20, qty + 1);
      $("#pmQty").textContent = qty;
    });
    $("#pmDec").addEventListener("click", () => {
      qty = Math.max(1, qty - 1);
      $("#pmQty").textContent = qty;
    });
    $("#pmAdd").addEventListener("click", () => {
      state.cart = api.cart.add(slug, qty);
      paintCartCount();
      closeModal("productModal");
      toast("أُضيف إلى السلة");
      if ($("#cartDrawer").classList.contains("open")) renderCart();
    });
  }

  /* ---------- modals / drawer ---------- */
  function openModal(id) {
    $("#" + id).classList.add("open");
    $("#scrim").classList.add("open");
    document.body.style.overflow = "hidden";
  }
  function closeModal(id) {
    $("#" + id).classList.remove("open");
    if (
      !$$(".modal.open").length &&
      !$("#cartDrawer").classList.contains("open")
    ) {
      $("#scrim").classList.remove("open");
      document.body.style.overflow = "";
    }
  }
  function openDrawer() {
    renderCart();
    $("#cartDrawer").classList.add("open");
    $("#scrim").classList.add("open");
    document.body.style.overflow = "hidden";
  }
  function closeDrawer() {
    $("#cartDrawer").classList.remove("open");
    $("#scrim").classList.remove("open");
    document.body.style.overflow = "";
  }

  let toastTimer;
  function toast(text) {
    $("#toastText").textContent = text;
    $("#toast").classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $("#toast").classList.remove("show"), 2600);
  }

  /* ---------- account ---------- */
  function renderAccount() {
    const session = api.session();
    const user = session && session.user;
    $("#loginLabel").textContent = user
      ? user.name.split(" ")[0]
      : "تسجيل الدخول";
    $("#loginSub").textContent = user
      ? user.role === "admin"
        ? "مدير"
        : "حسابي"
      : "حسابي";
  }

  async function renderAccountModal() {
    const session = api.session();
    if (!session) {
      $("#loginModal").querySelector(".modal-card").innerHTML = loginCardHtml();
      bindLoginForm();
      return;
    }
    const orders = await api.listMyOrders();
    const card = $("#loginModal").querySelector(".modal-card");
    card.innerHTML = `
      <div class="modal-head"><h3>حسابي</h3><button class="modal-close" data-close="loginModal" type="button">${ic("close")}</button></div>
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:16px">
        <span class="avatar" style="width:46px;height:46px;font-size:17px">${esc(session.user.name.charAt(0))}</span>
        <div><strong style="display:block;font-size:15px">${esc(session.user.name)}</strong><small style="color:var(--muted);font-size:12px">${esc(session.user.email)}</small></div>
      </div>
      <h4 style="font-size:13px;font-weight:800;margin-bottom:8px">طلباتي</h4>
      ${
        orders.length
          ? orders
              .map(
                (o) =>
                  `<div class="cart-line"><div class="info"><h4>${esc(o.orderNumber)}</h4><span class="unit">${dateAr(o.createdAt)} · ${money(o.total)}</span></div><span class="status ${o.status}">${statusAr(o.status)}</span></div>`,
              )
              .join("")
          : `<p style="font-size:12.5px;color:var(--muted);font-weight:600">لا توجد طلبات بعد.</p>`
      }
      <div style="display:flex;gap:8px;margin-top:16px">
        ${session.user.role === "admin" ? `<a class="btn btn-green btn-sm" href="admin.html" style="flex:1">لوحة الإدارة</a>` : ""}
        <button class="btn btn-sm" id="logoutBtn" type="button" style="flex:1;background:var(--cream-2)">تسجيل الخروج</button>
      </div>`;
    $("#logoutBtn").addEventListener("click", () => {
      api.logout();
      renderAccount();
      closeModal("loginModal");
      toast("تم تسجيل الخروج");
    });
  }

  const statusAr = (s) =>
    ({
      pending: "قيد المراجعة",
      confirmed: "مؤكد",
      packing: "قيد التجهيز",
      delivering: "في الطريق",
      delivered: "تم التوصيل",
      canceled: "ملغي",
    })[s] || s;

  function loginCardHtml() {
    return `
      <div class="modal-head"><h3>تسجيل الدخول</h3><button class="modal-close" data-close="loginModal" type="button">${ic("close")}</button></div>
      <div class="alert" id="loginAlert"></div>
      <form id="loginForm">
        <div class="field"><label for="lEmail">البريد الإلكتروني</label><input id="lEmail" type="email" required placeholder="you@example.com" /></div>
        <div class="field"><label for="lPass">كلمة المرور</label><input id="lPass" type="password" required placeholder="••••••••" /></div>
        <button class="btn btn-green btn-block" type="submit">دخول</button>
      </form>
      <div class="demo-hint">حساب تجريبي: <b>omar@sallatly.sa</b> / <b>Sallatly123</b><br /><button type="button" id="fillDemo">تعبئة تلقائية</button></div>`;
  }

  function bindLoginForm() {
    const fill = $("#fillDemo");
    if (fill)
      fill.addEventListener("click", () => {
        $("#lEmail").value = "omar@sallatly.sa";
        $("#lPass").value = "Sallatly123";
      });
    const form = $("#loginForm");
    if (!form) return;
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const alert = $("#loginAlert");
      alert.classList.remove("show");
      try {
        await api.login($("#lEmail").value, $("#lPass").value);
        renderAccount();
        toast("مرحباً بك");
        await renderAccountModal();
      } catch (err) {
        alert.textContent = err.message || "تعذّر تسجيل الدخول";
        alert.classList.add("show");
      }
    });
  }

  /* ---------- events ---------- */
  function applyFilter() {
    const q = state.query.trim().toLowerCase();
    let list = state.allProducts.slice();
    if (q)
      list = list.filter(
        (p) =>
          p.nameAr.toLowerCase().includes(q) ||
          p.nameEn.toLowerCase().includes(q) ||
          p.descriptionAr.includes(q),
      );
    if (state.category)
      list = list.filter((p) => p.categorySlug === state.category);
    const sorts = {
      price_asc: (a, b) => a.price - b.price,
      price_desc: (a, b) => b.price - a.price,
      rating: (a, b) => b.rating - a.rating,
      discount: (a, b) => (b.discountPercent || 0) - (a.discountPercent || 0),
    };
    if (sorts[state.sort]) list.sort(sorts[state.sort]);
    state.products = list;
    state.visible = 8;
    renderProducts();
  }

  function wireEvents() {
    $("#cartBtn").addEventListener("click", openDrawer);
    $("#drawerClose").addEventListener("click", closeDrawer);
    $("#scrim").addEventListener("click", () => {
      closeDrawer();
      $$(".modal.open").forEach((m) => m.classList.remove("open"));
      $("#scrim").classList.remove("open");
      document.body.style.overflow = "";
    });
    $("#loginBtn").addEventListener("click", async () => {
      await renderAccountModal();
      openModal("loginModal");
      bindLoginForm();
    });
    $("#favBtn").addEventListener("click", () => {
      const n = api.favorites.read().length;
      toast(n ? `لديك ${n} منتج في المفضلة` : "لم تضف منتجات للمفضلة بعد");
    });

    document.addEventListener("click", (e) => {
      const closeBtn = e.target.closest("[data-close]");
      if (closeBtn) closeModal(closeBtn.getAttribute("data-close"));

      const add = e.target.closest("[data-add]");
      if (add) {
        state.cart = api.cart.add(add.getAttribute("data-add"), 1);
        paintCartCount();
        toast("أُضيف إلى السلة");
        return;
      }
      const inc = e.target.closest("[data-inc]");
      if (inc) {
        const slug = inc.getAttribute("data-inc");
        const item = state.cart.find((i) => i.slug === slug);
        state.cart = api.cart.setQty(slug, (item ? item.qty : 0) + 1);
        paintCartCount();
        renderCart();
        return;
      }
      const dec = e.target.closest("[data-dec]");
      if (dec) {
        const slug = dec.getAttribute("data-dec");
        const item = state.cart.find((i) => i.slug === slug);
        state.cart = api.cart.setQty(slug, (item ? item.qty : 0) - 1);
        paintCartCount();
        renderCart();
        return;
      }
      const fav = e.target.closest("[data-fav]");
      if (fav) {
        const list = api.favorites.toggle(fav.getAttribute("data-fav"));
        fav.classList.toggle("on", list.includes(fav.getAttribute("data-fav")));
        paintFavoritesCount();
        return;
      }
      const open = e.target.closest("[data-open]");
      if (open) {
        openProduct(open.getAttribute("data-open"));
        return;
      }
      const cat = e.target.closest("[data-cat]");
      if (cat) {
        state.category = cat.getAttribute("data-cat");
        applyFilter();
        return;
      }
      const link = e.target.closest(".nav-links a");
      if (link) {
        $$(".nav-links a").forEach((a) => a.classList.remove("active"));
        link.classList.add("active");
      }
    });

    const doSearch = (value) => {
      state.query = value;
      applyFilter();
      document
        .getElementById("products")
        .scrollIntoView({ behavior: "smooth", block: "start" });
    };
    $("#searchForm").addEventListener("submit", (e) => {
      e.preventDefault();
      doSearch($("#searchInput").value);
    });
    $("#searchFormMobile").addEventListener("submit", (e) => {
      e.preventDefault();
      doSearch($("#searchInputMobile").value);
    });
    $("#sortSelect").addEventListener("change", (e) => {
      state.sort = e.target.value;
      applyFilter();
    });
    $("#loadMoreBtn").addEventListener("click", () => {
      state.visible += state.step;
      renderProducts();
    });
    $("#catNext").addEventListener("click", () => {
      const track = $("#catTrack");
      track.scrollBy({ left: -320, behavior: "smooth" });
    });
    $("#allProductsLink").addEventListener("click", () => {
      state.category = null;
      state.query = "";
      applyFilter();
    });

    $("#contactForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const alert = $("#contactAlert");
      alert.classList.remove("show");
      try {
        await api.createMessage({
          name: $("#mName").value.trim(),
          phone: $("#mPhone").value.trim(),
          email: $("#mEmail").value.trim(),
          subject: $("#mSubject").value,
          body: $("#mBody").value.trim(),
        });
        e.target.reset();
        toast("تم إرسال رسالتك، سنتواصل معك قريباً");
      } catch (err) {
        alert.textContent = err.message || "تعذّر إرسال الرسالة";
        alert.classList.add("show");
      }
    });
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
