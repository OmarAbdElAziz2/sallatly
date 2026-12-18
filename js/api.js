/* Sallatly data layer.
   One interface, two backends:
   - window.API_BASE set  -> talks to the Express API in server/
   - not set (GitHub Pages demo) -> reads a local content store seeded from
                                    data/catalog.js and keeps everything the
                                    admin edits in localStorage
   Both paths return promises, so the storefront and the admin never change. */
(function () {
  const C = window.SALLATLY_CATALOG;
  const BASE = (window.API_BASE || "").replace(/\/$/, "");
  const SLUG = window.API_SLUG || "sallatly";
  const ROOT = BASE ? BASE + "/api/" + SLUG : "";
  const K = {
    orders: "sallatly:orders",
    messages: "sallatly:messages",
    session: "sallatly:session",
    cart: "sallatly:cart",
    favorites: "sallatly:favorites",
    seeded: "sallatly:seeded",
    content: "sallatly:content",
  };
  const CONTENT_VERSION = 2;
  const COLLECTIONS = ["categories", "products", "branches", "offers", "reviews"];

  const read = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  };
  const write = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      /* storage full or blocked: the demo keeps working for this page view */
    }
  };
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms || 80));
  const clone = (value) => JSON.parse(JSON.stringify(value));

  async function request(path, options) {
    const opts = Object.assign({ headers: {} }, options);
    if (opts.body) {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(opts.body);
    }
    const session = read(K.session, null);
    if (session && session.token)
      opts.headers.Authorization = "Bearer " + session.token;
    const res = await fetch(ROOT + path, opts);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "request_failed");
    return data;
  }

  /* Remote first when an API base is configured, local store otherwise.
     Any network failure falls back so the demo link is never broken. */
  async function call(path, options, fallback) {
    if (!BASE) return fallback();
    try {
      return await request(path, options);
    } catch (err) {
      console.warn(
        "[sallatly] API unavailable, using the local content store:",
        err.message,
      );
      return fallback();
    }
  }

  /* ---------- local content store (demo backend) ---------- */

  function seedContent() {
    return {
      v: CONTENT_VERSION,
      site: clone(C.site),
      categories: clone(C.categories),
      products: clone(C.products),
      branches: clone(C.branches),
      offers: clone(C.offers),
      reviews: clone(C.reviews),
    };
  }

  function content() {
    const stored = read(K.content, null);
    if (stored && stored.v === CONTENT_VERSION) return stored;
    const fresh = seedContent();
    write(K.content, fresh);
    return fresh;
  }

  function saveContent(next) {
    write(K.content, next);
    return next;
  }

  function newSlug(prefix, source, list) {
    const base =
      String(source || "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 32) || prefix + "-" + Date.now().toString(36);
    let slug = base;
    let n = 2;
    while (list.some((item) => item.slug === slug)) slug = base + "-" + n++;
    return slug;
  }

  function localUpsert(collection, payload) {
    const store = content();
    const list = store[collection];
    const item = Object.assign({}, payload);
    if (item.slug) {
      const at = list.findIndex((x) => x.slug === item.slug);
      if (at >= 0) {
        list[at] = Object.assign({}, list[at], item);
        saveContent(store);
        return list[at];
      }
    }
    item.slug = newSlug(collection.slice(0, 3), item.nameEn || item.titleAr || item.name, list);
    list.unshift(item);
    saveContent(store);
    return item;
  }

  function localRemove(collection, slug) {
    const store = content();
    const before = store[collection].length;
    store[collection] = store[collection].filter((x) => x.slug !== slug);
    saveContent(store);
    if (collection === "products") {
      write(K.cart, read(K.cart, []).filter((i) => i.slug !== slug));
      write(K.favorites, read(K.favorites, []).filter((s) => s !== slug));
    }
    if (collection === "categories") {
      store.products.forEach((p) => {
        if (p.categorySlug === slug) p.categorySlug = "";
      });
      saveContent(store);
    }
    return { removed: before !== store[collection].length, slug };
  }

  /* ---------- local helpers ---------- */

  const discount = (p) =>
    p.oldPrice && p.oldPrice > p.price
      ? Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100)
      : 0;

  function decorate(p) {
    return Object.assign({}, p, {
      discountPercent: discount(p),
      stockPercent: p.stockTotal
        ? Math.round((p.stockLeft / p.stockTotal) * 100)
        : 0,
    });
  }

  function localProducts(query) {
    const q = query || {};
    let list = content().products.slice();
    if (q.category && q.category !== "all")
      list = list.filter((p) => p.categorySlug === q.category);
    if (q.limited) list = list.filter((p) => p.limited);
    if (q.featured) list = list.filter((p) => p.featured);
    if (q.q) {
      const needle = q.q.trim().toLowerCase();
      list = list.filter(
        (p) =>
          String(p.nameAr || "").toLowerCase().includes(needle) ||
          String(p.nameEn || "").toLowerCase().includes(needle) ||
          String(p.descriptionAr || "").toLowerCase().includes(needle),
      );
    }
    const sorts = {
      price_asc: (a, b) => a.price - b.price,
      price_desc: (a, b) => b.price - a.price,
      rating: (a, b) => b.rating - a.rating,
      discount: (a, b) => discount(b) - discount(a),
    };
    list.sort(
      sorts[q.sort] ||
        ((a, b) =>
          Number(b.featured) - Number(a.featured) || b.rating - a.rating),
    );
    if (q.limit) list = list.slice(0, q.limit);
    return list.map(decorate);
  }

  function nextOrderNumber(orders) {
    const now = new Date();
    const stamp =
      now.getFullYear() +
      String(now.getMonth() + 1).padStart(2, "0") +
      String(now.getDate()).padStart(2, "0");
    let num;
    do {
      num =
        "SL-" + stamp + "-" + String(Math.floor(1000 + Math.random() * 9000));
    } while (orders.some((o) => o.orderNumber === num));
    return num;
  }

  function priceOrder(items, products) {
    const lines = items.map((item) => {
      const product = products.find(
        (p) => p.slug === item.slug || p.id === item.productId,
      );
      if (!product)
        throw new Error("product_not_found:" + (item.slug || item.productId));
      const qty = Math.max(1, Math.min(50, parseInt(item.qty, 10) || 1));
      return {
        productId: product.id || product.slug,
        slug: product.slug,
        nameAr: product.nameAr,
        image: product.image,
        unit: product.unit,
        price: product.price,
        qty,
      };
    });
    const subtotal =
      Math.round(lines.reduce((sum, l) => sum + l.price * l.qty, 0) * 100) /
      100;
    const site = content().site;
    const deliveryFee =
      subtotal >= site.freeDeliveryOver || subtotal === 0
        ? 0
        : site.deliveryFee;
    return {
      lines,
      subtotal,
      deliveryFee,
      total: Math.round((subtotal + deliveryFee) * 100) / 100,
    };
  }

  function validateOrder(payload) {
    const c = payload.customer || {};
    const errors = [];
    if (!c.name || c.name.trim().length < 3) errors.push("الاسم مطلوب");
    if (!c.phone || c.phone.replace(/\D/g, "").length < 9)
      errors.push("رقم الجوال غير صحيح");
    if (!c.city) errors.push("المدينة مطلوبة");
    if (!c.address || c.address.trim().length < 8) errors.push("العنوان مطلوب");
    if (!payload.items || !payload.items.length) errors.push("السلة فارغة");
    return errors;
  }

  function seedDemoData() {
    if (read(K.seeded, false)) return;
    const now = Date.now();
    const demo = [
      {
        customer: {
          name: "نورة العتيبي",
          phone: "+966 55 812 4471",
          email: "noura@example.com",
          city: "الرياض",
          address: "حي الملقا، شارع أنس بن مالك، مبنى 12",
          branchSlug: "malqa",
          notes: "اترك الطلب عند الباب",
        },
        items: [
          { slug: "avocado", qty: 2 },
          { slug: "strawberries", qty: 1 },
          { slug: "croissant", qty: 1 },
        ],
        paymentMethod: "card",
        status: "delivered",
        minutesAgo: 190,
      },
      {
        customer: {
          name: "عبدالله الشهري",
          phone: "+966 50 337 9912",
          email: "abdullah@example.com",
          city: "جدة",
          address: "كورنيش جدة، برج الشاطئ، الدور 8",
          branchSlug: "corniche",
          notes: "",
        },
        items: [
          { slug: "beef-steak", qty: 1 },
          { slug: "shrimp", qty: 1 },
          { slug: "arabic-bread", qty: 2 },
        ],
        paymentMethod: "cod",
        status: "confirmed",
        minutesAgo: 42,
      },
    ];
    const products = content().products;
    const orders = demo.map((d, i) => {
      const priced = priceOrder(d.items, products);
      return {
        id: "seed_order_" + i,
        orderNumber:
          "SL-" +
          new Date(now - d.minutesAgo * 60000)
            .toISOString()
            .slice(0, 10)
            .replace(/-/g, "") +
          "-" +
          (1042 + i),
        customer: d.customer,
        items: priced.lines,
        subtotal: priced.subtotal,
        deliveryFee: priced.deliveryFee,
        total: priced.total,
        paymentMethod: d.paymentMethod,
        status: d.status,
        createdAt: new Date(now - d.minutesAgo * 60000).toISOString(),
        userEmail: "",
      };
    });
    const messages = [
      {
        id: "seed_msg_0",
        name: "سارة الدوسري",
        phone: "+966 53 220 1188",
        email: "sara@example.com",
        subject: "طلب بالجملة",
        body: "أحتاج عرض سعر لصندوق خضار أسبوعي لعدد 6 موظفين في المكتب.",
        handled: false,
        createdAt: new Date(now - 3600000).toISOString(),
      },
    ];
    write(K.orders, orders);
    write(K.messages, messages);
    write(K.seeded, true);
  }

  /* ---------- public API ---------- */

  const api = {
    isRemote: Boolean(BASE),
    collections: COLLECTIONS,

    getSite() {
      return call("/site", null, () => wait().then(() => clone(content().site)));
    },
    listCategories() {
      return call("/categories", null, () =>
        wait().then(() => {
          const store = content();
          return store.categories.map((c) =>
            Object.assign({}, c, {
              productCount: store.products.filter(
                (p) => p.categorySlug === c.slug,
              ).length,
            }),
          );
        }),
      );
    },
    listProducts(query) {
      const qs = new URLSearchParams(query || {}).toString();
      return call("/products" + (qs ? "?" + qs : ""), null, () =>
        wait().then(() => localProducts(query)),
      ).then((r) => (Array.isArray(r) ? r : r.products));
    },
    getProduct(slug) {
      return call("/products/" + slug, null, () =>
        wait().then(() => {
          const found = content().products.find((p) => p.slug === slug);
          if (!found) throw new Error("not_found");
          return decorate(found);
        }),
      ).then((r) => (r && r.product ? r.product : r));
    },
    listBranches() {
      return call("/branches", null, () =>
        wait().then(() => clone(content().branches)),
      ).then((r) => (Array.isArray(r) ? r : r.branches));
    },
    listOffers() {
      return call("/offers", null, () =>
        wait().then(() => clone(content().offers)),
      ).then((r) => (Array.isArray(r) ? r : r.offers));
    },
    listReviews() {
      return call("/reviews", null, () =>
        wait().then(() => clone(content().reviews)),
      ).then((r) => (Array.isArray(r) ? r : r.reviews));
    },

    async login(email, password) {
      const localLogin = async () => {
        await wait(240);
        const user = C.users.find(
          (u) =>
            u.email.toLowerCase() ===
            String(email || "")
              .trim()
              .toLowerCase(),
        );
        if (!user || user.password !== password)
          throw new Error("بيانات الدخول غير صحيحة");
        return {
          token: "demo." + btoa(user.email).replace(/=/g, ""),
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role,
          },
        };
      };
      const data = await call(
        "/auth/login",
        { method: "POST", body: { email, password } },
        localLogin,
      );
      write(K.session, data);
      return data;
    },
    session() {
      return read(K.session, null);
    },
    logout() {
      localStorage.removeItem(K.session);
    },

    async createOrder(payload) {
      const errors = validateOrder(payload);
      if (errors.length) throw new Error(errors[0]);
      seedDemoData();
      await wait(420);
      const localCreate = async () => {
        const priced = priceOrder(payload.items, content().products);
        const orders = read(K.orders, []);
        const session = read(K.session, null);
        const order = {
          id: "ord_" + Date.now().toString(36),
          orderNumber: nextOrderNumber(orders),
          customer: Object.assign(
            { notes: "", branchSlug: "", email: "" },
            payload.customer,
          ),
          items: priced.lines,
          subtotal: priced.subtotal,
          deliveryFee: priced.deliveryFee,
          total: priced.total,
          paymentMethod: payload.paymentMethod || "cod",
          status: "pending",
          createdAt: new Date().toISOString(),
          userEmail: session && session.user ? session.user.email : "",
        };
        orders.unshift(order);
        write(K.orders, orders);
        return { order };
      };
      return call("/orders", { method: "POST", body: payload }, localCreate);
    },
    async listMyOrders() {
      if (!read(K.session, null)) return [];
      const localMine = async () => {
        await wait();
        const session = read(K.session, null);
        const orders = read(K.orders, []);
        const last9 = (v) => String(v || "").replace(/\D/g, "").slice(-9);
        return orders.filter(
          (o) =>
            o.userEmail === session.user.email ||
            o.customer.email === session.user.email ||
            (last9(o.customer.phone) &&
              last9(o.customer.phone) === last9(session.user.phone)),
        );
      };
      return call("/orders/mine", null, localMine).then((r) =>
        Array.isArray(r) ? r : r.orders,
      );
    },

    async createMessage(payload) {
      if (!payload.name || !payload.phone || !payload.body)
        throw new Error("يرجى إكمال الحقول المطلوبة");
      seedDemoData();
      await wait(320);
      const messages = read(K.messages, []);
      const localCreate = async () => {
        const message = {
          id: "msg_" + Date.now().toString(36),
          name: payload.name,
          phone: payload.phone,
          email: payload.email || "",
          subject: payload.subject || "استفسار عام",
          body: payload.body,
          handled: false,
          createdAt: new Date().toISOString(),
        };
        messages.unshift(message);
        write(K.messages, messages);
        return { message };
      };
      return call("/messages", { method: "POST", body: payload }, localCreate);
    },

    /* admin */
    admin: {
      async summary() {
        seedDemoData();
        await wait();
        const orders = read(K.orders, []);
        const messages = read(K.messages, []);
        const store = content();
        const revenue = orders
          .filter((o) => o.status !== "canceled")
          .reduce((s, o) => s + o.total, 0);
        const localSummary = async () => ({
          orders: orders.length,
          pending: orders.filter((o) => o.status === "pending").length,
          revenue: Math.round(revenue * 100) / 100,
          messages: messages.length,
          unreadMessages: messages.filter((m) => !m.handled).length,
          products: store.products.length,
          categories: store.categories.length,
          branches: store.branches.length,
          reviews: store.reviews.length,
          offers: store.offers.length,
        });
        return call("/admin/summary", null, localSummary);
      },
      async listOrders() {
        seedDemoData();
        const local = async () => {
          await wait();
          return read(K.orders, []);
        };
        return call("/admin/orders", null, local).then((r) =>
          Array.isArray(r) ? r : r.orders,
        );
      },
      async updateOrderStatus(id, status) {
        const local = async () => {
          await wait(160);
          const orders = read(K.orders, []);
          const order = orders.find((o) => o.id === id);
          if (!order) throw new Error("not_found");
          order.status = status;
          write(K.orders, orders);
          return { order };
        };
        return call(
          "/admin/orders/" + id,
          { method: "PATCH", body: { status } },
          local,
        );
      },
      async listMessages() {
        seedDemoData();
        const local = async () => {
          await wait();
          return read(K.messages, []);
        };
        return call("/admin/messages", null, local).then((r) =>
          Array.isArray(r) ? r : r.messages,
        );
      },
      async markMessage(id) {
        const local = async () => {
          await wait(120);
          const messages = read(K.messages, []);
          const message = messages.find((m) => m.id === id);
          if (message) message.handled = true;
          write(K.messages, messages);
          return { message };
        };
        return call(
          "/admin/messages/" + id,
          { method: "PATCH", body: { handled: true } },
          local,
        );
      },

      /* every editable collection, for the dashboard */
      async listContent() {
        const local = async () => {
          await wait();
          const store = content();
          return {
            site: clone(store.site),
            categories: clone(store.categories),
            products: clone(store.products),
            branches: clone(store.branches),
            offers: clone(store.offers),
            reviews: clone(store.reviews),
          };
        };
        return call("/admin/content", null, local);
      },
      async saveItem(collection, payload) {
        if (!COLLECTIONS.includes(collection))
          throw new Error("unknown_collection");
        const local = async () => {
          await wait(160);
          const item = localUpsert(collection, payload);
          return { item };
        };
        return call(
          "/admin/" + collection,
          { method: payload.slug ? "PATCH" : "POST", body: payload },
          local,
        ).then((r) => (r && r.item ? r.item : r));
      },
      async removeItem(collection, slug) {
        if (!COLLECTIONS.includes(collection))
          throw new Error("unknown_collection");
        const local = async () => {
          await wait(140);
          return localRemove(collection, slug);
        };
        return call(
          "/admin/" + collection + "/" + encodeURIComponent(slug),
          { method: "DELETE" },
          local,
        );
      },
      async saveSite(patch) {
        const local = async () => {
          await wait(140);
          const store = content();
          store.site = Object.assign({}, store.site, patch);
          saveContent(store);
          return { site: store.site };
        };
        return call(
          "/admin/site",
          { method: "PATCH", body: patch },
          local,
        ).then((r) => (r && r.site ? r.site : r));
      },

      async reset() {
        localStorage.removeItem(K.orders);
        localStorage.removeItem(K.messages);
        localStorage.removeItem(K.seeded);
        localStorage.removeItem(K.content);
        localStorage.removeItem(K.cart);
        localStorage.removeItem(K.favorites);
        seedDemoData();
        return { ok: true };
      },
    },

    /* cart */
    cart: {
      read() {
        return read(K.cart, []);
      },
      write(items) {
        write(K.cart, items);
      },
      add(slug, qty) {
        const items = read(K.cart, []);
        const found = items.find((i) => i.slug === slug);
        if (found) found.qty += qty || 1;
        else items.push({ slug, qty: qty || 1 });
        write(K.cart, items);
        return items;
      },
      setQty(slug, qty) {
        let items = read(K.cart, []);
        if (qty <= 0) items = items.filter((i) => i.slug !== slug);
        else
          items.forEach((i) => {
            if (i.slug === slug) i.qty = qty;
          });
        write(K.cart, items);
        return items;
      },
      remove(slug) {
        const items = read(K.cart, []).filter((i) => i.slug !== slug);
        write(K.cart, items);
        return items;
      },
      clear() {
        write(K.cart, []);
      },
    },

    favorites: {
      read() {
        return read(K.favorites, []);
      },
      toggle(slug) {
        const list = read(K.favorites, []);
        const next = list.includes(slug)
          ? list.filter((s) => s !== slug)
          : list.concat(slug);
        write(K.favorites, next);
        return next;
      },
    },

    /* fired when another tab (the admin) rewrites the content store */
    onContentChange(handler) {
      window.addEventListener("storage", (e) => {
        if (e.key === K.content) handler();
      });
    },

    catalog: C,
  };

  window.SallatlyAPI = api;
})();
