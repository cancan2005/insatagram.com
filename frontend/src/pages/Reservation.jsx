import React, { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import api, { fmtErr } from "@/lib/api";
import { useApp } from "@/contexts/AppContext";

const HERO_IMG = "https://images.pexels.com/photos/16046683/pexels-photo-16046683.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=900&w=1400";

const Reservation = () => {
  const { t, lang, settings } = useApp();
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    date: today,
    time: "19:00",
    party_size: 2,
    notes: "",
  });
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.post("/reservations", { ...form, party_size: parseInt(form.party_size) });
      setSuccess(true);
      setForm({ full_name: "", phone: "", date: today, time: "19:00", party_size: 2, notes: "" });
    } catch (err) {
      setError(fmtErr(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div data-testid="reservation-page" className="pt-32">
      <section className="container-rb px-6 md:px-12 pb-10">
        <p className="text-[10px] tracking-[0.4em] uppercase mb-3" style={{ color: "var(--rb-gold)" }}>
          {lang === "tr" ? "Bir masa, bir hikaye" : "A table, a story"}
        </p>
        <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl mb-4" style={{ color: "var(--rb-cream)" }}>
          {t("reservation.title")}
        </h1>
        <p className="text-[var(--rb-muted)] max-w-xl">{settings ? settings[`reservation_subtitle_${lang}`] : t("reservation.subtitle")}</p>
        <div className="gold-divider mt-6" />
      </section>

      <section className="section-pad pt-6">
        <div className="container-rb grid lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 hidden lg:block">
            <div className="aspect-[3/4] overflow-hidden">
              <img src={HERO_IMG} alt="Reserve" className="w-full h-full object-cover" loading="lazy" />
            </div>
          </div>

          <div className="lg:col-span-7">
            {success ? (
              <div data-testid="reservation-success" className="surface p-10 text-center">
                <CheckCircle2 size={48} color="#c9a961" className="mx-auto mb-6" />
                <h3 className="font-display text-3xl mb-4" style={{ color: "var(--rb-cream)" }}>
                  {lang === "tr" ? "Teşekkürler!" : "Thank You!"}
                </h3>
                <p className="text-[var(--rb-cream)]/80 mb-8">{t("reservation.success")}</p>
                <button
                  data-testid="reservation-new"
                  className="btn-outline-gold px-6 py-3 text-xs uppercase tracking-widest"
                  onClick={() => setSuccess(false)}
                >
                  {lang === "tr" ? "Yeni Rezervasyon" : "New Reservation"}
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="surface p-6 md:p-10 space-y-5" data-testid="reservation-form">
                <div className="grid sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs uppercase tracking-widest mb-2 text-[var(--rb-gold)]">
                      {t("reservation.name")}
                    </label>
                    <input
                      data-testid="res-name"
                      required
                      minLength={2}
                      className="rb-input"
                      value={form.full_name}
                      onChange={(e) => update("full_name", e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-widest mb-2 text-[var(--rb-gold)]">
                      {t("reservation.phone")}
                    </label>
                    <input
                      data-testid="res-phone"
                      required
                      className="rb-input"
                      value={form.phone}
                      placeholder="+90 5xx xxx xx xx"
                      onChange={(e) => update("phone", e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-5">
                  <div>
                    <label className="block text-xs uppercase tracking-widest mb-2 text-[var(--rb-gold)]">
                      {t("reservation.date")}
                    </label>
                    <input
                      data-testid="res-date"
                      type="date"
                      required
                      min={today}
                      className="rb-input"
                      value={form.date}
                      onChange={(e) => update("date", e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-widest mb-2 text-[var(--rb-gold)]">
                      {t("reservation.time")}
                    </label>
                    <input
                      data-testid="res-time"
                      type="time"
                      required
                      className="rb-input"
                      value={form.time}
                      onChange={(e) => update("time", e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-widest mb-2 text-[var(--rb-gold)]">
                      {t("reservation.party")}
                    </label>
                    <input
                      data-testid="res-party"
                      type="number"
                      min={1}
                      max={50}
                      required
                      className="rb-input"
                      value={form.party_size}
                      onChange={(e) => update("party_size", e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-widest mb-2 text-[var(--rb-gold)]">
                    {t("reservation.notes")}
                  </label>
                  <textarea
                    data-testid="res-notes"
                    rows={4}
                    className="rb-input resize-none"
                    placeholder={t("reservation.notesPh")}
                    value={form.notes}
                    onChange={(e) => update("notes", e.target.value)}
                  />
                </div>

                {error && (
                  <p data-testid="res-error" className="text-sm" style={{ color: "#e87b7b" }}>{error}</p>
                )}

                <button
                  type="submit"
                  data-testid="res-submit"
                  disabled={submitting}
                  className="btn-gold w-full md:w-auto px-10 py-4 text-xs uppercase tracking-[0.25em] disabled:opacity-60"
                >
                  {submitting ? t("common.loading") : t("reservation.submit")}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Reservation;
