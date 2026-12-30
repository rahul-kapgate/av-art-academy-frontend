import { apiRequest } from "@/src/lib/api/client";
import { ApiError } from "@/src/lib/api/apiError";
import type {
  AccessStatus, Checkout, CouponQuote, Enrollment, EnrollmentPage, RazorpayResponse,
} from "../types";

const coursePath = (id: string, mc=false) => `/${mc?"masterclasses":"courses"}/${encodeURIComponent(id)}`;
const orderPath = (id: string) => `/checkout/${encodeURIComponent(id)}`;

export const enrollmentApi = {
  async getCourse(courseId: string, signal?: AbortSignal, mc=false): Promise<Enrollment | null> {
    try {
      const result = await apiRequest<{ enrollment: Enrollment }>({
        method: "GET",
        url: mc ? `${coursePath(courseId,true)}/enrollment` : `/me/enrollments/${encodeURIComponent(courseId)}`,
        requiresAuth: true,
        signal,
      });
      return result.enrollment;
    } catch (error) {
      // Only this endpoint uses 404 to mean no enrollment. Other errors
      // must block purchasing instead of assuming the student is new.
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  },

  list(page: number, status?: AccessStatus, signal?: AbortSignal) {
    return apiRequest<EnrollmentPage>({
      method: "GET",
      url: "/me/enrollments",
      params: { page, limit: 12, ...(status ? { status } : {}) },
      requiresAuth: true,
      signal,
    });
  },

  enrollFree(courseId: string, mc=false) {
    return apiRequest<{ created: boolean; enrollment: Enrollment }>({
      method: "POST", url: `${coursePath(courseId,mc)}/enroll`, data: {}, requiresAuth: true,
    });
  },

  validateCoupon(courseId: string, couponCode: string, mc=false) {
    return apiRequest<CouponQuote>({
      method: "POST", url: `${coursePath(courseId,mc)}/coupon/validate`,
      data: { couponCode }, requiresAuth: true,
    });
  },

  createCheckout(courseId: string, couponCode?: string, mc=false) {
    return apiRequest<Checkout>({
      method: "POST", url: `${coursePath(courseId,mc)}/checkout`,
      data: couponCode ? { couponCode } : {}, requiresAuth: true,
    });
  },

  getCheckout(orderId: string, signal?: AbortSignal) {
    return apiRequest<Checkout>({
      method: "GET", url: orderPath(orderId), requiresAuth: true, signal,
    });
  },

  reconcile(orderId: string) {
    return apiRequest<Checkout>({
      method: "POST", url: `${orderPath(orderId)}/reconcile`, data: {}, requiresAuth: true,
    });
  },

  verify(orderId: string, response: RazorpayResponse) {
    return apiRequest<Checkout>({
      method: "POST", url: "/checkout/verify", requiresAuth: true,
      data: {
        orderId,
        razorpay_order_id: response.razorpay_order_id,
        razorpay_payment_id: response.razorpay_payment_id,
        razorpay_signature: response.razorpay_signature,
      },
    });
  },
};
