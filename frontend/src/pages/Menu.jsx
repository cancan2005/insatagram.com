import React, { useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import { useApp } from "@/contexts/AppContext";

const CATS = ["all", "aspava", "kebap", "izgara", "corba", "tatli", "icecek"];

const Menu = () => {
  const { t, lang, settings } = useApp();
  const [items, setItems] = useState([]);
  const [cat, setCat] = useState("all");

  useEffect(() => {
    api.get("/menu").then((r) => setItems(r.data)).catch(() => {});
  }, []);

  const filtered = useMemo(
    () => (cat === "all" ? items : items.filter((i) => i.category === cat)),
    [items, cat]
  );

  const subtitle = settings ? settings[`menu_subtitle_${lang}`] : t("menu.subtitle");

  return (
    <div data-testid="menu-page" className="pt-32">
      <section className="container-rb px-6 md:px-12 pb-10">
        <p className="text-[10px] tracking-[0.4em] uppercase mb-3" style={{ color: "var(--rb-gold)" }}>
          {lang === "tr" ? "Mutfak" : "Cuisine"}
        </p>
        <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl mb-4" style={{ color: "var(--rb-cream)" }}>
          {t("menu.title")}
        </h1>
        <p className="text-[var(--rb-muted)] max-w-xl">{subtitle}</p>
        <div className="gold-divider mt-6" />
      </section>

      <section className="container-rb px-6 md:px-12 pb-8">
        <div className="flex flex-wrap gap-2">
          {CATS.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              data-testid={`menu-cat-${c}`}
              className={`px-5 py-2.5 text-xs uppercase tracking-widest border transition-all ${
                cat === c
                  ? "bg-[var(--rb-gold)] text-black border-[var(--rb-gold)]"
                  : "border-[var(--rb-border)] text-[var(--rb-cream)]/80 hover:border-[var(--rb-gold)] hover:text-[var(--rb-gold)]"
              }`}
            >
              {t(`menu.categories.${c}`)}
            </button>
          ))}
        </div>
      </section>

      <section className="container-rb px-6 md:px-12 pb-32">
        <div className="grid md:grid-cols-2 gap-8 md:gap-12">
          {filtered.map((item) => (
            <article
              key={item.id}
              data-testid={`menu-item-${item.id}`}
              className="flex gap-5 md:gap-6 surface p-5 md:p-6 group"
            >
              <div className="w-28 h-28 md:w-36 md:h-36 flex-shrink-0 overflow-hidden">
                <img
                  src={item.image_url}
                  alt={lang === "tr" ? item.name_tr : item.name_en}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  loading="lazy"
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-3 mb-2">
                  <h3 className="font-display text-2xl md:text-3xl truncate" style={{ color: "var(--rb-cream)" }}>
                    {lang === "tr" ? item.name_tr : item.name_en}
                  </h3>
                  <span className="text-sm tracking-widest font-medium whitespace-nowrap" style={{ color: "var(--rb-gold)" }}>
                    {item.price.toFixed(0)} ₺
                  </span>
                </div>
                <p className="text-xs md:text-sm text-[var(--rb-muted)] leading-relaxed line-clamp-3">
                  {lang === "tr" ? item.description_tr : item.description_en}
                </p>
              </div>
            </article>
          ))}
          {filtered.length === 0 && (
            <p className="text-[var(--rb-muted)] col-span-full text-center py-12">
              {lang === "tr" ? "Bu kategoride henüz ürün yok." : "No items in this category yet."}
            </p>
          )}
        </div>
      </section>
    </div>
  );
};

export default Menu;
