export type AccessStatus = "pending" | "active" | "expired" | "revoked";
export type EnrollmentSource = "free" | "manual" | "purchase";
export type PaymentStatus = "unpaid" | "partially_paid" | "paid" | "refunded" | "partially_refunded";
export type CheckoutStatus = "pending" | "awaiting_capture" | "paid" | "refunded" | "cancelled";

export interface PriceBreakdown {
  listPricePaise: string;
  saleDiscountPaise: string;
  couponDiscountPaise: string;
  finalAmountPaise: string;
}

export interface Balance {
  collectedPaise: string;
  refundedPaise: string;
  paidPaise: string;
  outstandingPaise: string;
  overpaidPaise: string;
}

export interface Installment {
  id: string;
  installmentNumber: number;
  amountPaise: string;
  paidPaise: string;
  outstandingPaise: string;
  dueDate: string;
  status: "pending" | "partially_paid" | "paid" | "overdue";
  overdue: boolean;
}

export interface EnrollmentOrder extends PriceBreakdown, Balance {
  id: string;
  source: EnrollmentSource;
  status: "pending" | "confirmed" | "cancelled";
  collectionMode: "free" | "full" | "installments";
  currency: "INR";
  manualDiscountPaise: string;
  couponCodeSnapshot: string | null;
  paymentStatus: PaymentStatus;
  confirmedAt: string | null;
  createdAt: string;
  installments: Installment[];
}

export interface Enrollment {
  id: string;
  courseId: string;
  source: EnrollmentSource;
  accessStatus: AccessStatus;
  startsAt: string | null;
  expiresAt: string | null;
  enrolledAt: string;
  whatsappContact?: string | null; // Private WhatsApp group invite, active single-course enrollment only.
  course: {
    id: string;
    title: string;
    slug: string;
    status: string;
    thumbnailUrl: string | null;
    isFree: boolean;
  };
  orders: EnrollmentOrder[];
}

export interface EnrollmentPage {
  enrollments: Enrollment[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface CouponQuote extends PriceBreakdown {
  courseId: string;
  estimated: boolean;
  couponCodeSnapshot: string | null;
  currency: "INR";
}

export interface GatewayCheckout {
  key: string;
  order_id: string;
  amount: number;
  currency: "INR";
}

export interface Checkout extends PriceBreakdown, Balance {
  orderId: string;
  enrollmentId: string;
  courseId: string | null;
  masterclassId?: string | null;
  status: CheckoutStatus;
  orderStatus: EnrollmentOrder["status"];
  paymentStatus: PaymentStatus;
  accessStatus: AccessStatus;
  currency: "INR";
  couponCode: string | null;
  checkout: GatewayCheckout | null;
}

export interface RazorpayResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}
