import React from "react";
import { useApp } from "@/contexts/AppContext";

const STORY_IMG = "https://images.unsplash.com/photo-1709548145082-04d0cde481d4?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200";
const KITCHEN_IMG = "https://images.pexels.com/photos/1309071/pexels-photo-1309071.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=900&w=1200";

const About = () => {
  const { t, lang, settings } = useApp();
  const sg = (key) => (settings ? settings[`${key}_${lang}`] || "" : "");

  return (
    <div data-testid="about-page" className="pt-32">
      <section className="container-rb px-6 md:px-12 pb-12">
        <p className="text-[10px] tracking-[0.4em] uppercase mb-3" style={{ color: "var(--rb-gold)" }}>
          Riva Bulvar Aspava
        </p>
        <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl mb-4" style={{ color: "var(--rb-cream)" }}>
          {t("about.title")}
        </h1>
        <div className="gold-divider" />
      </section>

      <section className="section-pad pt-8">
        <div className="container-rb grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl mb-6" style={{ color: "var(--rb-cream)" }}>
              {sg("about_story_title")}
            </h2>
            <p className="text-[var(--rb-cream)]/80 leading-relaxed text-base md:text-lg whitespace-pre-line">{sg("about_story_text")}</p>
          </div>
          <div className="lg:col-span-5">
            <div className="aspect-[3/4] overflow-hidden">
              <img src={STORY_IMG} alt="Story" className="w-full h-full object-cover" loading="lazy" />
            </div>
          </div>
        </div>
      </section>

      <section className="section-pad pt-0" style={{ background: "var(--rb-bg-soft)" }}>
        <div className="container-rb grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[
            { key: "mission", title: sg("about_mission_title"), text: sg("about_mission_text") },
            { key: "vision", title: sg("about_vision_title"), text: sg("about_vision_text") },
            { key: "quality", title: sg("about_quality_title"), text: sg("about_quality_text") },
          ].map((c, i) => (
            <article key={c.key} data-testid={`about-card-${i}`} className="surface p-8 md:p-10">
              <span className="block text-[10px] tracking-[0.4em] uppercase mb-4" style={{ color: "var(--rb-gold)" }}>0{i + 1}</span>
              <h3 className="font-display text-2xl md:text-3xl mb-4" style={{ color: "var(--rb-cream)" }}>{c.title}</h3>
              <p className="text-sm md:text-base text-[var(--rb-cream)]/75 leading-relaxed whitespace-pre-line">{c.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="relative">
        <div className="aspect-[16/7] overflow-hidden">
          <img src={KITCHEN_IMG} alt="Kitchen" className="w-full h-full object-cover" loading="lazy" />
        </div>
      </section>
    </div>
  );
};

export default About;
