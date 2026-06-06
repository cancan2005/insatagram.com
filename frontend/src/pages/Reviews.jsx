import React, { useEffect, useState } from "react";
import { Star } from "lucide-react";
import api, { fmtErr } from "@/lib/api";
import { useApp } from "@/contexts/AppContext";

const Reviews = () => {
  const { t, lang, settings } = useApp();
  const [reviews, setReviews] = useState([]);
  const [form, setForm] = useState({ name: "", rating: 5, comment: "" });
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const load = () => api.get("/reviews").then((r) => setReviews(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/reviews", { ...form, rating: parseInt(form.rating) });
      setSubmitted(true);
      setForm({ name: "", rating: 5, comment: "" });
    } catch (err) {
      setError(fmtErr(err));
    }
  };

  return (
    <div data-testid="reviews-page" className="pt-32">
      <section className="container-rb px-6 md:px-12 pb-10">
        <p className="text-[10px] tracking-[0.4em] uppercase mb-3" style={{ color: "var(--rb-gold)" }}>
          {lang === "tr" ? "Misafir Hatıraları" : "Guest Memories"}
        </p>
        <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl mb-4" style={{ color: "var(--rb-cream)" }}>
          {t("reviews.title")}
        </h1>
        <p className="text-[var(--rb-muted)] max-w-xl">{settings ? settings[`reviews_subtitle_${lang}`] : t("reviews.subtitle")}</p>
        <div className="gold-divider mt-6" />
      </section>

      <section className="container-rb px-6 md:px-12 pb-16">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {reviews.map((r) => (
            <article key={r.id} data-testid={`pub-review-${r.id}`} className="surface p-8">
              <div className="flex gap-1 mb-4">
                {Array.from({ length: r.rating }).map((_, i) => (
                  <Star key={i} size={14} fill="#c9a961" color="#c9a961" />
                ))}
              </div>
              <p className="font-display text-lg italic text-[var(--rb-cream)]/85 leading-relaxed mb-5">&ldquo;{r.comment}&rdquo;</p>
              <p className="text-xs uppercase tracking-widest" style={{ color: "var(--rb-gold)" }}>— {r.name}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section-pad pt-6" style={{ background: "var(--rb-bg-soft)" }}>
        <div className="container-rb max-w-2xl">
          <h2 className="font-display text-3xl sm:text-4xl mb-6" style={{ color: "var(--rb-cream)" }}>{t("reviews.leaveTitle")}</h2>
          {submitted ? (
            <div data-testid="review-success" className="surface p-8 text-center">
              <p className="text-[var(--rb-cream)]/85 mb-4">{t("reviews.pending")}</p>
              <button onClick={() => setSubmitted(false)} className="btn-outline-gold px-6 py-2.5 text-xs uppercase tracking-widest">
                {lang === "tr" ? "Yeni Yorum" : "New Review"}
              </button>
            </div>
          ) : (
            <form data-testid="review-form" onSubmit={submit} className="space-y-5">
              <div>
                <label className="block text-xs uppercase tracking-widest mb-2 text-[var(--rb-gold)]">{t("reviews.name")}</label>
                <input
                  data-testid="rev-name"
                  required
                  minLength={2}
                  className="rb-input"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-widest mb-2 text-[var(--rb-gold)]">{t("reviews.rating")}</label>
                <div className="flex gap-2" data-testid="rev-rating">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      data-testid={`rev-rating-${n}`}
                      onClick={() => setForm((f) => ({ ...f, rating: n }))}
                      className="p-1"
                    >
                      <Star size={28} fill={n <= form.rating ? "#c9a961" : "none"} color="#c9a961" />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs uppercase tracking-widest mb-2 text-[var(--rb-gold)]">{t("reviews.comment")}</label>
                <textarea
                  data-testid="rev-comment"
                  rows={5}
                  required
                  minLength={5}
                  className="rb-input resize-none"
                  value={form.comment}
                  onChange={(e) => setForm((f) => ({ ...f, comment: e.target.value }))}
                />
              </div>
              {error && <p data-testid="rev-error" className="text-sm" style={{ color: "#e87b7b" }}>{error}</p>}
              <button data-testid="rev-submit" type="submit" className="btn-gold px-10 py-3.5 text-xs uppercase tracking-[0.25em]">
                {t("reviews.submit")}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
};

export default Reviews;
