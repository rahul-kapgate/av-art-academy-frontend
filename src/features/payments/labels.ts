import type { Transaction } from "./types";

const methods: Record<string, string> = {
  upi: "UPI", card: "Card", netbanking: "Net banking", wallet: "Wallet", emi: "EMI", paylater: "Pay later",
  cash: "Cash", bank_transfer: "Bank transfer", other: "Other",
};
export function methodLabel({ method, provider }: Pick<Transaction, "method" | "provider">) {
  const name = method ? methods[method] ?? method.replaceAll("_", " ") : "";
  if (provider === "razorpay") return name ? `${name} via Razorpay` : "Razorpay";
  return name || "Paid to academy";
}
