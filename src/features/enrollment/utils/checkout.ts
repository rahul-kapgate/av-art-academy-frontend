import type { Checkout, Enrollment, GatewayCheckout, RazorpayResponse } from "../types";

const rupee = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
export function formatPaise(value: string | number): string {
  return rupee.format(Number(value) / 100);
}
export function formatRupees(value: number): string {
  return rupee.format(value);
}
export function formatDate(value: string | null): string {
  if (!value) return "Lifetime";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata", dateStyle: "medium",
  }).format(date);
}
export function formatStatus(value: string): string {
  return value.replaceAll("_", " ");
}
export function courseHref(slug: string): string {
  return `/courses/${encodeURIComponent(slug)}`;
}
export function learningHref(slug: string): string {
  return `/my-courses/${encodeURIComponent(slug)}`;
}
export function checkoutHref(slug: string): string {
  return `${courseHref(slug)}/checkout`;
}
export function normalizeCoupon(value: string): string {
  const code = value.trim().toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9_-]{0,49}$/.test(code)) {
    throw new Error("Enter a valid coupon code.");
  }
  return code;
}
export function pendingPurchase(enrollment: Enrollment | null | undefined) {
  if (enrollment?.source !== "purchase" || enrollment.accessStatus !== "pending") return undefined;
  return enrollment.orders.find(order => order.source === "purchase" && order.status === "pending");
}

export function canOpenCheckout(result: Checkout): result is Checkout & { checkout: GatewayCheckout } {
  const gateway = result.checkout;
  return result.status === "pending" &&
    result.orderStatus === "pending" &&
    result.accessStatus === "pending" &&
    result.currency === "INR" && !!gateway &&
    gateway.currency === "INR" &&
    typeof gateway.key === "string" && /^rzp_(test|live)_[A-Za-z0-9]+$/.test(gateway.key) &&
    /^order_[A-Za-z0-9]+$/.test(gateway.order_id) &&
    /^\d+$/.test(result.finalAmountPaise) &&
    Number.isSafeInteger(gateway.amount) && gateway.amount >= 100 &&
    String(gateway.amount) === result.finalAmountPaise;
}

export function isMatchingPayment(response: RazorpayResponse, orderId: string): boolean {
  return !!response && response.razorpay_order_id === orderId &&
    /^pay_[A-Za-z0-9]+$/.test(response.razorpay_payment_id) &&
    /^[a-fA-F0-9]{64}$/.test(response.razorpay_signature);
}
