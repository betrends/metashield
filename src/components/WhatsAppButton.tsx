import { whatsappLink } from "@/lib/site-config";
import { PlatformMark } from "@/components/site/PlatformMark";

// Emergency button on phones, always in reach: a chat with a real person.
// Wider screens have it in the header.
export function WhatsAppButton() {
  return (
    <a
      href={whatsappLink("Hello MetaShield, I need urgent help with my account.")}
      target="_blank"
      rel="noopener noreferrer"
      className="wa-float btn btn-signal fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 !shadow-(--shadow-lift) sm:!hidden"
    >
      <PlatformMark name="whatsapp" className="h-5 w-5" />
      Emergency
    </a>
  );
}
