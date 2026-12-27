import { apiRequest } from "@/src/lib/api/client";
import type { PaymentOverview, Receipt, TransactionPage } from "../types";

export const paymentsApi = {
  overview(signal?: AbortSignal) {
    return apiRequest<PaymentOverview>({ method: "GET", url: "/me/payments", requiresAuth: true, signal });
  },
  transactions(page: number, signal?: AbortSignal) {
    return apiRequest<TransactionPage>({ method: "GET", url: "/me/payments/transactions", params: { page, limit: 10 }, requiresAuth: true, signal });
  },
  receipt(paymentId: string, signal?: AbortSignal) {
    return apiRequest<Receipt>({ method: "GET", url: `/me/payments/${encodeURIComponent(paymentId)}/receipt`, requiresAuth: true, signal });
  },
};
