/** WhatsApp chat with a client, message typed in. Null without a usable number. */
export function whatsappTo(phone: string | null | undefined, text: string): string | null {
  // 0803… becomes 234803…, which is the form WhatsApp needs.
  const digits = (phone ?? "").replace(/\D/g, "").replace(/^00/, "").replace(/^0(?=\d{10}$)/, "234");
  return digits.length < 10 ? null : `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
