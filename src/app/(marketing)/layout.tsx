import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { InstallBanner } from "@/components/InstallBanner";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { brandName, contact } from "@/lib/site-config";
import { Loader } from "@/components/site/Loader";

// Tells Google who runs the site and how to reach them.
const organization = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: brandName,
  url: "https://metashield.online",
  logo: "https://metashield.online/og-image.png",
  email: contact.email,
  address: { "@type": "PostalAddress", addressLocality: "Lagos", addressCountry: "NG" },
  contactPoint: { "@type": "ContactPoint", contactType: "customer support", telephone: contact.phone.replace(/ /g, "") },
};

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col text-ink-600">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organization) }} />
      <Loader />
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <WhatsAppButton />
      <InstallBanner />
    </div>
  );
}
