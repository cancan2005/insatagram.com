import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Star, Flame, Award, Clock, Phone, MessageCircle } from "lucide-react";
import api from "@/lib/api";
import { useApp } from "@/contexts/AppContext";

const HERO_IMG = "https://images.pexels.com/photos/16046683/pexels-photo-16046683.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=900&w=1400";
const ABOUT_IMG = "https://images.pexels.com/photos/1309071/pexels-photo-1309071.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=900&w=1200";

const Home = () => {
  const { t, lang, settings } = useApp();
  const [featured, setFeatured] = useState([]);
  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    api.get("/menu", { params: { featured: true } }).then((r) => setFeatured(r.data)).catch(() => {});
    api.get("/reviews").then((r) => setReviews(r.data.slice(0, 6))).catch(() => {});
  }, []);

  const wa = settings?.whatsapp?.replace(/[^0-9]/g, "");

  const sg = (key) => (settings ? settings[`${key}_${lang}`] || "" : "");

  return (
    <div data-testid="home-page">
      {/* HERO */}
      <section className="relative h-[100svh] min-h-[640px] w-full overflow-hidden flex items-end">
        <div className="absolute inset-0">
          <img
            src={HERO_IMG}
            alt="Riva Bulvar Aspava"
            className="absolute inset-0 w-full h-full object-cover slow-zoom"
            loading="eager"
          />
          <div className="absolute inset-0 hero-overlay" />
        </div>
        <div className="relative container-rb px-6 md:px-12 pb-20 md:pb-28 grain">
          <p
            data-testid="hero-badge"
            className="text-[10px] md:text-xs tracking-[0.4em] uppercase mb-6 fade-up"
            style={{ color: "var(--rb-gold)", animationDelay: "0.1s" }}
          >
            {sg("home_hero_badge")}
          </p>
          <h1
            className="font-display text-5xl sm:text-6xl lg:text-7xl xl:text-8xl leading-[1.05] max-w-4xl mb-8 fade-up"
            style={{ color: "var(--rb-cream)", animationDelay: "0.25s" }}
          >
            {lang === "tr" ? settings?.hero_title_tr : settings?.hero_title_en}
          </h1>
          <div className="gold-divider mb-6" />
          <p
            className="text-base md:text-lg max-w-xl mb-10 fade-up text-[var(--rb-cream)]/80"
            style={{ animationDelay: "0.4s" }}
          >
            {lang === "tr" ? settings?.hero_subtitle_tr : settings?.hero_subtitle_en}
          </p>
          <div className="flex flex-wrap gap-4 fade-up" style={{ animationDelay: "0.55s" }}>
            <Link
              to="/rezervasyon"
              data-testid="hero-reserve-btn"
              className="btn-gold px-8 py-4 text-xs uppercase tracking-[0.25em] inline-flex items-center gap-2"
            >
              {t("home.ctaReserve")} <ChevronRight size={16} />
            </Link>
            <Link
              to="/menu"
              data-testid="hero-menu-btn"
              className="btn-outline-gold px-8 py-4 text-xs uppercase tracking-[0.25em]"
            >
              {t("common.viewMenu")}
            </Link>
          </div>
        </div>
      </section>

      {/* VALUE STRIP */}
      <section className="border-y border-[var(--rb-border)]" style={{ background: "var(--rb-bg-soft)" }}>
        <div className="container-rb grid grid-cols-2 md:grid-cols-4 divide-x divide-[var(--rb-border)]">
          {[
            { icon: Flame, tr: "Köz Ateşi", en: "Charcoal Fire" },
            { icon: Award, tr: "Üç Kuşaktır", en: "Three Generations" },
            { icon: Clock, tr: "Her Gün Açık", en: "Open Daily" },
            { icon: Star, tr: "Misafir Memnuniyeti", en: "Guest Acclaim" },
          ].map((v, i) => (
            <div key={i} className="flex items-center gap-3 px-6 py-6 md:py-8">
              <v.icon size={22} color="#c9a961" />
              <span className="text-xs md:text-sm tracking-wider uppercase text-[var(--rb-cream)]/85">
                {lang === "tr" ? v.tr : v.en}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURED */}
      <section className="section-pad relative" data-testid="featured-section">
        <div className="container-rb">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-14 gap-6">
            <div>
              <p className="text-[10px] tracking-[0.4em] uppercase mb-3" style={{ color: "var(--rb-gold)" }}>
                {lang === "tr" ? "İmza" : "Signature"}
              </p>
              <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl max-w-2xl" style={{ color: "var(--rb-cream)" }}>
                {sg("home_featured_title")}
              </h2>
            </div>
            <p className="text-[var(--rb-muted)] max-w-md text-sm md:text-base">
              {sg("home_featured_sub")}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-12">
            {featured.map((item, idx) => (
              <article
                key={item.id}
                data-testid={`featured-${item.id}`}
                className="group surface overflow-hidden fade-up"
                style={{ animationDelay: `${0.1 * idx}s` }}
              >
                <div className="aspect-[4/5] overflow-hidden">
                  <img
                    src={item.image_url}
                    alt={lang === "tr" ? item.name_tr : item.name_en}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    loading="lazy"
                  />
                </div>
                <div className="p-6 md:p-8">
                  <div className="flex justify-between items-baseline mb-3">
                    <h3 className="font-display text-2xl md:text-3xl" style={{ color: "var(--rb-cream)" }}>
                      {lang === "tr" ? item.name_tr : item.name_en}
                    </h3>
                    <span className="text-sm tracking-widest" style={{ color: "var(--rb-gold)" }}>
                      {item.price.toFixed(0)} ₺
                    </span>
                  </div>
                  <p className="text-sm text-[var(--rb-muted)] leading-relaxed">
                    {lang === "tr" ? item.description_tr : item.description_en}
                  </p>
                </div>
              </article>
            ))}
          </div>

          <div className="text-center mt-14">
            <Link to="/menu" data-testid="home-menu-link" className="btn-outline-gold px-8 py-3 text-xs uppercase tracking-[0.25em] inline-flex items-center gap-2">
              {t("common.viewMenu")} <ChevronRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section className="section-pad relative" style={{ background: "linear-gradient(180deg, var(--rb-bg) 0%, var(--rb-green-deep) 100%)" }}>
        <div className="container-rb grid lg:grid-cols-12 gap-10 lg:gap-20 items-center">
          <div className="lg:col-span-6 order-2 lg:order-1">
            <p className="text-[10px] tracking-[0.4em] uppercase mb-3" style={{ color: "var(--rb-gold)" }}>
              {lang === "tr" ? "Hakkımızda" : "About"}
            </p>
            <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl mb-8 leading-tight" style={{ color: "var(--rb-cream)" }}>
              {sg("home_about_title")}
            </h2>
            <div className="gold-divider mb-8" />
            <p className="text-base md:text-lg text-[var(--rb-cream)]/80 leading-relaxed mb-8 max-w-xl whitespace-pre-line">
              {sg("home_about_text")}
            </p>
            <Link to="/hakkimizda" data-testid="home-about-link" className="btn-outline-gold px-6 py-3 text-xs uppercase tracking-[0.25em] inline-flex items-center gap-2">
              {lang === "tr" ? "Hikayemiz" : "Our Story"} <ChevronRight size={14} />
            </Link>
          </div>
          <div className="lg:col-span-6 order-1 lg:order-2 relative">
            <div className="aspect-[4/5] overflow-hidden">
              <img src={ABOUT_IMG} alt="Köz ateşi" className="w-full h-full object-cover" loading="lazy" />
            </div>
            <div className="absolute -bottom-6 -left-6 hidden lg:block w-32 h-32 border border-[var(--rb-gold)]" />
          </div>
        </div>
      </section>

      {/* REVIEWS */}
      <section className="section-pad" data-testid="reviews-section">
        <div className="container-rb">
          <div className="text-center mb-14">
            <p className="text-[10px] tracking-[0.4em] uppercase mb-3" style={{ color: "var(--rb-gold)" }}>
              {lang === "tr" ? "Sözleri" : "Words"}
            </p>
            <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl" style={{ color: "var(--rb-cream)" }}>
              {sg("home_reviews_title")}
            </h2>
            <div className="gold-divider mx-auto mt-6" />
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {reviews.map((r) => (
              <article key={r.id} data-testid={`review-${r.id}`} className="surface p-8">
                <div className="flex gap-1 mb-4">
                  {Array.from({ length: r.rating }).map((_, i) => (
                    <Star key={i} size={14} fill="#c9a961" color="#c9a961" />
                  ))}
                </div>
                <p className="text-[var(--rb-cream)]/85 leading-relaxed mb-5 italic font-display text-lg">
                  &ldquo;{r.comment}&rdquo;
                </p>
                <p className="text-xs uppercase tracking-widest" style={{ color: "var(--rb-gold)" }}>— {r.name}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* QUICK CONTACT */}
      <section className="section-pad relative grain" style={{ background: "var(--rb-green-deep)" }}>
        <div className="container-rb text-center">
          <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl mb-4" style={{ color: "var(--rb-cream)" }}>
            {sg("home_contact_quick")}
          </h2>
          <p className="text-[var(--rb-cream)]/70 max-w-xl mx-auto mb-10">{sg("home_contact_quick_sub")}</p>
          <div className="flex flex-wrap gap-4 justify-center">
            <a
              href={`https://wa.me/${wa}`}
              target="_blank"
              rel="noreferrer"
              data-testid="quick-whatsapp"
              className="btn-gold px-8 py-4 text-xs uppercase tracking-[0.25em] inline-flex items-center gap-2"
            >
              <MessageCircle size={16} /> WhatsApp
            </a>
            <a
              href={`tel:${settings?.phone?.replace(/\s/g, "")}`}
              data-testid="quick-call"
              className="btn-outline-gold px-8 py-4 text-xs uppercase tracking-[0.25em] inline-flex items-center gap-2"
            >
              <Phone size={16} /> {settings?.phone}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
