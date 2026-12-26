import { test } from "node:test";
import assert from "node:assert/strict";
import {
  canOpenCheckout, isMatchingPayment, normalizeCoupon, pendingPurchase, formatPaise,
  formatDate, checkoutHref,
} from "../src/features/enrollment/utils/checkout.ts";

const order = {
  status: "pending", orderStatus: "pending", accessStatus: "pending",
  currency: "INR", finalAmountPaise: "800000",
  checkout: { key: "rzp_test_ABC123", order_id: "order_ABC123", amount: 800000, currency: "INR" },
};

test("only an eligible server-issued pending order can open Razorpay", () => {
  assert.equal(canOpenCheckout(order), true);
  for (const status of ["paid", "awaiting_capture", "cancelled", "refunded"]) {
    assert.equal(canOpenCheckout({ ...order, status }), false);
  }
  for (const accessStatus of ["active", "revoked", "expired"]) {
    assert.equal(canOpenCheckout({ ...order, accessStatus }), false);
  }
  assert.equal(canOpenCheckout({ ...order, orderStatus: "confirmed" }), false);
  assert.equal(canOpenCheckout({ ...order, checkout: null }), false);
});
test("gateway amount, key, currency and order ID must match", () => {
  for (const gateway of [
    { amount: 8000 }, { amount: 800000.1 }, { amount: 99 }, { currency: "USD" },
    { key: "invalid" }, { order_id: "pay_ABC" },
  ]) assert.equal(canOpenCheckout({ ...order, checkout: { ...order.checkout, ...gateway } }), false);
});
test("payment callback must match the original Razorpay order", () => {
  const response = { razorpay_order_id: "order_ABC123", razorpay_payment_id: "pay_ABC123", razorpay_signature: "a".repeat(64) };
  assert.equal(isMatchingPayment(response, order.checkout.order_id), true);
  assert.equal(isMatchingPayment({ ...response, razorpay_order_id: "order_OTHER" }, order.checkout.order_id), false);
  assert.equal(isMatchingPayment({ ...response, razorpay_signature: "bad" }, order.checkout.order_id), false);
});
test("coupons are normalized and invalid characters rejected", () => {
  assert.equal(normalizeCoupon(" art10 "), "ART10");
  for (const invalid of ["", "ART 10", "<script>", "A".repeat(51)]) {
    assert.throws(() => normalizeCoupon(invalid));
  }
});
test("only pending online purchases offer resume", () => {
  const pending = { id: "order1", source: "purchase", status: "pending" };
  const enrollment = { source: "purchase", accessStatus: "pending", orders: [pending] };
  assert.equal(pendingPurchase(enrollment), pending);
  assert.equal(pendingPurchase({ ...enrollment, source: "manual" }), undefined);
  assert.equal(pendingPurchase({ ...enrollment, accessStatus: "revoked" }), undefined);
  assert.equal(pendingPurchase({ ...enrollment, orders: [{ ...pending, status: "confirmed" }] }), undefined);
  assert.equal(pendingPurchase(null), undefined);
});
test("paise formatted as INR, dates use IST, and slugs are encoded", () => {
  assert.match(formatPaise("800000"), /8,000\.00/);
  assert.match(formatDate("2027-01-01T20:00:00Z"), /2 Jan 2027/);
  assert.equal(checkoutHref("a b"), "/courses/a%20b/checkout");
});
