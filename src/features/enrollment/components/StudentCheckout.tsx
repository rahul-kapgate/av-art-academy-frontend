"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { queueBlogPurchase } from "@/src/features/analytics/analytics";
import { useAuth } from "@/src/features/auth/context/AuthProvider";
import { ApiError, getApiErrorMessage } from "@/src/lib/api/apiError";
import type { CourseDetails } from "@/src/features/courses/types";
import { enrollmentApi } from "../api/enrollmentApi";
import { useCourseEnrollment } from "../hooks/useCourseEnrollment";
import type { Checkout, CouponQuote, PriceBreakdown, Enrollment, RazorpayResponse } from "../types";
import { canOpenCheckout, courseHref, formatPaise, formatRupees, isMatchingPayment, normalizeCoupon, pendingPurchase } from "../utils/checkout";
import { loadRazorpay, type RazorpayInstance } from "../utils/razorpay";
import { AccountLinks, LoadingState, Message, panelClass, primaryButton, secondaryButton, StatusBadge } from "./EnrollmentUI";

type Product = Pick<CourseDetails,"id"|"slug"|"title"> & {
  masterclass?:boolean;
  pricing:{isFree:boolean;priceAmount:number;salePriceAmount:number|null};
};
export default function StudentCheckout({ course }: { course: Product }) {
  const { user, isInitializing, openAuth } = useAuth();
  return <section className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
    <Link href={course.masterclass?`/masterclasses/${course.slug}`:courseHref(course.slug)} className="text-sm font-medium text-cyan-300 hover:underline">← Back</Link>
    <header className="space-y-2">
      <h1 className="text-3xl font-bold sm:text-4xl">{course.masterclass?"Masterclass":"Course"} checkout</h1>
      <p className="text-slate-300">{course.title}</p>
    </header>
    {isInitializing ? <LoadingState kind="checkout">Checking your account…</LoadingState> : !user?.id ? <div className={`${panelClass} space-y-4`}>
      <h2 className="text-lg font-semibold">Sign in to continue</h2>
      <p className="text-sm text-slate-300">Your enrollment will be linked to your AV Art Academy account.</p>
      <button className={primaryButton} onClick={() => openAuth("login")}>Sign in</button>
    </div> : <CheckoutSession key={`${user.id}:${course.id}`} course={course} />}
  </section>;
}

function Summary({ course, quote, locked }: { course: Product; quote?: PriceBreakdown | null; locked: boolean }) {
  const catalog = course.pricing;
  const list = quote ? formatPaise(quote.listPricePaise) : formatRupees(catalog.priceAmount);
  const sale = quote ? formatPaise(quote.saleDiscountPaise) : formatRupees(catalog.priceAmount - (catalog.salePriceAmount ?? catalog.priceAmount));
  const due = quote ? formatPaise(quote.finalAmountPaise) : formatRupees(catalog.salePriceAmount ?? catalog.priceAmount);
  return <aside className={`${panelClass} h-fit space-y-4`}>
    <h2 className="text-lg font-semibold">Order summary</h2>
    <p className="text-sm font-medium text-white">{course.title}</p>
    <dl className="space-y-3 text-sm text-slate-300">
      <div className="flex justify-between gap-3"><dt>Course price</dt><dd>{list}</dd></div>
      <div className="flex justify-between gap-3"><dt>Sale discount</dt><dd>−{sale}</dd></div>
      {quote && <div className="flex justify-between gap-3"><dt>Coupon discount</dt><dd>−{formatPaise(quote.couponDiscountPaise)}</dd></div>}
      <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-4 text-base font-semibold text-white">
        <dt>{locked ? "Order total" : "Estimated total"}</dt><dd className="text-xl text-cyan-300">{due}</dd>
      </div>
    </dl>
    {!locked && <p className="text-xs text-slate-400">The final price is confirmed by the server before payment.</p>}
  </aside>;
}

function CheckoutSuccess() {
  const router = useRouter();
  const [seconds, setSeconds] = useState(5);

  useEffect(() => {
    const deadline = Date.now() + 5000;
    const countdown = window.setInterval(() => {
      setSeconds(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    }, 1000);
    const redirect = window.setTimeout(() => {
      window.clearInterval(countdown);
      setSeconds(0);
      router.replace("/my-courses");
    }, 5000);

    return () => {
      window.clearInterval(countdown);
      window.clearTimeout(redirect);
    };
  }, [router]);

  return <div className={`${panelClass} space-y-5`}>
    <Message type="success">Your access is active.</Message>
    <div className="space-y-3">
      <h2 className="text-lg font-semibold sm:text-xl">You&apos;re enrolled!</h2>
      <p role="status" className="text-sm text-slate-300">
        {seconds > 0 ? <>Redirecting to My Courses in <span className="font-semibold tabular-nums text-cyan-300">{seconds}</span> {seconds === 1 ? "second" : "seconds"}…</> : "Redirecting to My Courses…"}
      </p>
      <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-cyan-400 transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${seconds / 5 * 100}%` }} />
      </div>
    </div>
    <div className="flex flex-wrap gap-3">
      <Link href="/my-courses" replace className={primaryButton}>Go to My Courses</Link>
      <Link href="/contact" className={secondaryButton}>Contact support</Link>
    </div>
  </div>;
}

function CheckoutSession({ course }: { course: Product }) {
  const { result, reload } = useCourseEnrollment(course.id,course.masterclass);
  const [coupon, setCoupon] = useState("");
  const [quote, setQuote] = useState<CouponQuote | null>(null);
  const [order, setOrder] = useState<Checkout | null>(null);
  const [freeEnrollment, setFreeEnrollment] = useState<Enrollment | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  // A failure or dismissal does not imply no funds were taken.
  // Require server reconciliation before offering another payment attempt.
  const [needsCheck, setNeedsCheck] = useState(false);
  const lock = useRef(false);
  const mounted = useRef(false);
  const modal = useRef<RazorpayInstance | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      try { modal.current?.close(); } catch { /* The gateway may already have closed. */ }
      modal.current = null;
    };
  }, []);

  const enrollment = freeEnrollment ?? (result.status === "success" ? result.enrollment : null);
  const pending = pendingPurchase(enrollment);
  const existingOrderId = order?.orderId ?? pending?.id;
  const selectedCoupon = quote && quote.couponCodeSnapshot === coupon.trim().toUpperCase() ? quote : null;

  function start(label: string) {
    if (lock.current || !mounted.current) return false;
    lock.current = true;
    setBusy(label);
    setError("");
    setNotice("");
    return true;
  }
  function finish() {
    lock.current = false;
    if (mounted.current) setBusy("");
  }
  function fail(reason: unknown) {
    if (mounted.current) setError(reason instanceof ApiError ? getApiErrorMessage(reason) :
      reason instanceof Error ? reason.message : "Unable to complete the request. Please try again.");
  }

  function accept(data: Checkout) {
    if ((course.masterclass?data.masterclassId:data.courseId) !== course.id || (existingOrderId && data.orderId !== existingOrderId)) {
      throw new Error("The order does not match this course. Contact support.");
    }
    if (!mounted.current) return;
    setOrder(data);
    setNeedsCheck(data.status === "awaiting_capture" || (data.status === "pending" && !canOpenCheckout(data)));
  }

  async function validate() {
    if (!start("Checking coupon…")) return;
    try {
      const code = normalizeCoupon(coupon);
      const data = await enrollmentApi.validateCoupon(course.id, code,course.masterclass);
      if (data.courseId !== course.id || data.couponCodeSnapshot !== code) throw new Error("Coupon response does not match this course.");
      if (mounted.current) { setCoupon(code); setQuote(data); setNotice("Coupon applied to the estimated total."); }
    } catch (reason) {
      if (mounted.current) setQuote(null);
      fail(reason);
    } finally { finish(); }
  }

  async function create() {
    if (!start(course.pricing.isFree ? "Enrolling…" : "Preparing order…")) return;
    try {
      if (course.pricing.isFree) {
        const data = await enrollmentApi.enrollFree(course.id,course.masterclass);
        if (mounted.current) setFreeEnrollment(data.enrollment);
      } else {
        if (coupon.trim() && !selectedCoupon) throw new Error("Apply or remove the coupon before continuing.");
        const data = await enrollmentApi.createCheckout(course.id, selectedCoupon?.couponCodeSnapshot ?? undefined,course.masterclass);
        accept(data);
      }
    } catch (reason) {
      fail(reason);
      // A timed-out create may have committed an enrollment/order.
      // Always re-read before making it possible to create another.
      if (mounted.current) reload();
    } finally { finish(); }
  }

  async function check() {
    if (!existingOrderId || !start("Checking payment status…")) return;
    setNeedsCheck(true);
    try {
      const data = await enrollmentApi.reconcile(existingOrderId);
      accept(data);
      if (mounted.current && !course.masterclass) queueBlogPurchase(course.slug, data);
      if (mounted.current && canOpenCheckout(data)) setNotice("No captured payment was found. You can continue with the existing order.");
    } catch (reason) { fail(reason); }
    finally { finish(); }
  }

  async function pay() {
    if (!order || !canOpenCheckout(order) || needsCheck || !start("Opening Razorpay…")) return;
    const expected = order;
    try {
      const Razorpay = await loadRazorpay();
      if (!mounted.current) { finish(); return; }
      // Each modal owns its callbacks; don't allow a dismissal to race verification.
      let completed = false;
      const instance = new Razorpay({
        ...expected.checkout,
        name: "AV Art Academy",
        description: course.title,
        theme: { color: "#0891b2" },
        handler: (response: RazorpayResponse) => {
          if (completed || !mounted.current) return;
          completed = true;
          modal.current = null;
          setBusy("Verifying payment…");
          setNeedsCheck(true);
          void (async () => {
            try {
              if (!isMatchingPayment(response, expected.checkout.order_id)) {
                throw new Error("Payment response could not be validated.");
              }
              const verified = await enrollmentApi.verify(expected.orderId, response);
              accept(verified);
              if (mounted.current && !course.masterclass) queueBlogPurchase(course.slug, verified);
            } catch (reason) {
              fail(reason);
              if (mounted.current) setNotice("Payment may have completed. Check payment status before paying again.");
            } finally { finish(); }
          })();
        },
        modal: {
          ondismiss: () => {
            if (completed || !mounted.current) return;
            completed = true;
            modal.current = null;
            setNeedsCheck(true);
            setNotice("Checkout closed. Check payment status before trying again.");
            finish();
          },
        },
      });
      instance.on("payment.failed", () => {
        if (completed || !mounted.current) return;
        // Razorpay keeps the same order open for retry. Don't create another order.
        setNotice("This payment attempt failed. You can retry inside Razorpay or close it and check the order.");
      });
      modal.current = instance;
      setBusy("Waiting for payment…");
      instance.open();
    } catch (reason) {
      modal.current = null;
      setNeedsCheck(true);
      fail(reason);
      finish();
    }
  }

  if (!order && !freeEnrollment && result.status === "loading") return <LoadingState kind="checkout" />;
  if (!order && !freeEnrollment && result.status === "error") return <div className={`${panelClass} space-y-4`}>
    <Message type="error">{getApiErrorMessage(result.error)}</Message>
    <button className={secondaryButton} onClick={reload}>Retry</button>
  </div>;

  // Only the backend can report active access; even a payment callback is not sufficient.
  const active = order ? order.accessStatus === "active" && order.status === "paid" : enrollment?.accessStatus === "active";
  if (active) return <CheckoutSuccess />;

  if (order && (order.status === "paid" || order.status === "refunded" || order.status === "cancelled" ||
    order.accessStatus === "revoked" || order.accessStatus === "expired")) {
    return <div className={`${panelClass} space-y-4`}>
      <div className="flex flex-wrap gap-2"><StatusBadge value={order.status} /><StatusBadge value={order.accessStatus} /></div>
      <p className="text-sm text-slate-300">{order.status === "paid" ? "Payment is confirmed, but access is not active. Contact support." : "This order is not payable. Contact support if you need assistance."}</p>
      <AccountLinks />
    </div>;
  }

  if (!order && enrollment && !pending) return <div className={`${panelClass} space-y-4`}>
    <StatusBadge value={enrollment.accessStatus} />
    <p className="text-sm text-slate-300">You already have an enrollment. Check your account for payment and access details.</p>
    <AccountLinks />
  </div>;

  const locked = !!order || !!pending;
  const price = order ?? pending ?? selectedCoupon;
  return <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
    <div className={`${panelClass} space-y-5`}>
      {error && <Message type="error">{error}</Message>}
      {notice && <Message>{notice}</Message>}
      {busy && <LoadingState>{busy}</LoadingState>}
      {!locked ? <>
        <h2 className="text-lg font-semibold">{course.pricing.isFree ? "Free enrollment" : "Discount coupon"}</h2>
        {!course.pricing.isFree && <>
          <form onSubmit={event => { event.preventDefault(); void validate(); }} className="space-y-2">
            <label htmlFor="coupon" className="text-sm text-slate-300">Coupon code (optional)</label>
            <div className="flex flex-wrap gap-2">
              <input id="coupon" value={coupon} maxLength={50} autoComplete="off" placeholder="Enter coupon code" disabled={!!busy}
                onChange={event => { setCoupon(event.target.value); setQuote(null); setNotice(""); setError(""); }}
                className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#080D1D] px-4 py-3 text-sm uppercase text-white" />
              <button type="submit" className={secondaryButton} disabled={!!busy || !coupon.trim()}>Apply</button>
            </div>
            {selectedCoupon && <div className="flex items-center justify-between gap-2 text-sm text-emerald-300">
              <span>{selectedCoupon.couponCodeSnapshot} applied</span>
              <button type="button" className="text-slate-300 underline" disabled={!!busy} onClick={() => { setCoupon(""); setQuote(null); setNotice(""); setError(""); }}>Remove</button>
            </div>}
          </form>
          <p className="text-sm text-slate-300">Online enrollment requires full payment. Review the final order total before opening Razorpay.</p>
        </>}
        <button type="button" className={`${primaryButton} w-full`} disabled={!!busy || (!!coupon.trim() && !selectedCoupon)}
          onClick={create}>{course.pricing.isFree ? "Enroll for Free" : "Continue to payment"}</button>
      </> : <>
        <h2 className="text-lg font-semibold">Your payment order</h2>
        <p className="text-sm text-slate-300">Your price is locked. Continue using this order rather than creating another.</p>
        {(order?.couponCode ?? pending?.couponCodeSnapshot) && <p className="text-sm text-emerald-300">Coupon: {order?.couponCode ?? pending?.couponCodeSnapshot}</p>}
        {order && <StatusBadge value={order.status} />}
        {order?.status === "awaiting_capture" && <Message>Payment authorized. Waiting for bank confirmation. Do not pay again.</Message>}
        {needsCheck && <Message>Check payment status before attempting another payment. If this persists, <Link href="/contact" className="font-semibold text-cyan-300 underline">contact support</Link> with your order reference.</Message>}
        {order && canOpenCheckout(order) && !needsCheck ? <button type="button" className={`${primaryButton} w-full`} disabled={!!busy} onClick={pay}>Pay {formatPaise(order.finalAmountPaise)} with Razorpay</button> :
          <button type="button" className={`${primaryButton} w-full`} disabled={!!busy} onClick={check}>Check payment status</button>}
        {order && canOpenCheckout(order) && !needsCheck && <button type="button" className={`${secondaryButton} w-full`} disabled={!!busy} onClick={check}>Refresh payment status</button>}
        <p className="break-all text-xs text-slate-400">Order reference: {existingOrderId}</p>
      </>}
      <Link href="/my-courses" className="inline-flex text-sm text-cyan-300 hover:underline">Go to My Courses</Link>
    </div>
    <Summary course={course} quote={price} locked={locked} />
  </div>;
}
