import type { GatewayCheckout, RazorpayResponse } from "../types";

interface RazorpayOptions extends GatewayCheckout {
  name: string;
  description: string;
  handler: (response: RazorpayResponse) => void;
  modal: { ondismiss: () => void };
  theme: { color: string };
}
interface RazorpayInstance {
  open(): void;
  close(): void;
  on(event: "payment.failed", callback: () => void): void;
}
type RazorpayConstructor = new (options: RazorpayOptions) => RazorpayInstance;
type RazorpayWindow = Window & { Razorpay?: RazorpayConstructor };

let scriptPromise: Promise<RazorpayConstructor> | undefined;

// Load the official script on demand, only on the checkout page.
export function loadRazorpay(): Promise<RazorpayConstructor> {
  const win = window as RazorpayWindow;
  if (win.Razorpay) return Promise.resolve(win.Razorpay);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<RazorpayConstructor>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    const cleanup = () => {
      window.clearTimeout(timeout);
      script.onload = null;
      script.onerror = null;
    };
    const fail = () => {
      cleanup();
      script.remove();
      reject(new Error("Unable to load Razorpay. Check your connection and try again."));
    };
    const timeout = window.setTimeout(fail, 20000);
    script.onload = () => {
      if (!win.Razorpay) return fail();
      cleanup();
      resolve(win.Razorpay);
    };
    script.onerror = fail;
    document.head.appendChild(script);
  }).catch(error => {
    scriptPromise = undefined;
    throw error;
  });

  return scriptPromise;
}
export type { RazorpayInstance };
