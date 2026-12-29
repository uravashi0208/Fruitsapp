/**
 * routes/orders.js
 *
 * USER (optionalAuth — guest or logged-in):
 *   POST /api/orders                   place order
 *   GET  /api/orders/my                user's own orders   [JWT]
 *   GET  /api/orders/my/:id            single order        [JWT]
 *
 * ADMIN (JWT + admin role):
 *   GET    /api/admin/orders
 *   GET    /api/admin/orders/stats
 *   GET    /api/admin/orders/:id
 *   PATCH  /api/admin/orders/:id/status
 *   PATCH  /api/admin/orders/:id/payment  ← update payment status (webhook/manual)
 *   DELETE /api/admin/orders/:id
 */
const { Router } = require("express");
const orderService = require("../services/orderService");
const asyncHandler = require("../utils/asyncHandler");
const { orderRateLimiter } = require("../middleware/rateLimiter");
const { success, created, paginated, noContent } = require("../utils/response");
const {
  authenticate,
  requireAdmin,
  optionalAuth,
} = require("../middleware/auth");
const {
  orderSchema,
  updateOrderStatusSchema,
  updatePaymentStatusSchema,
  paginationSchema,
  validate,
} = require("../validations/schemas");

// ── Storefront ────────────────────────────────────────────────────────────────
const userRouter = Router();

/** POST /api/orders — place an order (guest or authenticated) */
userRouter.post(
  "/",
  orderRateLimiter,
  optionalAuth,
  asyncHandler(async (req, res) => {
    const data = validate(orderSchema, req.body);
    const userId = req.user?.uid || null;
    // The browser can claim anything: every order starts unpaid and is confirmed with Stripe.
    const claimed = data.payment || {};
    if (data.payment) data.payment = { ...claimed, status: "pending" };
    let order = await orderService.createOrder(data, userId);
    const pi = String(claimed.transactionId || "");
    if (claimed.status === "paid" && pi.startsWith("pi_")) {
      try {
        await require("../services/paymentVerify").confirmStripe(order.id, pi);
        order = await orderService.getOrder(order.id);
      } catch (e) {
        console.error("[orders] payment not verified:", e.message);
      }
    }
    created(res, order, "Order placed successfully");
  }),
);

/** GET /api/orders/my — list current user's orders */
userRouter.get(
  "/my",
  authenticate,
  asyncHandler(async (req, res) => {
    const orders = await orderService.getUserOrders(req.user.uid);
    success(res, orders);
  }),
);

/** GET /api/orders/my/:id — single order (ownership-checked) */
userRouter.get(
  "/my/:id",
  authenticate,
  asyncHandler(async (req, res) => {
    const order = await orderService.getOrder(req.params.id);
    if (order.userId !== req.user.uid)
      return res
        .status(403)
        .json({ success: false, message: "Access denied." });
    success(res, order);
  }),
);

/** POST /api/orders/my/:id/cancel — cancel own order */
userRouter.post(
  "/my/:id/cancel",
  authenticate,
  asyncHandler(async (req, res) => {
    const order = await orderService.cancelOrder(req.params.id, req.user.uid);
    success(res, order, "Order cancelled successfully.");
  }),
);

/** GET /api/orders/lookup?email= — guest order lookup */
userRouter.get(
  "/lookup",
  orderRateLimiter,
  authenticate,
  asyncHandler(async (req, res) => {
    const { email } = req.user; // only your own e-mail
    const orders = await orderService.getOrdersByEmail(email);
    success(res, orders);
  }),
);

// ── Admin ─────────────────────────────────────────────────────────────────────
const adminRouter = Router();
adminRouter.use(authenticate, requireAdmin);

/** GET /api/admin/orders?page&limit&status&search&paymentMethod */
adminRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const q = validate(paginationSchema, req.query);

    const result = await orderService.listOrders({
      page: q.page,
      limit: q.limit,
      status: q.status || "",
      paymentStatus: q.paymentStatus || "",
      search: q.search || "",
      paymentMethod: q.paymentMethod || "",
      sortDir: q.sortDir || "desc",
    });
    paginated(res, result.orders, {
      page: result.page,
      limit: result.limit,
      total: result.total,
    });
  }),
);

/** GET /api/admin/orders/sales/daily?days=30 — zero-filled daily revenue series for charts */
adminRouter.get(
  "/sales/daily",
  asyncHandler(async (req, res) => {
    success(res, await orderService.getDailySales({ days: req.query.days }));
  }),
);

/** GET /api/admin/orders/export.csv?status&paymentStatus&paymentMethod&search — CSV download */
adminRouter.get(
  "/export.csv",
  asyncHandler(async (req, res) => {
    const { status = "", paymentStatus = "", paymentMethod = "", search = "" } = req.query;
    const csv = await orderService.exportOrdersCsv({ status, paymentStatus, paymentMethod, search });
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="orders-${new Date().toISOString().slice(0, 10)}.csv"`,
    );
    res.send(csv);
  }),
);

/** GET /api/admin/orders/stats */
adminRouter.get(
  "/stats",
  asyncHandler(async (req, res) => {
    success(res, await orderService.getOrderStats());
  }),
);

/** GET /api/admin/orders/:id */
adminRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    success(res, await orderService.getOrder(req.params.id));
  }),
);

/** PATCH /api/admin/orders/:id/status — update fulfilment status */
adminRouter.patch(
  "/:id/status",
  asyncHandler(async (req, res) => {
    const data = validate(updateOrderStatusSchema, req.body);
    const order = await orderService.updateOrderStatus(req.params.id, data);
    success(res, order, "Order status updated");
  }),
);

/** PATCH /api/admin/orders/:id/payment — update payment status manually */
adminRouter.patch(
  "/:id/payment",
  asyncHandler(async (req, res) => {
    const data = validate(updatePaymentStatusSchema, req.body);
    const order = await orderService.updatePaymentStatus(req.params.id, data);
    success(res, order, "Payment status updated");
  }),
);

/** DELETE /api/admin/orders/:id */
adminRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await orderService.deleteOrder(req.params.id);
    noContent(res, "Order deleted");
  }),
);

module.exports = { userRouter, adminRouter };
