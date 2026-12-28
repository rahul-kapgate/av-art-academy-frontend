interface NativeShareApi {
  share?: (data: ShareData) => Promise<void>;
  canShare?: (data: ShareData) => boolean;
}

export function whatsAppShareUrl(title: string, canonicalUrl: string): string {
  return "https://wa.me/?text=" + encodeURIComponent(`${title}\n${canonicalUrl}`);
}

// Only called by a real user interaction. Native share requires transient activation.
export async function nativeShare(api: NativeShareApi, data: ShareData): Promise<"shared" | "cancelled" | "fallback"> {
  if (typeof api.share !== "function") return "fallback";
  try {
    if (typeof api.canShare === "function" && !api.canShare(data)) return "fallback";
    await api.share(data);
    return "shared";
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") return "cancelled";
    return "fallback";
  }
}

interface ClipboardApi {
  clipboard?: Pick<Clipboard, "writeText">;
}

export async function copyShareUrl(api: ClipboardApi, url: string): Promise<boolean> {
  try {
    if (!api.clipboard?.writeText) return false;
    await api.clipboard.writeText(url);
    return true;
  } catch {
    return false;
  }
}
