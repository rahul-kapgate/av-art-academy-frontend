// The group invite comes only from the private enrollment response.
export function whatsappGroupHref(contact: string | null | undefined): string | null {
  if (!contact) return null;
  const link = contact.trim();
  if (link.length > 255) return null;
  const match = /^https:\/\/chat\.whatsapp\.com\/([A-Za-z0-9_-]{10,128})\/?(?:\?[^#\s]*)?$/.exec(link);
  return match ? `https://chat.whatsapp.com/${match[1]}` : null;
}
