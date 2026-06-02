import React from "react";
import { MessageCircle, Phone } from "lucide-react";
import { useApp } from "@/contexts/AppContext";

const WhatsAppFAB = () => {
  const { settings } = useApp();
  if (!settings) return null;
  const wa = settings.whatsapp.replace(/[^0-9]/g, "");
  const phone = settings.phone;

  return (
    <>
      <a
        data-testid="whatsapp-fab"
        href={`https://wa.me/${wa}`}
        target="_blank"
        rel="noreferrer"
        className="fixed bottom-6 right-6 z-40 inline-flex items-center gap-2 px-5 py-3 btn-gold rounded-full shadow-lg"
        style={{ boxShadow: "0 10px 40px rgba(201,169,97,0.4)" }}
      >
        <MessageCircle size={18} />
        <span className="text-xs uppercase tracking-widest font-medium hidden sm:inline">
          WhatsApp
        </span>
      </a>
      <a
        data-testid="call-fab"
        href={`tel:${phone.replace(/\s/g, "")}`}
        className="md:hidden fixed bottom-6 left-6 z-40 inline-flex items-center justify-center w-12 h-12 rounded-full border border-[var(--rb-gold)] bg-black/70 backdrop-blur"
      >
        <Phone size={18} color="#c9a961" />
      </a>
    </>
  );
};

export default WhatsAppFAB;
