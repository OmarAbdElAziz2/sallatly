/* Sallatly admin console — orders, messages and full content management */
(function () {
  const api = window.SallatlyAPI;
  const C = api.catalog;
  const $ = (s) => document.querySelector(s);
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
  const money = (n) => Number(n).toFixed(2) + " ر.س";
  const dateAr = (iso) =>
    new Date(iso).toLocaleString("ar-SA-u-nu-latn", {
      calendar: "gregory",
      dateStyle: "short",
      timeStyle: "short",
    });
  const statusAr = (s) =>
    ({
      pending: "قيد المراجعة",
      confirmed: "مؤكد",
      packing: "قيد التجهيز",
      delivering: "في الطريق",
      delivered: "تم التوصيل",
      canceled: "ملغي",
    })[s] || s;
  const STATUSES = [
    "pending",
    "confirmed",
    "packing",
    "delivering",
    "delivered",
    "canceled",
  ];

  const state = {
    tab: "orders",
    content: { site: {}, categories: [], products: [], branches: [], offers: [], reviews: [] },
    orders: [],
    messages: [],
    summary: {},
    editing: null,
    pendingDelete: null,
  };

  const unique = (list) => Array.from(new Set(list.filter(Boolean)));

  /* image choices come from the photography already shipped with the site */
  const imageChoices = {
    products: () => unique(C.products.map((p) => p.image)),
    categories: () => unique(C.categories.map((c) => c.image)),
    branches: () => unique(C.branches.map((b) => b.image)),
    offers: () => unique(C.offers.map((o) => o.image)),
    reviews: () => unique(C.reviews.map((r) => r.avatar)),
  };

  const SCHEMAS = {
    products: {
      title: "المنتجات",
      singular: "منتج",
      label: (p) => p.nameAr,
      fields: [
        { key: "nameAr", label: "اسم المنتج بالعربية", type: "text", required: true, min: 3, span: 2 },
        { key: "nameEn", label: "الاسم بالإنجليزية", type: "text", dir: "ltr" },
        { key: "categorySlug", label: "الفئة", type: "select", required: true, options: () => state.content.categories.map((c) => ({ value: c.slug, label: c.nameAr })) },
        { key: "descriptionAr", label: "الوصف", type: "textarea", span: 2 },
        { key: "price", label: "السعر (ر.س)", type: "number", required: true, min: 0.01, step: "0.01" },
        { key: "oldPrice", label: "السعر قبل الخصم", type: "number", min: 0, step: "0.01" },
        { key: "unit", label: "الوحدة", type: "text", required: true, placeholder: "كيلو، حبة، علبة 500 غ" },
        { key: "rating", label: "التقييم من 5", type: "number", min: 1, max: 5, step: "0.1" },
        { key: "ratingCount", label: "عدد التقييمات", type: "number", min: 0, step: "1" },
        { key: "stockLeft", label: "المتبقي في المخزون", type: "number", required: true, min: 0, step: "1" },
        { key: "stockTotal", label: "إجمالي الكمية", type: "number", required: true, min: 0, step: "1" },
        { key: "badge", label: "الشارة (اختياري)", type: "text", placeholder: "الأكثر مبيعاً" },
        { key: "badgeTone", label: "لون الشارة", type: "select", options: () => [{ value: "orange", label: "برتقالي" }, { value: "green", label: "أخضر" }, { value: "red", label: "أحمر" }] },
        { key: "image", label: "صورة المنتج", type: "image", required: true, span: 2, images: () => imageChoices.products() },
        { key: "featured", label: "منتج مميز يظهر في المقدمة", type: "checkbox" },
        { key: "limited", label: "كمية محدودة", type: "checkbox" }
      ],
      columns: [
        ["المنتج", (p) => `<div class="cell-item"><img src="${esc(p.image)}" alt="" /><span><strong>${esc(p.nameAr)}</strong><small>${esc(p.nameEn || "")}</small></span></div>`],
        ["الفئة", (p) => esc((state.content.categories.find((c) => c.slug === p.categorySlug) || {}).nameAr || "—")],
        ["السعر", (p) => `<strong style="color:#0F5B3F">${money(p.price)}</strong>${p.oldPrice ? `<div style="font-size:10.5px;color:#6C7B73">قبل ${money(p.oldPrice)}</div>` : ""}`],
        ["المخزون", (p) => `${p.stockLeft} من ${p.stockTotal}`],
        ["التقييم", (p) => `${p.rating} (${p.ratingCount})`]
      ],
      defaults: { rating: 4.5, ratingCount: 0, stockLeft: 10, stockTotal: 40, badgeTone: "orange", featured: false, limited: true, image: "img/products/apples.jpg" }
    },
    categories: {
      title: "الفئات",
      singular: "فئة",
      label: (c) => c.nameAr,
      fields: [
        { key: "nameAr", label: "اسم الفئة", type: "text", required: true, min: 2 },
        { key: "nameEn", label: "الاسم بالإنجليزية", type: "text", dir: "ltr" },
        { key: "taglineAr", label: "السطر التعريفي", type: "text", placeholder: "طازجة يومياً" },
        { key: "color", label: "لون البطاقة (بداية التدرج)", type: "color" },
        { key: "colorEnd", label: "لون البطاقة (نهاية التدرج)", type: "color" },
        { key: "image", label: "صورة الفئة", type: "image", required: true, span: 2, images: () => imageChoices.categories() }
      ],
      columns: [
        ["الفئة", (c) => `<div class="cell-item"><img src="${esc(c.image)}" alt="" /><span><strong>${esc(c.nameAr)}</strong><small>${esc(c.taglineAr || "")}</small></span></div>`],
        ["المنتجات", (c) => `${state.content.products.filter((p) => p.categorySlug === c.slug).length} منتج`],
        ["المعرّف", (c) => `<span class="mono">${esc(c.slug)}</span>`]
      ],
      defaults: { color: "#135A42", colorEnd: "#0B3B2E", image: "img/categories/vegetables.jpg" }
    },
    branches: {
      title: "الفروع",
      singular: "فرع",
      label: (b) => b.nameAr,
      fields: [
        { key: "nameAr", label: "اسم الفرع", type: "text", required: true, min: 2 },
        { key: "city", label: "المدينة", type: "text", required: true },
        { key: "addressAr", label: "العنوان", type: "text", required: true, min: 8, span: 2 },
        { key: "phone", label: "هاتف الفرع", type: "tel", required: true, pattern: "^[0-9+\\s-]{7,20}$", patternHint: "أرقام فقط، مثل 011 465 8890", dir: "ltr" },
        { key: "deliveryMinutes", label: "زمن التوصيل (دقيقة)", type: "number", required: true, min: 5, max: 240, step: "1" },
        { key: "hours", label: "ساعات العمل", type: "text", required: true, placeholder: "من 7:00 ص إلى 12:00 منتصف الليل", span: 2 },
        { key: "image", label: "صورة الفرع", type: "image", required: true, span: 2, images: () => imageChoices.branches() }
      ],
      columns: [
        ["الفرع", (b) => `<div class="cell-item"><img src="${esc(b.image)}" alt="" /><span><strong>${esc(b.nameAr)}</strong><small>${esc(b.city)}</small></span></div>`],
        ["العنوان", (b) => esc(b.addressAr)],
        ["الهاتف", (b) => `<span class="num">${esc(b.phone)}</span>`],
        ["التوصيل", (b) => `${b.deliveryMinutes} دقيقة`]
      ],
      defaults: { city: "الرياض", deliveryMinutes: 30, hours: "من 7:00 ص إلى 12:00 منتصف الليل", image: "img/branches/branch-1.jpg" }
    },
    offers: {
      title: "العروض",
      singular: "عرض",
      label: (o) => o.titleAr,
      fields: [
        { key: "titleAr", label: "عنوان العرض", type: "text", required: true, min: 4, span: 2 },
        { key: "subtitleAr", label: "تفاصيل العرض", type: "textarea", required: true, min: 6, span: 2 },
        { key: "ctaAr", label: "نص الزر", type: "text", required: true },
        { key: "href", label: "رابط الزر", type: "text", dir: "ltr", placeholder: "#products" },
        { key: "tone", label: "نمط البطاقة", type: "select", options: () => [{ value: "green", label: "أخضر" }, { value: "cream", label: "كريمي" }] },
        { key: "image", label: "صورة العرض", type: "image", required: true, span: 2, images: () => imageChoices.offers() }
      ],
      columns: [
        ["العرض", (o) => `<div class="cell-item"><img src="${esc(o.image)}" alt="" /><span><strong>${esc(o.titleAr)}</strong><small>${esc(o.ctaAr)}</small></span></div>`],
        ["التفاصيل", (o) => esc(o.subtitleAr)],
        ["النمط", (o) => (o.tone === "cream" ? "كريمي" : "أخضر")]
      ],
      defaults: { ctaAr: "تسوق العرض", href: "#products", tone: "green", image: "img/offers/offer-1.jpg" }
    },
    reviews: {
      title: "آراء العملاء",
      singular: "رأي",
      label: (r) => r.name,
      fields: [
        { key: "name", label: "اسم العميل", type: "text", required: true, min: 3 },
        { key: "city", label: "المدينة", type: "text", required: true },
        { key: "rating", label: "التقييم من 5", type: "number", required: true, min: 1, max: 5, step: "1" },
        { key: "dateAr", label: "التاريخ كما يظهر", type: "text", placeholder: "قبل 3 أيام" },
        { key: "textAr", label: "نص الرأي", type: "textarea", required: true, min: 10, span: 2 },
        { key: "avatar", label: "صورة العميل", type: "image", required: true, span: 2, images: () => imageChoices.reviews() }
      ],
      columns: [
        ["العميل", (r) => `<div class="cell-item"><img src="${esc(r.avatar)}" alt="" class="round" /><span><strong>${esc(r.name)}</strong><small>${esc(r.city)}</small></span></div>`],
        ["الرأي", (r) => esc(r.textAr)],
        ["التقييم", (r) => `${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}`]
      ],
      defaults: { rating: 5, dateAr: "قبل يومين", avatar: "img/reviews/review-1.jpg" }
    }
  };

  const SITE_FIELDS = [
    { key: "nameAr", label: "اسم المتجر بالعربية", type: "text", required: true },
    { key: "nameEn", label: "اسم المتجر بالإنجليزية", type: "text", required: true, dir: "ltr" },
    { key: "taglineAr", label: "الشعار التعريفي", type: "text", required: true, span: 2 },
    { key: "phone", label: "الهاتف الموحد", type: "tel", required: true, pattern: "^[0-9+\\s-]{7,20}$", dir: "ltr" },
    { key: "whatsapp", label: "واتساب", type: "tel", required: true, pattern: "^[0-9+\\s-]{7,20}$", dir: "ltr" },
    { key: "email", label: "البريد الإلكتروني", type: "email", required: true, dir: "ltr" },
    { key: "hours", label: "ساعات العمل", type: "text", required: true },
    { key: "deliveryFee", label: "رسوم التوصيل (ر.س)", type: "number", required: true, min: 0, step: "0.5" },
    { key: "freeDeliveryOver", label: "توصيل مجاني فوق (ر.س)", type: "number", required: true, min: 0, step: "1" },
    { key: "currencyAr", label: "رمز العملة", type: "text", required: true },
    { key: "cities", label: "المدن المخدومة (مفصولة بفاصلة)", type: "text", required: true, span: 2 }
  ];

  /* ---------- session ---------- */
  function isAdmin() {
    const s = api.session();
    return Boolean(s && s.user && s.user.role === "admin");
  }
  function showLogin() {
    $("#loginScreen").hidden = false;
    $("#dashboard").hidden = true;
  }
  async function showDashboard() {
    $("#loginScreen").hidden = true;
    $("#dashboard").hidden = false;
    $("#adminName").textContent = api.session().user.name;
    await refresh();
  }

  /* ---------- data ---------- */
  async function refresh() {
    const [summary, orders, messages, content] = await Promise.all([
      api.admin.summary(),
      api.admin.listOrders(),
      api.admin.listMessages(),
      api.admin.listContent()
    ]);
    state.summary = summary;
    state.orders = orders;
    state.messages = messages;
    state.content = content;
    renderStats();
    renderTab();
  }

  function renderStats() {
    const s = state.summary;
    const cards = [
      { label: "الطلبات", value: s.orders, icon: "bag", color: "#135A42", bg: "#EDF4EE" },
      { label: "قيد المراجعة", value: s.pending, icon: "truck", color: "#A9660B", bg: "#FFF2DF" },
      { label: "إجمالي المبيعات", value: money(s.revenue || 0), icon: "cash", color: "#0F5B3F", bg: "#E4F6EE" },
      { label: "رسائل غير مقروءة", value: s.unreadMessages, icon: "mail", color: "#1B4C8F", bg: "#E8F1FF" },
      { label: "المنتجات", value: s.products, icon: "leaf", color: "#7C8422", bg: "#F3F5E2" },
      { label: "الفئات", value: s.categories, icon: "star", color: "#6B1B5E", bg: "#F8ECF6" },
      { label: "الفروع", value: s.branches, icon: "truck", color: "#8C1420", bg: "#FDECEC" },
      { label: "آراء العملاء", value: s.reviews, icon: "star", color: "#0F5B6B", bg: "#E7F4F6" }
    ];
    $("#statGrid").innerHTML = cards
      .map(
        (c) => `<div class="stat"><span class="ico" style="background:${c.bg};color:${c.color}"><svg><use href="#i-${c.icon}"/></svg></span>
        <span><small>${c.label}</small><strong>${c.value}</strong></span></div>`
      )
      .join("");
  }

  function setTab(tab) {
    state.tab = tab;
    Array.from(document.querySelectorAll("#adminTabs button")).forEach((b) =>
      b.classList.toggle("on", b.getAttribute("data-tab") === tab)
    );
    renderTab();
  }

  function renderTab() {
    const tab = state.tab;
    const titles = {
      orders: ["الطلبات", `${state.summary.orders} طلب · ${state.summary.pending} قيد المراجعة`],
      messages: ["الرسائل", `${state.summary.messages} رسالة · ${state.summary.unreadMessages} جديدة`],
      products: ["المنتجات", `${state.content.products.length} منتج`],
      categories: ["الفئات", `${state.content.categories.length} فئة`],
      branches: ["الفروع", `${state.content.branches.length} فرع`],
      offers: ["العروض", `${state.content.offers.length} عرض`],
      reviews: ["آراء العملاء", `${state.content.reviews.length} رأي`],
      settings: ["إعدادات المتجر", "اسم المتجر وبيانات التواصل"]
    };
    $("#tabTitle").textContent = titles[tab][0];
    $("#tabHint").textContent = titles[tab][1];
    $("#newItemBtn").hidden = !SCHEMAS[tab];

    if (tab === "orders") return renderOrders();
    if (tab === "messages") return renderMessages();
    if (tab === "settings") return renderSettings();
    return renderCollection(tab);
  }

  function renderOrders() {
    const orders = state.orders;
    $("#tabBody").innerHTML = `
      <div class="table-wrap"><table>
        <thead><tr><th>رقم الطلب</th><th>العميل</th><th>المدينة</th><th>المنتجات</th><th>الإجمالي</th><th>الدفع</th><th>التاريخ</th><th>الحالة</th></tr></thead>
        <tbody>${
          orders.length
            ? orders
                .map(
                  (o) => `<tr>
            <td><span class="mono">${esc(o.orderNumber)}</span></td>
            <td><strong style="font-size:12.5px">${esc(o.customer.name)}</strong><div class="muted-sm num">${esc(o.customer.phone)}</div><div class="muted-sm">${esc(o.customer.address)}</div></td>
            <td>${esc(o.customer.city)}</td>
            <td><div class="items">${o.items.map((i) => `${esc(i.nameAr)} × ${i.qty}`).join("<br />")}</div></td>
            <td><strong style="color:#0F5B3F">${money(o.total)}</strong><div style="font-size:10.5px;color:#6C7B73">${o.deliveryFee ? "توصيل " + money(o.deliveryFee) : "توصيل مجاني"}</div></td>
            <td>${o.paymentMethod === "card" ? "مدى" : "عند الاستلام"}</td>
            <td class="muted-sm" style="white-space:nowrap">${dateAr(o.createdAt)}</td>
            <td><span class="status ${o.status}">${statusAr(o.status)}</span>
              <div style="margin-top:6px"><select class="status-select" data-order="${esc(o.id)}">
                ${STATUSES.map((s) => `<option value="${s}" ${s === o.status ? "selected" : ""}>${statusAr(s)}</option>`).join("")}
              </select></div>
            </td></tr>`
                )
                .join("")
            : `<tr><td colspan="8" class="empty-cell">لا توجد طلبات بعد — جرّب إتمام طلب من المتجر.</td></tr>`
        }</tbody>
      </table></div>`;
  }

  function renderMessages() {
    const messages = state.messages;
    $("#tabBody").innerHTML = `
      <div class="table-wrap"><table>
        <thead><tr><th>الاسم</th><th>الجوال</th><th>الموضوع</th><th>الرسالة</th><th>التاريخ</th><th></th></tr></thead>
        <tbody>${
          messages.length
            ? messages
                .map(
                  (m) => `<tr style="${m.handled ? "opacity:.55" : ""}">
            <td><strong style="font-size:12.5px">${esc(m.name)}</strong><div class="muted-sm num">${esc(m.email || "")}</div></td>
            <td class="num" style="text-align:right">${esc(m.phone)}</td>
            <td>${esc(m.subject)}</td>
            <td style="max-width:340px;font-size:11.5px;color:#33463D;line-height:1.9">${esc(m.body)}</td>
            <td class="muted-sm" style="white-space:nowrap">${dateAr(m.createdAt)}</td>
            <td>${m.handled ? '<span class="badge-soft">تمت المعالجة</span>' : `<button class="status-select" data-msg="${esc(m.id)}" type="button">تعليم كمقروءة</button>`}</td></tr>`
                )
                .join("")
            : `<tr><td colspan="6" class="empty-cell">لا توجد رسائل بعد.</td></tr>`
        }</tbody>
      </table></div>`;
  }

  function renderCollection(name) {
    const schema = SCHEMAS[name];
    const items = state.content[name] || [];
    const head = schema.columns.map((c) => `<th>${c[0]}</th>`).join("");
    $("#tabBody").innerHTML = `
      <div class="table-wrap"><table>
        <thead><tr>${head}<th>إجراءات</th></tr></thead>
        <tbody>${
          items.length
            ? items
                .map(
                  (item) => `<tr>${schema.columns
                    .map((c) => `<td>${c[1](item)}</td>`)
                    .join("")}
              <td class="row-actions">
                <button type="button" class="mini-btn" data-edit="${esc(item.slug)}" data-col="${name}">تعديل</button>
                <button type="button" class="mini-btn danger" data-del="${esc(item.slug)}" data-col="${name}">حذف</button>
              </td></tr>`
                )
                .join("")
            : `<tr><td colspan="${schema.columns.length + 1}" class="empty-cell">لا توجد عناصر بعد — أضف أول ${schema.singular}.</td></tr>`
        }</tbody>
      </table></div>`;
  }

  function renderSettings() {
    const site = state.content.site || {};
    $("#tabBody").innerHTML = `
      <form id="siteForm" class="settings-form" novalidate>
        <div class="form-grid">${SITE_FIELDS.map((f) => fieldHtml(f, site[f.key])).join("")}</div>
        <div class="alert" id="siteAlert"></div>
        <div class="form-actions">
          <button type="submit" class="btn btn-green" id="saveSite">حفظ الإعدادات</button>
        </div>
      </form>`;
    bindImagePickers($("#siteForm"));
  }

  /* ---------- form fields ---------- */
  function fieldHtml(f, value) {
    const v = value == null ? "" : value;
    const span = f.span === 2 ? " span-2" : "";
    const dirAttr = f.dir ? ` dir="${f.dir}"` : "";
    if (f.type === "checkbox") {
      return `<label class="field check${span}"><input type="checkbox" name="${f.key}" ${v ? "checked" : ""} /><span>${esc(f.label)}</span></label>`;
    }
    if (f.type === "select") {
      const opts = (f.options ? f.options() : [])
        .map((o) => `<option value="${esc(o.value)}" ${String(v) === String(o.value) ? "selected" : ""}>${esc(o.label)}</option>`)
        .join("");
      return `<div class="field${span}"><label for="f_${f.key}">${esc(f.label)}</label>
        <select id="f_${f.key}" name="${f.key}" ${f.required ? "required" : ""}><option value="">اختر…</option>${opts}</select></div>`;
    }
    if (f.type === "textarea") {
      return `<div class="field${span}"><label for="f_${f.key}">${esc(f.label)}</label>
        <textarea id="f_${f.key}" name="${f.key}" ${f.required ? "required" : ""} placeholder="${esc(f.placeholder || "")}">${esc(v)}</textarea></div>`;
    }
    if (f.type === "image") {
      const list = (f.images ? f.images() : [])
        .map(
          (src) => `<button type="button" class="pick ${src === v ? "on" : ""}" data-pick="${esc(src)}"><img src="${esc(src)}" alt="" loading="lazy" /></button>`
        )
        .join("");
      return `<div class="field${span} image-field"><label>${esc(f.label)}</label>
        <input type="hidden" name="${f.key}" value="${esc(v)}" />
        <div class="pick-grid">${list}</div></div>`;
    }
    const inputType = f.type === "number" ? "number" : f.type === "color" ? "color" : f.type === "email" ? "email" : f.type === "tel" ? "tel" : "text";
    const attrs = [
      f.min != null ? `min="${f.min}"` : "",
      f.max != null ? `max="${f.max}"` : "",
      f.step ? `step="${f.step}"` : "",
      f.pattern ? `pattern="${f.pattern}"` : ""
    ]
      .filter(Boolean)
      .join(" ");
    return `<div class="field${span}"><label for="f_${f.key}">${esc(f.label)}</label>
      <input id="f_${f.key}" name="${f.key}" type="${inputType}" value="${esc(v)}" ${attrs}${dirAttr} placeholder="${esc(f.placeholder || "")}" ${f.required ? "required" : ""} /></div>`;
  }

  function bindImagePickers(root) {
    root.querySelectorAll(".image-field").forEach((box) => {
      const hidden = box.querySelector('input[type="hidden"]');
      box.querySelectorAll(".pick").forEach((btn) => {
        btn.addEventListener("click", () => {
          hidden.value = btn.getAttribute("data-pick");
          box.querySelectorAll(".pick").forEach((b) => b.classList.remove("on"));
          btn.classList.add("on");
        });
      });
    });
  }

  function collect(form) {
    const data = {};
    form.querySelectorAll("[name]").forEach((el) => {
      if (el.type === "checkbox") data[el.name] = el.checked;
      else if (el.type === "number") data[el.name] = el.value === "" ? null : Number(el.value);
      else data[el.name] = el.value.trim();
    });
    return data;
  }

  function validate(fields, data) {
    for (const f of fields) {
      const raw = data[f.key];
      const empty = raw === null || raw === "" || raw === undefined;
      if (f.required && empty) return `الحقل «${f.label}» مطلوب`;
      if (empty) continue;
      if (f.type === "number") {
        if (Number.isNaN(Number(raw))) return `الحقل «${f.label}» يجب أن يكون رقماً`;
        if (f.min != null && Number(raw) < f.min) return `الحقل «${f.label}» لا يقل عن ${f.min}`;
        if (f.max != null && Number(raw) > f.max) return `الحقل «${f.label}» لا يزيد عن ${f.max}`;
      }
      if (f.type === "text" || f.type === "textarea") {
        if (f.min != null && String(raw).length < f.min) return `الحقل «${f.label}» قصير جداً`;
      }
      if (f.pattern && !new RegExp(f.pattern).test(String(raw)))
        return f.patternHint || `صيغة الحقل «${f.label}» غير صحيحة`;
      if (f.type === "email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(raw)))
        return "البريد الإلكتروني غير صحيح";
    }
    return "";
  }

  /* ---------- modal ---------- */
  function openForm(collection, slug) {
    const schema = SCHEMAS[collection];
    const item = slug
      ? (state.content[collection] || []).find((x) => x.slug === slug)
      : Object.assign({}, schema.defaults);
    state.editing = { collection, slug: slug || "" };
    $("#formTitle").textContent = slug ? `تعديل ${schema.singular}` : `إضافة ${schema.singular}`;
    $("#formAlert").classList.remove("show");
    $("#formFields").innerHTML = schema.fields
      .map((f) => fieldHtml(f, item[f.key]))
      .join("");
    bindImagePickers($("#formFields"));
    $("#formModal").hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeForm() {
    $("#formModal").hidden = true;
    document.body.style.overflow = "";
    state.editing = null;
  }

  function askDelete(collection, slug) {
    const schema = SCHEMAS[collection];
    const item = (state.content[collection] || []).find((x) => x.slug === slug);
    state.pendingDelete = { collection, slug };
    $("#confirmText").textContent = `سيتم حذف «${schema.label(item)}» نهائياً من المتجر. لا يمكن التراجع عن الحذف.`;
    $("#confirmModal").hidden = false;
  }

  function closeConfirm() {
    $("#confirmModal").hidden = true;
    state.pendingDelete = null;
  }

  let toastTimer;
  function toast(text) {
    const el = $("#adminToast");
    el.textContent = text;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 2600);
  }

  /* ---------- events ---------- */
  $("#adminTabs").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-tab]");
    if (btn) setTab(btn.getAttribute("data-tab"));
  });

  $("#newItemBtn").addEventListener("click", () => {
    if (SCHEMAS[state.tab]) openForm(state.tab, "");
  });

  document.addEventListener("click", async (e) => {
    const edit = e.target.closest("[data-edit]");
    if (edit) return openForm(edit.getAttribute("data-col"), edit.getAttribute("data-edit"));

    const del = e.target.closest("[data-del]");
    if (del) return askDelete(del.getAttribute("data-col"), del.getAttribute("data-del"));

    const msg = e.target.closest("[data-msg]");
    if (msg) {
      await api.admin.markMessage(msg.getAttribute("data-msg"));
      await refresh();
      return toast("تم تعليم الرسالة كمقروءة");
    }
  });

  document.addEventListener("change", async (e) => {
    const sel = e.target.closest("[data-order]");
    if (!sel) return;
    await api.admin.updateOrderStatus(sel.getAttribute("data-order"), sel.value);
    await refresh();
    toast("تم تحديث حالة الطلب");
  });

  $("#itemForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!state.editing) return;
    const { collection, slug } = state.editing;
    const schema = SCHEMAS[collection];
    const data = collect($("#itemForm"));
    const error = validate(schema.fields, data);
    const alert = $("#formAlert");
    if (error) {
      alert.textContent = error;
      alert.classList.add("show");
      return;
    }
    if (collection === "products") {
      if (data.oldPrice && data.oldPrice <= data.price) {
        alert.textContent = "السعر قبل الخصم يجب أن يكون أعلى من سعر البيع";
        alert.classList.add("show");
        return;
      }
      if (data.stockLeft > data.stockTotal) {
        alert.textContent = "الكمية المتبقية لا تزيد عن إجمالي الكمية";
        alert.classList.add("show");
        return;
      }
    }
    if (slug) data.slug = slug;
    try {
      await api.admin.saveItem(collection, data);
      closeForm();
      await refresh();
      toast(slug ? `تم تحديث ${schema.singular}` : `تمت إضافة ${schema.singular}`);
    } catch (err) {
      alert.textContent = err.message || "تعذّر الحفظ";
      alert.classList.add("show");
    }
  });

  $("#formClose").addEventListener("click", closeForm);
  $("#formCancel").addEventListener("click", closeForm);
  $("#confirmCancel").addEventListener("click", closeConfirm);
  $("#confirmDeleteBtn").addEventListener("click", async () => {
    if (!state.pendingDelete) return;
    const { collection, slug } = state.pendingDelete;
    const schema = SCHEMAS[collection];
    closeConfirm();
    await api.admin.removeItem(collection, slug);
    await refresh();
    toast(`تم حذف ${schema.singular}`);
  });

  document.addEventListener("submit", async (e) => {
    if (e.target.id !== "siteForm") return;
    e.preventDefault();
    const data = collect(e.target);
    const alert = $("#siteAlert");
    alert.classList.remove("show");
    const error = validate(SITE_FIELDS, data);
    if (error) {
      alert.textContent = error;
      alert.classList.add("show");
      return;
    }
    data.cities = String(data.cities)
      .split(/[,،]/)
      .map((c) => c.trim())
      .filter(Boolean);
    if (!data.cities.length) {
      alert.textContent = "أضف مدينة واحدة على الأقل";
      alert.classList.add("show");
      return;
    }
    await api.admin.saveSite(data);
    await refresh();
    toast("تم حفظ إعدادات المتجر");
  });

  $("#adminLoginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const alert = $("#loginAlert");
    alert.classList.remove("show");
    try {
      const session = await api.login($("#aEmail").value, $("#aPass").value);
      if (session.user.role !== "admin") {
        api.logout();
        throw new Error("هذا الحساب لا يملك صلاحية الإدارة");
      }
      await showDashboard();
    } catch (err) {
      alert.textContent = err.message || "تعذّر تسجيل الدخول";
      alert.classList.add("show");
    }
  });
  $("#fillAdmin").addEventListener("click", () => {
    $("#aEmail").value = "admin@sallatly.sa";
    $("#aPass").value = "Admin1234";
  });
  $("#logoutBtn").addEventListener("click", () => {
    api.logout();
    showLogin();
  });
  $("#refreshBtn").addEventListener("click", refresh);
  $("#resetBtn").addEventListener("click", async () => {
    await api.admin.reset();
    await refresh();
    toast("تمت إعادة تعيين بيانات العرض");
  });

  document.addEventListener("DOMContentLoaded", () => {
    if (isAdmin()) showDashboard();
    else showLogin();
  });
})();
