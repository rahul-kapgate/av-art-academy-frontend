// Public academy contact number, as used by the existing Footer and Contact page.
export const ACADEMY_WHATSAPP_NUMBER = "919325217691";

// Use the canonical website, not the current browser URL, query parameters,
// account information or any other private visitor data.
export function landingWhatsAppHref(siteUrl: string): string {
  const message = [
    "Hello AV Art Academy!",
    "",
    "I found your website and I am interested in MAH AAC CET coaching.",
    "Could you please share details about the available courses, fees and admission process?",
    "",
    "Thank you!",
  ].join("\n");

  return `https://wa.me/${ACADEMY_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
