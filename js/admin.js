/* Sallatly admin console */
(function () {
  const api = window.SallatlyAPI;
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
  const money = (n) => "SAR " + Number(n).toFixed(2);
  const dateAr = (iso) =>
    new Date(iso).toLocaleString("ar-SA", {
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

  async function refresh() {
    const [summary, orders, messages] = await Promise.all([
      api.admin.summary(),
      api.admin.listOrders(),
      api.admin.listMessages(),
    ]);

    $("#statGrid").innerHTML = [
      {
        label: "الطلبات",
        value: summary.orders,
        icon: "bag",
        color: "#135A42",
        bg: "#EDF4EE",
      },
      {
        label: "قيد المراجعة",
        value: summary.pending,
        icon: "truck",
        color: "#A9660B",
        bg: "#FFF2DF",
      },
      {
        label: "إجمالي المبيعات",
        value: money(summary.revenue),
        icon: "cash",
        color: "#0F5B3F",
        bg: "#E4F6EE",
      },
      {
        label: "رسائل غير مقروءة",
        value: summary.unreadMessages,
        icon: "mail",
        color: "#1B4C8F",
        bg: "#E8F1FF",
      },
    ]
      .map(
        (
          s,
        ) => `<div class="stat"><span class="ico" style="background:${s.bg};color:${s.color}"><svg><use href="#i-${s.icon}"/></svg></span>
          <span><small>${s.label}</small><strong>${s.value}</strong></span></div>`,
      )
      .join("");

    $("#ordersHint").textContent =
      `${summary.orders} طلب · ${summary.products} منتج · ${summary.branches} فروع`;

    $("#ordersBody").innerHTML = orders.length
      ? orders
          .map(
            (o) => `<tr>
        <td><span class="mono">${esc(o.orderNumber)}</span></td>
        <td><strong style="font-size:12.5px">${esc(o.customer.name)}</strong><div style="color:#6C7B73;font-size:11px">${esc(o.customer.phone)}</div><div style="color:#6C7B73;font-size:11px">${esc(o.customer.address)}</div></td>
        <td>${esc(o.customer.city)}</td>
        <td><div class="items">${o.items.map((i) => `${esc(i.nameAr)} × ${i.qty}`).join("<br />")}</div></td>
        <td><strong style="color:#0F5B3F">${money(o.total)}</strong><div style="font-size:10.5px;color:#6C7B73">${o.deliveryFee ? "توصيل " + money(o.deliveryFee) : "توصيل مجاني"}</div></td>
        <td>${o.paymentMethod === "card" ? "مدى" : "عند الاستلام"}</td>
        <td style="font-size:11px;color:#6C7B73;white-space:nowrap">${dateAr(o.createdAt)}</td>
        <td><span class="status ${o.status}">${statusAr(o.status)}</span>
          <div style="margin-top:6px"><select class="status-select" data-order="${esc(o.id)}">
            ${STATUSES.map((s) => `<option value="${s}" ${s === o.status ? "selected" : ""}>${statusAr(s)}</option>`).join("")}
          </select></div>
        </td>
      </tr>`,
          )
          .join("")
      : `<tr><td colspan="8" style="text-align:center;padding:34px;color:#6C7B73;font-weight:700">لا توجد طلبات بعد — جرّب إتمام طلب من المتجر.</td></tr>`;

    $("#messagesHint").textContent =
      `${summary.messages} رسالة · ${summary.unreadMessages} جديدة`;
    $("#messagesBody").innerHTML = messages.length
      ? messages
          .map(
            (m) => `<tr style="${m.handled ? "opacity:.55" : ""}">
        <td><strong style="font-size:12.5px">${esc(m.name)}</strong><div style="color:#6C7B73;font-size:11px">${esc(m.email || "")}</div></td>
        <td dir="ltr" style="text-align:right">${esc(m.phone)}</td>
        <td>${esc(m.subject)}</td>
        <td style="max-width:340px;font-size:11.5px;color:#33463D;line-height:1.8">${esc(m.body)}</td>
        <td style="font-size:11px;color:#6C7B73;white-space:nowrap">${dateAr(m.createdAt)}</td>
        <td>${m.handled ? '<span class="badge-soft">تمت المعالجة</span>' : `<button class="status-select" data-msg="${esc(m.id)}" type="button">تعليم كمقروءة</button>`}</td>
      </tr>`,
          )
          .join("")
      : `<tr><td colspan="6" style="text-align:center;padding:34px;color:#6C7B73;font-weight:700">لا توجد رسائل بعد.</td></tr>`;
  }

  document.addEventListener("click", async (e) => {
    const sel = e.target.closest("[data-msg]");
    if (sel) {
      await api.admin.markMessage(sel.getAttribute("data-msg"));
      await refresh();
    }
  });
  document.addEventListener("change", async (e) => {
    const sel = e.target.closest("[data-order]");
    if (sel) {
      await api.admin.updateOrderStatus(
        sel.getAttribute("data-order"),
        sel.value,
      );
      await refresh();
    }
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
  });

  document.addEventListener("DOMContentLoaded", () => {
    if (isAdmin()) showDashboard();
    else showLogin();
  });
})();
