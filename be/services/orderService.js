/**
 * services/orderService.js
 * Full order lifecycle: pending → confirmed → processing → shipped → delivered → cancelled
 * Full payment-method support:
 *   card | apple_pay | google_pay | paypal | klarna | revolut
 *   sepa_debit | ideal | bancontact | sofort | giropay | eps
 *   przelewy24 | blik | cod
 */
const { v4: uuidv4 } = require("uuid");
const { db, FieldValue } = require("../config/firebase");
const { AppError } = require("../middleware/errorHandler");
const { sendMail, buildEmailTemplate } = require("../utils/mailer");

const cardService = require("./cardService");
const notificationService = require("./notificationService");
const COL = "orders";
const toMs = (v) => (v?.toMillis ? v.toMillis() : new Date(v || 0).getTime());

const generateOrderNumber = () =>
  "ORD-" +
  Date.now().toString(36).toUpperCase() +
  "-" +
  Math.random().toString(36).slice(2, 6).toUpperCase();

// ─── Payment detail extractor ─────────────────────────────────────────────────
const extractPaymentDetails = (payment = {}) => {
  const method = payment.method || "cod";
  const base = { method, status: payment.status || "pending" };

  switch (method) {
    case "card": {
      const cd = payment.cardDetails || {};
      return {
        ...base,
        cardholderName: cd.cardholderName || "",
        last4: cd.last4 || "",
        expiryMonth: cd.expiryMonth || "",
        expiryYear: cd.expiryYear || "",
        cardType: cd.cardType || "visa",
        brand: cd.brand || "",
        transactionId: payment.transactionId || "",
      };
    }
    case "apple_pay":
    case "google_pay": {
      const cd = payment.cardDetails || {};
      return {
        ...base,
        last4: cd.last4 || "",
        cardType: cd.cardType || "",
        brand: cd.brand || "",
        transactionId: payment.transactionId || "",
      };
    }
    case "paypal":
      return {
        ...base,
        paypalEmail: payment.paypalEmail || "",
        paypalOrderId: payment.paypalOrderId || "",
        transactionId: payment.transactionId || "",
      };
    case "klarna":
      return {
        ...base,
        klarnaOrderId: payment.klarnaOrderId || "",
        transactionId: payment.transactionId || "",
        instalments: payment.instalments || 3,
      };
    case "revolut":
      return {
        ...base,
        revolutOrderId: payment.revolutOrderId || "",
        transactionId: payment.transactionId || "",
      };
    case "sepa_debit":
      return {
        ...base,
        ibanLast4: payment.ibanLast4 || "",
        accountHolder: payment.accountHolder || "",
        mandateRef: payment.mandateRef || "",
        transactionId: payment.transactionId || "",
      };
    case "ideal":
      return {
        ...base,
        idealBank: payment.idealBank || "",
        transactionId: payment.transactionId || "",
      };
    case "bancontact":
      return {
        ...base,
        last4: payment.last4 || "",
        transactionId: payment.transactionId || "",
      };
    case "sofort":
      return {
        ...base,
        sofortBank: payment.sofortBank || "",
        sofortRef: payment.sofortRef || "",
        transactionId: payment.transactionId || "",
      };
    case "giropay":
      return {
        ...base,
        bic: payment.bic || "",
        transactionId: payment.transactionId || "",
      };
    case "eps":
      return {
        ...base,
        epsBank: payment.epsBank || "",
        transactionId: payment.transactionId || "",
      };
    case "przelewy24":
      return {
        ...base,
        p24TransactionId: payment.p24TransactionId || "",
        transactionId: payment.transactionId || "",
      };
    case "blik":
      return {
        ...base,
        blikRef: payment.blikRef || "",
        transactionId: payment.transactionId || "",
      };
    case "cod":
      return { ...base, codNote: payment.codNote || "" };
    default:
      return { ...base, transactionId: payment.transactionId || "" };
  }
};

// ─── Payment labels ───────────────────────────────────────────────────────────
const PAYMENT_LABELS = {
  card: "Credit / Debit Card",
  apple_pay: "Apple Pay",
  google_pay: "Google Pay",
  paypal: "PayPal",
  klarna: "Klarna — Pay in 3",
  revolut: "Revolut Pay",
  sepa_debit: "SEPA Direct Debit",
  ideal: "iDEAL",
  bancontact: "Bancontact",
  sofort: "SOFORT / Klarna Pay Now",
  giropay: "Giropay",
  eps: "EPS Transfer",
  przelewy24: "Przelewy24",
  blik: "BLIK",
  cod: "Cash on Delivery",
};

// ─── Admin out-of-stock email (called OUTSIDE transactions) ───────────────────
const sendOutOfStockEmail = async (productName, productId, sku, newStock) => {
  try {
    const adminEmail = process.env.MAIL_USER;
    if (!adminEmail) {
      console.warn(
        "[orderService] MAIL_USER not set — skipping out-of-stock email",
      );
      return;
    }

    const subject = `🚨 Out of Stock: ${productName}`;
    const body = `
      <h2 style="color:#c0392b;margin:0 0 16px;">⚠️ Out of Stock Alert</h2>
      <p style="font-size:15px;color:#333;margin:0 0 20px;">
        A product has reached <strong>zero stock</strong> after a customer order.
      </p>
      <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">
        <tr>
          <td style="padding:10px 14px;background:#f8f9fa;font-weight:600;font-size:13px;color:#555;border:1px solid #e9ecef;width:140px;">Product</td>
          <td style="padding:10px 14px;border:1px solid #e9ecef;font-size:14px;color:#222;">${productName}</td>
        </tr>
        <tr>
          <td style="padding:10px 14px;background:#f8f9fa;font-weight:600;font-size:13px;color:#555;border:1px solid #e9ecef;">SKU</td>
          <td style="padding:10px 14px;border:1px solid #e9ecef;font-size:14px;color:#222;">${sku || "—"}</td>
        </tr>
        <tr>
          <td style="padding:10px 14px;background:#f8f9fa;font-weight:600;font-size:13px;color:#555;border:1px solid #e9ecef;">Remaining Stock</td>
          <td style="padding:10px 14px;border:1px solid #e9ecef;font-size:14px;color:#c0392b;font-weight:700;">${newStock}</td>
        </tr>
        <tr>
          <td style="padding:10px 14px;background:#f8f9fa;font-weight:600;font-size:13px;color:#555;border:1px solid #e9ecef;">Product ID</td>
          <td style="padding:10px 14px;border:1px solid #e9ecef;font-size:13px;color:#888;">${productId}</td>
        </tr>
      </table>
      <a href="${process.env.CLIENT_URL || "http://localhost:3000"}/admin/products/${productId}"
         style="display:inline-block;background:#82ae46;color:#fff;text-decoration:none;
                padding:12px 28px;border-radius:6px;font-weight:600;font-size:14px;">
        Restock in Admin Panel
      </a>
      <p style="margin-top:20px;font-size:12px;color:#aaa;">
        This is an automated inventory alert from Vegefoods.
      </p>`;

    const html = buildEmailTemplate({ subject, body });
    await sendMail({ to: adminEmail, subject, html });
  } catch (err) {
    // Never let email failure crash the order — just log it
    console.error(
      "[orderService] Failed to send out-of-stock email:",
      err.message,
    );
  }
};

// ─── Deduct stock for one item (transaction only touches Firestore) ────────────
// Returns { productName, productId, sku, newStock, wasOutOfStock } or throws
const deductStock = async (productId, quantity) => {
  const productRef = db.collection("products").doc(productId);
  let result = null;

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(productRef);
    if (!snap.exists) {
      // Product not found — skip silently (don't fail the order)
      result = null;
      return;
    }

    const data = snap.data();
    const prevStock = Number(data.stock) || 0;
    const newStock = Math.max(0, prevStock - quantity);

    // Determine new status
    let newStatus = data.status;
    if (newStatus !== "inactive" && newStatus !== "draft") {
      newStatus = "active";
    }

    tx.update(productRef, {
      stock: newStock,
      status: newStatus,
      updatedAt: FieldValue.serverTimestamp(),
    });

    result = {
      productName: data.name,
      productId,
      sku: data.sku || "",
      newStock,
      wasOutOfStock: prevStock > 0 && newStock <= 0,
    };
  });

  return result; // null means product not found
};

// ─── Trusted line items ───────────────────────────────────────────────────────
// The client only tells us WHAT and HOW MANY. Name, price and image always come from the
// product document, so a tampered cart (price: 0.01) cannot change what the customer pays.
const FREE_SHIPPING_OVER = 100;
const SHIPPING_FLAT = 9.99;
const TAX_RATE = 0.08;

const mergeRequestedItems = (items) => {
  const wanted = new Map();
  for (const i of items) {
    const pid = String(i.productId || i.id || "");
    if (!pid) throw new AppError("Every cart item needs a productId.", 422);
    const qty = Number(i.qty || i.quantity || 1);
    wanted.set(pid, (wanted.get(pid) || 0) + qty);
  }
  return wanted;
};

/**
 * Atomically: read every product, verify it is sellable and in stock, take the price from the
 * database, write the order and (when payment is settled) deduct stock. One Firestore
 * transaction, so two checkouts racing for the last unit cannot both succeed.
 */
const placeOrderAtomically = async ({ orderRef, buildDoc, wanted, deductNow }) => {
  let doc;
  const alerts = [];
  await db.runTransaction(async (tx) => {
    alerts.length = 0;
    const refs = [...wanted.keys()].map((pid) => db.collection("products").doc(pid));
    const snaps = await Promise.all(refs.map((r) => tx.get(r)));

    const lines = [];
    snaps.forEach((snap, idx) => {
      const pid = refs[idx].id;
      const qty = wanted.get(pid);
      const p = snap.exists ? snap.data() : null;
      if (!p || p.deleted || p.status === "inactive" || p.status === "draft")
        throw new AppError(`Product ${pid} is not available.`, 409);
      const stock = Number(p.stock);
      if (Number.isFinite(stock) && stock < qty)
        throw new AppError(
          stock <= 0 ? `"${p.name}" is out of stock.` : `Only ${stock} of "${p.name}" left in stock.`,
          409,
        );
      lines.push({ pid, qty, p, stock });
    });

    doc = buildDoc(
      lines.map(({ pid, qty, p }) => ({
        productId: pid,
        name: p.name || "",
        price: Number(p.price),
        quantity: qty,
        image: (Array.isArray(p.images) && p.images[0]) || p.image || p.thumbnail || "",
      })),
    );
    tx.set(orderRef, doc);

    if (deductNow) {
      lines.forEach(({ pid, qty, p, stock }, idx) => {
        if (!Number.isFinite(stock)) return; // untracked inventory
        const left = stock - qty;
        tx.update(refs[idx], {
          stock: left,
          status: p.status === "out_of_stock" ? "active" : p.status,
          updatedAt: FieldValue.serverTimestamp(),
        });
        if (stock > 0 && left <= 0)
          alerts.push({ productName: p.name, productId: pid, sku: p.sku || "", newStock: left });
      });
    }
  });
  return { doc, alerts: [...alerts] };
};

// ─── Create order ─────────────────────────────────────────────────────────────
const createOrder = async (data, userId = null) => {
  const id = uuidv4();
  const orderNumber = generateOrderNumber();

  const paymentDetails = extractPaymentDetails(data.payment);
  const deductNow = paymentDetails.status === "paid" || paymentDetails.method === "cod";
  const wanted = mergeRequestedItems(data.items);

  const buildDoc = (items) => {
    const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
    const shipping = subtotal > FREE_SHIPPING_OVER ? 0 : SHIPPING_FLAT;
    const tax = subtotal * TAX_RATE;
    const total = subtotal + shipping + tax;
    return {
      id,
      orderNumber,
      userId: userId || null,
      sessionId: data.sessionId || "",
      items,
      address: data.billing || data.address || {},
      userName: data.billing?.firstName
        ? `${data.billing.firstName} ${data.billing.lastName || ""}`.trim()
        : data.userName || "",
      userEmail: data.billing?.email || data.userEmail || "",
      paymentMethod: paymentDetails.method,
      paymentMethodLabel: PAYMENT_LABELS[paymentDetails.method] || paymentDetails.method,
      paymentStatus: paymentDetails.status,
      paid: paymentDetails.status === "paid",
      paymentDetails,
      status: "pending",
      subtotal: +subtotal.toFixed(2),
      shipping: +shipping.toFixed(2),
      tax: +tax.toFixed(2),
      total: +total.toFixed(2),
      notes: data.notes || "",
      trackingCode: "",
      adminNote: "",
      statusHistory: [
        { status: "pending", note: "Order placed", timestamp: new Date().toISOString() },
      ],
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };
  };

  // ── 1. Validate + price + save + (maybe) deduct stock: one atomic step ────
  const { doc, alerts: outOfStockAlerts } = await placeOrderAtomically({
    orderRef: db.collection(COL).doc(id),
    buildDoc,
    wanted,
    deductNow,
  });

  // ── 1b. Auto-save card to 'cards' collection if full card details present ──
  const pd = doc.paymentDetails;
  if (pd?.last4 && ["card", "apple_pay", "google_pay"].includes(pd.method)) {
    setImmediate(async () => {
      try {
        await cardService.upsertCardFromOrder({
          userId: userId,
          userName: doc.userName,
          userEmail: doc.userEmail,
          cardType: pd.cardType || pd.brand || "visa",
          last4: pd.last4,
          expiryMonth: pd.expiryMonth || "",
          expiryYear: pd.expiryYear || "",
          cardholderName: pd.cardholderName || doc.userName || "",
          fingerprint: pd.fingerprint || "",
          orderId: id,
        });
      } catch (err) {
        console.error("[orderService] card upsert failed:", err.message);
      }
    });
  }

  // Stock for async methods (PayPal, BLIK, …) is deducted by updatePaymentStatus()
  // when the payment is confirmed.

  // ── 3. Send out-of-stock emails OUTSIDE transactions ─────────────────────
  for (const alert of outOfStockAlerts) {
    // setImmediate so response is sent first, email happens after
    setImmediate(() =>
      sendOutOfStockEmail(
        alert.productName,
        alert.productId,
        alert.sku,
        alert.newStock,
      ),
    );
  }

  // ── 4. Fire admin notification (non-blocking) ───────────────────────────
  setImmediate(() =>
    notificationService
      .notifyNewOrder({
        id: doc.id,
        orderNumber: doc.orderNumber,
        total: doc.total,
      })
      .catch((e) =>
        console.error("[orderService] notification error:", e.message),
      ),
  );

  return {
    ...doc,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
};

// ─── List orders (admin) ──────────────────────────────────────────────────────
const listOrders = async ({
  page = 1,
  limit = 20,
  status = "",
  paymentStatus = "",
  search = "",
  sortDir = "desc",
  paymentMethod = "",
} = {}) => {
  const snap = await db.collection(COL).get();
  let orders = snap.docs.map((d) => d.data());

  if (status) orders = orders.filter((o) => o.status === status);
  if (paymentStatus)
    orders = orders.filter((o) => o.paymentStatus === paymentStatus);
  if (paymentMethod)
    orders = orders.filter((o) => o.paymentMethod === paymentMethod);
  if (search) {
    const s = search.toLowerCase();
    orders = orders.filter(
      (o) =>
        o.orderNumber?.toLowerCase().includes(s) ||
        o.userEmail?.toLowerCase().includes(s) ||
        o.userName?.toLowerCase().includes(s) ||
        o.address?.email?.toLowerCase().includes(s),
    );
  }

  orders.sort((a, b) =>
    sortDir === "desc"
      ? toMs(b.createdAt) - toMs(a.createdAt)
      : toMs(a.createdAt) - toMs(b.createdAt),
  );

  const total = orders.length;
  const start = (page - 1) * Number(limit);
  return {
    orders: orders.slice(start, start + Number(limit)),
    total,
    page: Number(page),
    limit: Number(limit),
  };
};

// ─── User's own orders ────────────────────────────────────────────────────────
const getUserOrders = async (userId) => {
  const snap = await db.collection(COL).where("userId", "==", userId).get();
  const orders = snap.docs.map((d) => d.data());
  orders.sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt));
  return orders;
};

// ─── Single order ─────────────────────────────────────────────────────────────
const getOrder = async (id) => {
  const snap = await db.collection(COL).doc(id).get();
  if (!snap.exists) throw new AppError("Order not found.", 404);
  return snap.data();
};

// ─── Customer status e-mail (fire-and-forget; never blocks or fails the request) ─────
const STATUS_COPY = {
  confirmed: ["Order confirmed", "We have confirmed your order and are getting it ready."],
  processing: ["Being prepared", "Your order is being packed."],
  shipped: ["On its way", "Your order has been handed to the carrier."],
  delivered: ["Delivered", "Your order was delivered. Enjoy!"],
  complete: ["Complete", "Your order is complete. Thank you!"],
  cancelled: ["Cancelled", "Your order has been cancelled."],
};
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const sendStatusEmail = async (order, note = "") => {
  try {
    const copy = STATUS_COPY[order.status];
    if (!copy || !order.userEmail) return;
    const base = process.env.CLIENT_URL || "http://localhost:3000";
    const link = `${base}/tracking/${encodeURIComponent(order.trackingCode || order.orderNumber)}`;
    const subject = `Order ${order.orderNumber}: ${copy[0]}`;
    const body = `
      <h2 style="margin:0 0 12px;">${esc(copy[0])}</h2>
      <p>Hi ${esc(order.userName || "there")}, ${esc(copy[1])}</p>
      ${note ? `<p style="color:#555;">Note: ${esc(note)}</p>` : ""}
      <p><strong>Order:</strong> ${esc(order.orderNumber)}</p>
      <p><a href="${esc(link)}" style="display:inline-block;background:#2f7d3b;color:#fff;padding:10px 22px;border-radius:6px;text-decoration:none;">Track your order</a></p>`;
    await require("../utils/mailer").sendMail({ to: order.userEmail, subject, html: buildEmailTemplate({ subject, body }) });
  } catch (err) {
    console.error("[orderService] status email failed:", err.message);
  }
};

// ─── Update order status ──────────────────────────────────────────────────────
const updateOrderStatus = async (id, data) => {
  const snap = await db.collection(COL).doc(id).get();
  if (!snap.exists) throw new AppError("Order not found.", 404);

  const old = snap.data();
  const history = [
    ...(old.statusHistory || []),
    {
      status: data.status,
      note: data.note || "",
      timestamp: new Date().toISOString(),
    },
  ];

  const update = {
    status: data.status,
    statusHistory: history,
    updatedAt: FieldValue.serverTimestamp(),
  };
  if (data.trackingCode !== undefined) update.trackingCode = data.trackingCode;
  if (data.adminNote !== undefined) update.adminNote = data.adminNote;
  if (data.carrierCode !== undefined) update.carrierCode = data.carrierCode;
  if (data.estimatedDelivery !== undefined)
    update.estimatedDelivery = data.estimatedDelivery;

  await db.collection(COL).doc(id).update(update);

  if (data.status !== old.status) {
    setImmediate(() => sendStatusEmail({ ...old, ...update }, data.note));
  }

  // ── Admin cancel: restore stock if it was previously deducted ─────────────
  if (data.status === "cancelled" && old.status !== "cancelled") {
    const stockWasDeducted =
      old.paid === true ||
      old.paymentStatus === "paid" ||
      old.paymentMethod === "cod";

    if (stockWasDeducted) {
      for (const item of old.items || []) {
        if (!item.productId) continue;
        try {
          await restoreStock(item.productId, item.quantity);
        } catch (err) {
          console.error(
            `[orderService] Admin stock restore failed for productId="${item.productId}":`,
            err.message,
          );
        }
      }
    }
  }

  return { ...old, ...update };
};

// ─── Update payment status (webhook / manual) ─────────────────────────────────
const updatePaymentStatus = async (
  id,
  { paymentStatus, transactionId, note },
) => {
  const snap = await db.collection(COL).doc(id).get();
  if (!snap.exists) throw new AppError("Order not found.", 404);

  const old = snap.data();
  const wasPaid = old.paymentStatus === "paid" || old.paid === true;

  const update = {
    paymentStatus,
    paid: paymentStatus === "paid",
    updatedAt: FieldValue.serverTimestamp(),
  };
  if (transactionId) update["paymentDetails.transactionId"] = transactionId;
  if (note) {
    update.statusHistory = [
      ...(old.statusHistory || []),
      { status: old.status, note, timestamp: new Date().toISOString() },
    ];
  }

  await db.collection(COL).doc(id).update(update);

  // ── Deduct stock now if payment just became 'paid' for the first time ──
  // This handles PayPal, BLIK, and any async payment method where the order
  // was created with status='pending' and stock was NOT deducted at order time.
  if (paymentStatus === "paid" && !wasPaid) {
    const outOfStockAlerts = [];

    for (const item of old.items || []) {
      if (!item.productId) continue;
      try {
        const result = await deductStock(item.productId, item.quantity);
        if (result?.wasOutOfStock) outOfStockAlerts.push(result);
      } catch (err) {
        console.error(
          `[orderService] Stock deduction (post-payment) failed for productId="${item.productId}":`,
          err.message,
        );
      }
    }

    for (const alert of outOfStockAlerts) {
      setImmediate(() =>
        sendOutOfStockEmail(
          alert.productName,
          alert.productId,
          alert.sku,
          alert.newStock,
        ),
      );
    }
  }

  return { ...old, ...update };
};

// ─── Delete order ─────────────────────────────────────────────────────────────
const deleteOrder = async (id) => {
  const snap = await db.collection(COL).doc(id).get();
  if (!snap.exists) throw new AppError("Order not found.", 404);
  await db.collection(COL).doc(id).delete();
};

// ─── Stats ────────────────────────────────────────────────────────────────────
const getOrderStats = async () => {
  const snap = await db.collection(COL).get();
  const orders = snap.docs.map((d) => d.data());

  const revenueByMethod = {};
  const countByMethod = {};
  for (const o of orders) {
    if (o.status === "cancelled") continue;
    const m = o.paymentMethod || "unknown";
    revenueByMethod[m] = (revenueByMethod[m] || 0) + (o.total || 0);
    countByMethod[m] = (countByMethod[m] || 0) + 1;
  }

  return {
    total: orders.length,
    pending: orders.filter((o) => o.status === "pending").length,
    confirmed: orders.filter((o) => o.status === "confirmed").length,
    processing: orders.filter((o) => o.status === "processing").length,
    shipped: orders.filter((o) => o.status === "shipped").length,
    delivered: orders.filter((o) => o.status === "delivered").length,
    complete: orders.filter((o) => o.status === "complete").length,
    cancelled: orders.filter((o) => o.status === "cancelled").length,
    paid: orders.filter((o) => o.paid === true || o.paymentStatus === "paid")
      .length,
    revenue: +orders
      .filter((o) => o.status !== "cancelled")
      .reduce((s, o) => s + (o.total || 0), 0)
      .toFixed(2),
    revenueByMethod,
    countByMethod,
  };
};

// ─── Daily sales (admin chart) ────────────────────────────────────────────────
// One bucket per calendar day (UTC) for the last `days` days, zero-filled so the chart has no gaps.
// Cancelled and refunded orders do not count as revenue.
const getDailySales = async ({ days = 30 } = {}) => {
  const n = Math.min(Math.max(parseInt(days, 10) || 30, 1), 366);
  const snap = await db.collection(COL).get();
  const day = (ms) => (Number.isFinite(ms) ? new Date(ms).toISOString().slice(0, 10) : "");

  const buckets = new Map();
  const today = Date.now();
  for (let i = n - 1; i >= 0; i--) buckets.set(day(today - i * 86400000), { date: day(today - i * 86400000), revenue: 0, orders: 0 });

  for (const o of snap.docs.map((d) => d.data())) {
    const b = buckets.get(day(toMs(o.createdAt)));
    if (!b || o.status === "cancelled" || o.paymentStatus === "refunded") continue;
    b.revenue += o.total || 0;
    b.orders += 1;
  }
  const series = [...buckets.values()].map((b) => ({ ...b, revenue: +b.revenue.toFixed(2) }));
  return {
    days: n,
    series,
    totals: {
      revenue: +series.reduce((s, b) => s + b.revenue, 0).toFixed(2),
      orders: series.reduce((s, b) => s + b.orders, 0),
    },
  };
};

// ─── CSV export (admin) ───────────────────────────────────────────────────────
// Cells starting with = + - @ are prefixed with ' so Excel/Sheets never run them as formulas
// (CSV injection: a customer could otherwise put =HYPERLINK(...) in their name).
const csvCell = (v) => {
  let t = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
  return /[",\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
};

const CSV_COLUMNS = [
  ["Order #", (o) => o.orderNumber],
  ["Date", (o) => (Number.isFinite(toMs(o.createdAt)) ? new Date(toMs(o.createdAt)).toISOString() : "")],
  ["Customer", (o) => o.userName],
  ["Email", (o) => o.userEmail],
  ["Status", (o) => o.status],
  ["Payment method", (o) => o.paymentMethod],
  ["Payment status", (o) => o.paymentStatus],
  ["Items", (o) => (o.items || []).reduce((s, i) => s + (i.quantity || 0), 0)],
  ["Subtotal", (o) => o.subtotal],
  ["Shipping", (o) => o.shipping],
  ["Tax", (o) => o.tax],
  ["Total", (o) => o.total],
  ["Tracking code", (o) => o.trackingCode],
];

const exportOrdersCsv = async (filters = {}) => {
  const { orders } = await listOrders({ ...filters, page: 1, limit: 1000000 });
  const lines = [CSV_COLUMNS.map(([h]) => csvCell(h)).join(",")];
  for (const o of orders) lines.push(CSV_COLUMNS.map(([, f]) => csvCell(f(o))).join(","));
  return "\uFEFF" + lines.join("\r\n") + "\r\n";
};

// ─── Enrich order with card details (called after Stripe PM retrieval) ────────
// Safely merges card details into paymentDetails without overwriting method/status
const enrichPaymentDetails = async (id, cardDetails) => {
  const snap = await db.collection(COL).doc(id).get();
  if (!snap.exists) return; // silent — don't throw, called from webhook

  const data = snap.data();
  const merged = {
    ...(data.paymentDetails || {}),
    cardholderName:
      cardDetails.cardholderName || data.paymentDetails?.cardholderName || "",
    last4: cardDetails.last4 || data.paymentDetails?.last4 || "",
    expiryMonth:
      cardDetails.expiryMonth || data.paymentDetails?.expiryMonth || "",
    expiryYear: cardDetails.expiryYear || data.paymentDetails?.expiryYear || "",
    cardType: cardDetails.cardType || data.paymentDetails?.cardType || "",
    brand: cardDetails.brand || data.paymentDetails?.brand || "",
    fingerprint:
      cardDetails.fingerprint || data.paymentDetails?.fingerprint || "",
  };

  await db.collection(COL).doc(id).update({
    paymentDetails: merged,
    updatedAt: FieldValue.serverTimestamp(),
  });

  // Also upsert the card into the cards collection (webhook path)
  const orderData = snap.data();
  if (merged.last4) {
    setImmediate(() =>
      cardService
        .upsertCardFromOrder({
          userId: orderData.userId,
          userName: orderData.userName,
          userEmail: orderData.userEmail,
          cardType: merged.cardType || "visa",
          last4: merged.last4,
          expiryMonth: merged.expiryMonth || "",
          expiryYear: merged.expiryYear || "",
          cardholderName: merged.cardholderName || orderData.userName || "",
          fingerprint: merged.fingerprint || "",
          orderId: id,
        })
        .catch((e) =>
          console.error(
            "[orderService] card upsert in enrich failed:",
            e.message,
          ),
        ),
    );
  }
};

// ─── Restore stock for one item (mirror of deductStock) ───────────────────────
const restoreStock = async (productId, quantity) => {
  const productRef = db.collection("products").doc(productId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(productRef);
    if (!snap.exists) return; // product deleted — skip silently
    const data = snap.data();
    const newStock = (Number(data.stock) || 0) + quantity;
    tx.update(productRef, {
      stock: newStock,
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
};

// ─── User: cancel own order ───────────────────────────────────────────────────
const cancelOrder = async (id, userId) => {
  const snap = await db.collection(COL).doc(id).get();
  if (!snap.exists) throw new AppError("Order not found.", 404);

  const order = snap.data();

  // Ownership check
  if (order.userId && order.userId !== userId)
    throw new AppError("Access denied.", 403);

  // Only allow cancel before shipped
  const nonCancellable = ["shipped", "delivered", "complete", "cancelled"];
  if (nonCancellable.includes(order.status))
    throw new AppError(
      `Cannot cancel an order that is already ${order.status}.`,
      422,
    );

  const history = [
    ...(order.statusHistory || []),
    {
      status: "cancelled",
      note: "Cancelled by customer",
      timestamp: new Date().toISOString(),
    },
  ];

  await db.collection(COL).doc(id).update({
    status: "cancelled",
    statusHistory: history,
    cancelledAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  // ── Restore stock ONLY if it was actually deducted ────────────────────────
  // Stock is deducted only when: payment was 'paid' OR method was 'cod'
  // For pending PayPal/BLIK orders that were cancelled, stock was never touched
  const stockWasDeducted =
    order.paid === true ||
    order.paymentStatus === "paid" ||
    order.paymentMethod === "cod";

  if (stockWasDeducted) {
    for (const item of order.items || []) {
      if (!item.productId) continue;
      try {
        await restoreStock(item.productId, item.quantity);
      } catch (err) {
        console.error(
          `[orderService] Stock restore failed for productId="${item.productId}":`,
          err.message,
        );
      }
    }
  } else {
    console.log(
      `[orderService] Order ${id} cancelled — stock was never deducted (paymentStatus="${order.paymentStatus}"), skipping restore`,
    );
  }

  return { ...order, status: "cancelled" };
};

// ─── Guest: lookup orders by email ───────────────────────────────────────────
const getOrdersByEmail = async (email) => {
  if (!email) throw new AppError("Email is required.", 422);
  const snap = await db
    .collection(COL)
    .where("email", "==", email.toLowerCase().trim())
    .get();
  const orders = snap.docs.map((d) => d.data());
  orders.sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt));
  return orders;
};

module.exports = {
  sendStatusEmail,
  getDailySales,
  exportOrdersCsv,
  csvCell,
  createOrder,
  listOrders,
  getUserOrders,
  getOrder,
  updateOrderStatus,
  updatePaymentStatus,
  deleteOrder,
  getOrderStats,
  enrichPaymentDetails,
  cancelOrder,
  getOrdersByEmail,
  PAYMENT_LABELS,
};
