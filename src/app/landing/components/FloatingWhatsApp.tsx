import { SITE_URL } from "@/src/lib/seo/config";
import { landingWhatsAppHref } from "@/src/lib/whatsapp";
import "./floating-whatsapp.css";

// One native link, no client JavaScript, popup library or third-party widget.
export default function FloatingWhatsApp() {
  return (
    <a
      className="av-whatsapp-float"
      href={landingWhatsAppHref(SITE_URL)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with AV Art Academy on WhatsApp (opens in a new tab)"
    >
      <span className="av-whatsapp-label" aria-hidden="true">
        <span className="av-whatsapp-label-title">Need course guidance?</span>
        <span className="av-whatsapp-label-action">Chat on WhatsApp</span>
      </span>
      <span className="av-whatsapp-button">
        <svg width="31" height="31" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
          <path d="M12 0C5.4 0 0 5.4 0 12c0 2.1.6 4.1 1.5 5.8L.1 23.4c-.1.3.2.6.5.5l5.7-1.5A12 12 0 1012 0zm0 21.8a9.8 9.8 0 01-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1112 21.8zm5.5-7.4c-.3-.2-1.8-.9-2-.9-.3-.1-.5-.2-.7.1-.2.3-.8 1-.9 1.2-.2.2-.4.2-.7.1-.3-.2-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.5-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5-.1-.2-.7-1.6-.9-2.2-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.2.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3z" />
        </svg>
      </span>
    </a>
  );
}
