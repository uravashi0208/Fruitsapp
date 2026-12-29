const { db } = require('../config/firebase');
const orderService = require('./orderService');
const stripeService = require('./stripeService');

/** Mark paid only if the amount covers the order total. */
const markPaid = async (orderId, amount, transactionId, note) => {
  const order = await orderService.getOrder(orderId);
  // Checkout charges subtotal + shipping (no tax), priced by the server.
  const due = Number(order.subtotal) + Number(order.shipping);
  if (!(Number(amount) + 0.01 >= due)) throw new Error(`Amount ${amount} < amount due ${due}`);
  const used = await db.collection('orders').where('paymentDetails.transactionId', '==', transactionId).limit(2).get();
  if (used.docs.some((d) => d.id !== orderId)) throw new Error('Payment already used for another order');
  await orderService.updatePaymentStatus(orderId, { paymentStatus: 'paid', transactionId, note });
};

const confirmStripe = async (orderId, paymentIntentId) => {
  const intent = await stripeService.retrievePaymentIntent(paymentIntentId);
  if (intent.status !== 'succeeded') throw new Error('Payment not completed');
  // the order was saved with this id already, so the reuse check ignores itself
  await markPaid(orderId, intent.amount / 100, intent.id, 'Stripe payment verified');
};

module.exports = { markPaid, confirmStripe };
