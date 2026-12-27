import type { AccessStatus, EnrollmentOrder, EnrollmentSource, Installment, PaymentStatus } from "@/src/features/enrollment/types";

export interface PaymentCourse { id: string; title: string; slug: string; status: string }
export interface PaymentOrder {
  id: string;
  course: PaymentCourse;
  status: "pending" | "confirmed";
  source: EnrollmentSource;
  collectionMode: EnrollmentOrder["collectionMode"];
  accessStatus: AccessStatus;
  paymentStatus: PaymentStatus;
  listPricePaise: string;
  discountPaise: string;
  finalAmountPaise: string;
  paidPaise: string;
  refundedPaise: string;
  overpaidPaise: string;
  duePaise: string;
  createdAt: string;
  installments: Omit<Installment, "overdue">[];
}
export interface PaymentOverview {
  summary: {
    paidPaise: string;
    duePaise: string;
    overduePaise: string;
    overdueCount: number;
    nextInstallment: { courseTitle: string; installmentNumber: number; dueDate: string; outstandingPaise: string } | null;
  };
  orders: PaymentOrder[];
}
export interface Transaction {
  id: string;
  orderId: string;
  course: PaymentCourse;
  installmentNumber: number | null;
  type: "collection" | "refund";
  provider: "razorpay" | "offline";
  method: string | null;
  amountPaise: string;
  paidAt: string;
  reference: string | null;
  receiptNumber: string | null;
}
export interface TransactionPage {
  transactions: Transaction[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}
export interface Receipt extends Transaction {
  student: { name: string; email: string };
  orderTotalPaise: string;
  refundedPaise: string;
  testMode: boolean;
}
