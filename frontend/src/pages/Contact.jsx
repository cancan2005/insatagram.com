import React from "react";
import { Phone, Mail, MapPin, Clock, MessageCircle } from "lucide-react";
import { useApp } from "@/contexts/AppContext";

const Contact = () => {
  const { t, lang, settings } = useApp();
  if (!settings) return null;
  const wa = settings.whatsapp.replace(/[^0-9]/g, "");

  return (
    <div data-testid="contact-page" className="pt-32">
      <section className="container-rb px-6 md:px-12 pb-10">
        <p className="text-[10px] tracking-[0.4em] uppercase mb-3" style={{ color: "var(--rb-gold)" }}>
          {lang === "tr" ? "Sizi dinliyoruz" : "We're listening"}
        </p>
        <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl mb-4" style={{ color: "var(--rb-cream)" }}>
          {t("contact.title")}
        </h1>
        <p className="text-[var(--rb-muted)] max-w-xl">{settings ? settings[`contact_subtitle_${lang}`] : t("contact.subtitle")}</p>
        <div className="gold-divider mt-6" />
      </section>

      <section className="section-pad pt-6">
        <div className="container-rb grid lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-6">
            {[
              { icon: Phone, label: t("contact.phone"), value: settings.phone, href: `tel:${settings.phone.replace(/\s/g, "")}` },
              { icon: MessageCircle, label: "WhatsApp", value: settings.phone, href: `https://wa.me/${wa}` },
              { icon: Mail, label: t("contact.email"), value: settings.email, href: `mailto:${settings.email}` },
              { icon: MapPin, label: t("contact.address"), value: lang === "tr" ? settings.address_tr : settings.address_en },
              { icon: Clock, label: t("contact.hours"), value: lang === "tr" ? settings.hours_tr : settings.hours_en },
            ].map((c, i) => (
              <div key={i} data-testid={`contact-${c.label.toLowerCase()}`} className="surface p-6 flex gap-4 items-start">
                <c.icon size={20} color="#c9a961" className="mt-1 flex-shrink-0" />
                <div>
                  <p className="text-[10px] uppercase tracking-[0.3em] mb-1 text-[var(--rb-gold)]">{c.label}</p>
                  {c.href ? (
                    <a href={c.href} className="text-[var(--rb-cream)] hover:text-[var(--rb-gold)]">{c.value}</a>
                  ) : (
                    <p className="text-[var(--rb-cream)]">{c.value}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="lg:col-span-7">
            <div className="aspect-[4/3] overflow-hidden border border-[var(--rb-border)]" style={{ filter: "grayscale(40%) brightness(0.8) contrast(1.1)" }}>
              <iframe
                data-testid="google-map"
                title="Riva Bulvar Aspava"
                src={settings.google_maps_embed}
                className="w-full h-full"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Contact;
