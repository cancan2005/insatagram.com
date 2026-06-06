import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import api from "@/lib/api";
import { useApp } from "@/contexts/AppContext";

const Gallery = () => {
  const { t, lang, settings } = useApp();
  const [images, setImages] = useState([]);
  const [active, setActive] = useState(null);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    api.get("/gallery").then((r) => setImages(r.data)).catch(() => {});
  }, []);

  const filtered = filter === "all" ? images : images.filter((i) => i.category === filter);
  const subtitle = settings ? settings[`gallery_subtitle_${lang}`] : t("gallery.subtitle");

  return (
    <div data-testid="gallery-page" className="pt-32">
      <section className="container-rb px-6 md:px-12 pb-10">
        <p className="text-[10px] tracking-[0.4em] uppercase mb-3" style={{ color: "var(--rb-gold)" }}>
          {lang === "tr" ? "Görseller" : "Visuals"}
        </p>
        <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl mb-4" style={{ color: "var(--rb-cream)" }}>
          {t("gallery.title")}
        </h1>
        <p className="text-[var(--rb-muted)] max-w-xl">{subtitle}</p>
        <div className="gold-divider mt-6" />
      </section>

      <section className="container-rb px-6 md:px-12 pb-8">
        <div className="flex gap-2">
          {[
            { k: "all", tr: "Tümü", en: "All" },
            { k: "food", tr: "Yemek", en: "Food" },
            { k: "venue", tr: "Mekan", en: "Venue" },
          ].map((c) => (
            <button
              key={c.k}
              data-testid={`gallery-filter-${c.k}`}
              onClick={() => setFilter(c.k)}
              className={`px-5 py-2.5 text-xs uppercase tracking-widest border transition-all ${
                filter === c.k
                  ? "bg-[var(--rb-gold)] text-black border-[var(--rb-gold)]"
                  : "border-[var(--rb-border)] text-[var(--rb-cream)]/80 hover:border-[var(--rb-gold)]"
              }`}
            >
              {lang === "tr" ? c.tr : c.en}
            </button>
          ))}
        </div>
      </section>

      <section className="container-rb px-6 md:px-12 pb-32">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-5">
          {filtered.map((img, idx) => (
            <button
              key={img.id}
              data-testid={`gallery-item-${img.id}`}
              onClick={() => setActive(img)}
              className={`overflow-hidden group ${idx % 5 === 0 ? "md:row-span-2 md:aspect-[3/5]" : "aspect-square"}`}
            >
              <img
                src={img.url}
                alt={lang === "tr" ? img.caption_tr : img.caption_en}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                loading="lazy"
              />
            </button>
          ))}
        </div>
      </section>

      {active && (
        <div
          data-testid="lightbox"
          className="lightbox"
          onClick={() => setActive(null)}
        >
          <button
            data-testid="lightbox-close"
            className="absolute top-6 right-6 text-[var(--rb-cream)] p-3 rounded-full border border-[var(--rb-gold)] hover:bg-[var(--rb-gold)] hover:text-black transition-colors"
            onClick={(e) => { e.stopPropagation(); setActive(null); }}
          >
            <X size={20} />
          </button>
          <img src={active.url} alt={active.caption_tr} onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
};

export default Gallery;
