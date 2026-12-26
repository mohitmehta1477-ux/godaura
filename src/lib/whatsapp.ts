// Builds the chat link for "Order on WhatsApp". Browser-safe: no imports.

/** Digits only, as wa.me expects (no +, spaces or dashes). */
export function whatsappDigits(raw: string) {
  const digits = (raw ?? "").replace(/\D/g, "");
  return digits.replace(/^0+/, "");
}

export function isUsableWhatsAppNumber(raw: string) {
  const digits = whatsappDigits(raw);
  return digits.length >= 10 && digits.length <= 15;
}

export function whatsappChatUrl(rawNumber: string, message: string) {
  if (!isUsableWhatsAppNumber(rawNumber)) return null;
  const text = message.trim();
  return `https://wa.me/${whatsappDigits(rawNumber)}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
