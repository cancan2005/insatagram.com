import React from "react";
import { Link } from "react-router-dom";
import { Instagram, Phone, MapPin, Mail } from "lucide-react";
import { useApp } from "@/contexts/AppContext";

const Footer = () => {
  const { t, lang, settings } = useApp();
  if (!settings) return null;

  return (
    <footer
      data-testid="site-footer"
      className="relative border-t border-[var(--rb-border)] mt-20"
      style={{ background: "var(--rb-bg-soft)" }}
    >
      <div className="container-rb px-6 md:px-12 py-16 grid md:grid-cols-4 gap-10">
        <div className="md:col-span-2">
          <h3 className="font-display text-3xl mb-3" style={{ color: "var(--rb-cream)" }}>
            Riva <span style={{ color: "var(--rb-gold)" }}>Bulvar</span>
          </h3>
          <p className="text-sm text-[var(--rb-muted)] leading-relaxed max-w-md">
            {lang === "tr"
              ? "Ankara'nın kalbinde, geleneksel Aspava lezzetlerini premium bir deneyimle sunan butik restoran."
              : "A boutique restaurant in the heart of Ankara, serving traditional Aspava flavors in a premium experience."}
          </p>
          <a
            href={settings.instagram}
            target="_blank"
            rel="noreferrer"
            data-testid="footer-instagram"
            className="inline-flex items-center gap-2 mt-6 text-xs uppercase tracking-widest text-[var(--rb-gold)] hover:text-[var(--rb-gold-soft)] transition-colors"
          >
            <Instagram size={16} /> Instagram
          </a>
        </div>
        <div>
          <h4 className="text-xs uppercase tracking-[0.25em] mb-4" style={{ color: "var(--rb-gold)" }}>
            {t("nav.contact")}
          </h4>
          <ul className="space-y-3 text-sm text-[var(--rb-cream)]/85">
            <li className="flex gap-2"><Phone size={14} className="mt-1 text-[var(--rb-gold)]"/><span data-testid="footer-phone">{settings.phone}</span></li>
            <li className="flex gap-2"><Mail size={14} className="mt-1 text-[var(--rb-gold)]"/><span>{settings.email}</span></li>
            <li className="flex gap-2"><MapPin size={14} className="mt-1 text-[var(--rb-gold)]"/><span>{lang === "tr" ? settings.address_tr : settings.address_en}</span></li>
          </ul>
        </div>
        <div>
          <h4 className="text-xs uppercase tracking-[0.25em] mb-4" style={{ color: "var(--rb-gold)" }}>
            {lang === "tr" ? "Keşfet" : "Explore"}
          </h4>
          <ul className="space-y-2 text-sm">
            <li><Link className="hover:text-[var(--rb-gold)] transition-colors" to="/menu">{t("nav.menu")}</Link></li>
            <li><Link className="hover:text-[var(--rb-gold)] transition-colors" to="/galeri">{t("nav.gallery")}</Link></li>
            <li><Link className="hover:text-[var(--rb-gold)] transition-colors" to="/rezervasyon">{t("nav.reservation")}</Link></li>
            <li><Link className="hover:text-[var(--rb-gold)] transition-colors" to="/admin">{t("nav.admin")}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-[var(--rb-border)] py-6 text-center text-xs text-[var(--rb-muted)]">
        © {new Date().getFullYear()} Riva Bulvar Aspava · {lang === "tr" ? "Tüm hakları saklıdır." : "All rights reserved."}
      </div>
    </footer>
  );
};

export default Footer;
