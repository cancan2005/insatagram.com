import React, { useEffect, useState, useCallback } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, UtensilsCrossed, Image as ImageIcon, CalendarCheck, MessageSquare, Settings as SettingsIcon, LogOut, Trash2, Check, X, Plus
} from "lucide-react";
import api, { fmtErr } from "@/lib/api";
import { useApp } from "@/contexts/AppContext";

const CATS = ["aspava", "kebap", "izgara", "corba", "tatli", "icecek"];

const AdminDashboard = () => {
  const { user, logout, authChecked, t, refreshSettings } = useApp();
  const navigate = useNavigate();
  const [tab, setTab] = useState("overview");
  const [stats, setStats] = useState(null);
  const [menu, setMenu] = useState([]);
  const [gallery, setGallery] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState("");

  const loadOverview = useCallback(() => api.get("/admin/stats").then((r) => setStats(r.data)).catch((e) => setError(fmtErr(e))), []);
  const loadMenu = useCallback(() => api.get("/menu/all").then((r) => setMenu(r.data)).catch((e) => setError(fmtErr(e))), []);
  const loadGallery = useCallback(() => api.get("/gallery").then((r) => setGallery(r.data)).catch(() => {}), []);
  const loadReservations = useCallback(() => api.get("/reservations").then((r) => setReservations(r.data)).catch(() => {}), []);
  const loadReviews = useCallback(() => api.get("/reviews/all").then((r) => setReviews(r.data)).catch(() => {}), []);
  const loadSettings = useCallback(() => api.get("/settings").then((r) => setSettings(r.data)).catch(() => {}), []);

  useEffect(() => {
    if (!user) return;
    loadOverview();
    loadMenu();
    loadGallery();
    loadReservations();
    loadReviews();
    loadSettings();
  }, [user, loadOverview, loadMenu, loadGallery, loadReservations, loadReviews, loadSettings]);

  if (!authChecked) return <div className="pt-40 text-center text-[var(--rb-muted)]">{t("common.loading")}</div>;
  if (!user) return <Navigate to="/admin" replace />;

  const doLogout = () => { logout(); navigate("/admin", { replace: true }); };

  return (
    <div data-testid="admin-dashboard" className="pt-28 min-h-screen">
      <div className="container-rb px-6 md:px-12">
        <div className="flex flex-col md:flex-row justify-between md:items-center mb-8 gap-4">
          <div>
            <h1 className="font-display text-4xl md:text-5xl" style={{ color: "var(--rb-cream)" }}>{t("admin.dashboard")}</h1>
            <p className="text-sm text-[var(--rb-muted)]">{user.email}</p>
          </div>
          <button data-testid="admin-logout" onClick={doLogout} className="btn-outline-gold px-5 py-2.5 text-xs uppercase tracking-widest inline-flex items-center gap-2 self-start">
            <LogOut size={14} /> {t("admin.logout")}
          </button>
        </div>

        <div className="flex flex-wrap gap-2 mb-8 border-b border-[var(--rb-border)] pb-4">
          {[
            { k: "overview", icon: LayoutDashboard, label: t("admin.tabs.overview") },
            { k: "menu", icon: UtensilsCrossed, label: t("admin.tabs.menu") },
            { k: "gallery", icon: ImageIcon, label: t("admin.tabs.gallery") },
            { k: "reservations", icon: CalendarCheck, label: t("admin.tabs.reservations") },
            { k: "reviews", icon: MessageSquare, label: t("admin.tabs.reviews") },
            { k: "settings", icon: SettingsIcon, label: t("admin.tabs.settings") },
          ].map((it) => (
            <button
              key={it.k}
              data-testid={`tab-${it.k}`}
              onClick={() => setTab(it.k)}
              className={`px-4 py-2 text-xs uppercase tracking-widest border inline-flex items-center gap-2 transition-all ${
                tab === it.k ? "bg-[var(--rb-gold)] text-black border-[var(--rb-gold)]" : "border-[var(--rb-border)] text-[var(--rb-cream)]/85 hover:border-[var(--rb-gold)]"
              }`}
            >
              <it.icon size={14} /> {it.label}
            </button>
          ))}
        </div>

        {error && <p data-testid="admin-dashboard-error" className="text-sm mb-4" style={{ color: "#e87b7b" }}>{error}</p>}

        {tab === "overview" && stats && (
          <div data-testid="stats-grid" className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { k: "reservations_pending", l: t("admin.stats.pendingReservations") },
              { k: "reservations_total", l: t("admin.stats.totalReservations") },
              { k: "reviews_pending", l: t("admin.stats.pendingReviews") },
              { k: "reviews_total", l: t("admin.stats.totalReviews") },
              { k: "menu_total", l: t("admin.stats.menuItems") },
              { k: "gallery_total", l: t("admin.stats.galleryItems") },
            ].map((c) => (
              <div key={c.k} className="surface p-6">
                <p className="text-xs uppercase tracking-widest text-[var(--rb-muted)] mb-3">{c.l}</p>
                <p className="font-display text-5xl" style={{ color: "var(--rb-gold)" }}>{stats[c.k]}</p>
              </div>
            ))}
          </div>
        )}

        {tab === "menu" && <MenuTab items={menu} reload={loadMenu} />}
        {tab === "gallery" && <GalleryTab items={gallery} reload={loadGallery} />}
        {tab === "reservations" && <ReservationsTab items={reservations} reload={loadReservations} />}
        {tab === "reviews" && <ReviewsTab items={reviews} reload={loadReviews} />}
        {tab === "settings" && settings && <SettingsTab data={settings} reload={async () => { await loadSettings(); refreshSettings(); }} />}
      </div>
    </div>
  );
};

const EMPTY_MENU = { name_tr: "", name_en: "", description_tr: "", description_en: "", price: 0, category: "aspava", image_url: "", featured: false, active: true, order: 0 };

const MenuTab = ({ items, reload }) => {
  const [edit, setEdit] = useState(null);
  const save = async (e) => {
    e.preventDefault();
    const payload = { ...edit, price: parseFloat(edit.price), order: parseInt(edit.order || 0) };
    if (edit.id) await api.put(`/menu/${edit.id}`, payload);
    else await api.post("/menu", payload);
    setEdit(null); reload();
  };
  const del = async (id) => { if (!window.confirm("Silinsin mi?")) return; await api.delete(`/menu/${id}`); reload(); };

  return (
    <div data-testid="menu-tab">
      <div className="flex justify-between items-center mb-5">
        <h3 className="font-display text-2xl" style={{ color: "var(--rb-cream)" }}>{items.length} ürün</h3>
        <button data-testid="menu-add" onClick={() => setEdit({ ...EMPTY_MENU })} className="btn-gold px-5 py-2.5 text-xs uppercase tracking-widest inline-flex items-center gap-2"><Plus size={14}/> Yeni</button>
      </div>
      <div className="grid gap-3">
        {items.map((it) => (
          <div key={it.id} data-testid={`menu-row-${it.id}`} className="surface p-4 flex items-center gap-4">
            <img src={it.image_url} alt="" className="w-14 h-14 object-cover" />
            <div className="flex-1 min-w-0">
              <p className="font-display text-lg" style={{ color: "var(--rb-cream)" }}>{it.name_tr} <span className="text-xs text-[var(--rb-muted)]">/ {it.name_en}</span></p>
              <p className="text-xs text-[var(--rb-muted)] uppercase tracking-widest">{it.category} · {it.price}₺ {it.featured && "· ★"}</p>
            </div>
            <button onClick={() => setEdit({ ...it })} data-testid={`menu-edit-${it.id}`} className="btn-outline-gold px-3 py-2 text-xs uppercase">Düzenle</button>
            <button onClick={() => del(it.id)} data-testid={`menu-del-${it.id}`} className="p-2 text-[var(--rb-cream)] hover:text-red-400"><Trash2 size={16} /></button>
          </div>
        ))}
      </div>

      {edit && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={save} className="surface p-6 md:p-8 w-full max-w-2xl my-8 space-y-4" data-testid="menu-modal">
            <h3 className="font-display text-2xl" style={{ color: "var(--rb-cream)" }}>{edit.id ? "Düzenle" : "Yeni Ürün"}</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <input data-testid="m-name-tr" required placeholder="Ad (TR)" className="rb-input" value={edit.name_tr} onChange={(e) => setEdit({ ...edit, name_tr: e.target.value })} />
              <input data-testid="m-name-en" required placeholder="Name (EN)" className="rb-input" value={edit.name_en} onChange={(e) => setEdit({ ...edit, name_en: e.target.value })} />
            </div>
            <textarea data-testid="m-desc-tr" rows={2} placeholder="Açıklama (TR)" className="rb-input resize-none" value={edit.description_tr} onChange={(e) => setEdit({ ...edit, description_tr: e.target.value })} />
            <textarea data-testid="m-desc-en" rows={2} placeholder="Description (EN)" className="rb-input resize-none" value={edit.description_en} onChange={(e) => setEdit({ ...edit, description_en: e.target.value })} />
            <div className="grid sm:grid-cols-3 gap-4">
              <input data-testid="m-price" required type="number" step="0.01" placeholder="Fiyat" className="rb-input" value={edit.price} onChange={(e) => setEdit({ ...edit, price: e.target.value })} />
              <select data-testid="m-category" className="rb-input" value={edit.category} onChange={(e) => setEdit({ ...edit, category: e.target.value })}>
                {CATS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <input data-testid="m-order" type="number" placeholder="Sıra" className="rb-input" value={edit.order} onChange={(e) => setEdit({ ...edit, order: e.target.value })} />
            </div>
            <input data-testid="m-image" required placeholder="Görsel URL" className="rb-input" value={edit.image_url} onChange={(e) => setEdit({ ...edit, image_url: e.target.value })} />
            <div className="flex gap-6">
              <label className="text-sm flex items-center gap-2"><input data-testid="m-featured" type="checkbox" checked={edit.featured} onChange={(e) => setEdit({ ...edit, featured: e.target.checked })} /> Öne çıkan</label>
              <label className="text-sm flex items-center gap-2"><input data-testid="m-active" type="checkbox" checked={edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} /> Aktif</label>
            </div>
            <div className="flex gap-3 pt-2">
              <button data-testid="m-save" type="submit" className="btn-gold px-6 py-2.5 text-xs uppercase tracking-widest">Kaydet</button>
              <button data-testid="m-cancel" type="button" onClick={() => setEdit(null)} className="btn-outline-gold px-6 py-2.5 text-xs uppercase tracking-widest">İptal</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

const GalleryTab = ({ items, reload }) => {
  const [adding, setAdding] = useState({ url: "", caption_tr: "", caption_en: "", category: "food", order: 0 });
  const add = async (e) => {
    e.preventDefault();
    await api.post("/gallery", { ...adding, order: parseInt(adding.order || 0) });
    setAdding({ url: "", caption_tr: "", caption_en: "", category: "food", order: 0 });
    reload();
  };
  const del = async (id) => { if (!window.confirm("Silinsin mi?")) return; await api.delete(`/gallery/${id}`); reload(); };

  return (
    <div data-testid="gallery-tab">
      <form onSubmit={add} className="surface p-5 mb-6 grid md:grid-cols-5 gap-3" data-testid="gallery-add-form">
        <input data-testid="g-url" required placeholder="Görsel URL" className="rb-input md:col-span-2" value={adding.url} onChange={(e) => setAdding({ ...adding, url: e.target.value })} />
        <input data-testid="g-caption-tr" placeholder="Başlık TR" className="rb-input" value={adding.caption_tr} onChange={(e) => setAdding({ ...adding, caption_tr: e.target.value })} />
        <select data-testid="g-category" className="rb-input" value={adding.category} onChange={(e) => setAdding({ ...adding, category: e.target.value })}>
          <option value="food">food</option>
          <option value="venue">venue</option>
        </select>
        <button data-testid="g-submit" type="submit" className="btn-gold px-4 py-2 text-xs uppercase tracking-widest">Ekle</button>
      </form>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {items.map((g) => (
          <div key={g.id} data-testid={`g-item-${g.id}`} className="relative group">
            <img src={g.url} alt="" className="w-full aspect-square object-cover" />
            <button data-testid={`g-del-${g.id}`} onClick={() => del(g.id)} className="absolute top-2 right-2 p-2 bg-black/70 text-white hover:bg-red-600 opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 size={14} /></button>
          </div>
        ))}
      </div>
    </div>
  );
};

const ReservationsTab = ({ items, reload }) => {
  const setStatus = async (id, status) => { await api.patch(`/reservations/${id}`, { status }); reload(); };
  const del = async (id) => { if (!window.confirm("Silinsin mi?")) return; await api.delete(`/reservations/${id}`); reload(); };
  const colors = { pending: "#c9a961", confirmed: "#7dd3a4", cancelled: "#e87b7b" };
  return (
    <div data-testid="reservations-tab" className="space-y-3">
      {items.length === 0 && <p className="text-[var(--rb-muted)]">Henüz rezervasyon yok.</p>}
      {items.map((r) => (
        <div key={r.id} data-testid={`res-row-${r.id}`} className="surface p-5 grid md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-3">
            <p className="font-medium text-[var(--rb-cream)]">{r.full_name}</p>
            <p className="text-xs text-[var(--rb-muted)]">{r.phone}</p>
          </div>
          <div className="md:col-span-3 text-sm text-[var(--rb-cream)]/85">{r.date} · {r.time} · {r.party_size} kişi</div>
          <div className="md:col-span-3 text-xs text-[var(--rb-muted)] truncate">{r.notes || "—"}</div>
          <div className="md:col-span-1 text-xs uppercase tracking-widest" style={{ color: colors[r.status] }}>{r.status}</div>
          <div className="md:col-span-2 flex gap-2 justify-end">
            <button data-testid={`res-confirm-${r.id}`} onClick={() => setStatus(r.id, "confirmed")} className="p-2 text-green-300 hover:text-green-200"><Check size={16} /></button>
            <button data-testid={`res-cancel-${r.id}`} onClick={() => setStatus(r.id, "cancelled")} className="p-2 text-yellow-300 hover:text-yellow-200"><X size={16} /></button>
            <button data-testid={`res-del-${r.id}`} onClick={() => del(r.id)} className="p-2 text-red-300 hover:text-red-200"><Trash2 size={16} /></button>
          </div>
        </div>
      ))}
    </div>
  );
};

const ReviewsTab = ({ items, reload }) => {
  const toggle = async (id, approved) => { await api.patch(`/reviews/${id}`, { approved }); reload(); };
  const del = async (id) => { if (!window.confirm("Silinsin mi?")) return; await api.delete(`/reviews/${id}`); reload(); };
  return (
    <div data-testid="reviews-tab" className="space-y-3">
      {items.length === 0 && <p className="text-[var(--rb-muted)]">Henüz yorum yok.</p>}
      {items.map((r) => (
        <div key={r.id} data-testid={`rev-row-${r.id}`} className="surface p-5">
          <div className="flex justify-between mb-2 gap-3">
            <div>
              <p className="font-medium text-[var(--rb-cream)]">{r.name}</p>
              <p className="text-xs text-[var(--rb-gold)]">{"★".repeat(r.rating)}</p>
            </div>
            <div className="flex gap-2">
              <button data-testid={`rev-approve-${r.id}`} onClick={() => toggle(r.id, !r.approved)} className={`px-3 py-1.5 text-xs uppercase tracking-widest border ${r.approved ? "bg-[var(--rb-gold)] text-black border-[var(--rb-gold)]" : "border-[var(--rb-border)] text-[var(--rb-cream)]/85"}`}>
                {r.approved ? "Onaylı" : "Onayla"}
              </button>
              <button data-testid={`rev-del-${r.id}`} onClick={() => del(r.id)} className="p-1.5 text-red-300"><Trash2 size={16} /></button>
            </div>
          </div>
          <p className="text-sm text-[var(--rb-cream)]/85">{r.comment}</p>
        </div>
      ))}
    </div>
  );
};

const SettingsTab = ({ data, reload }) => {
  const [form, setForm] = useState(data);
  const [saved, setSaved] = useState(false);
  const fields = [
    { k: "phone", l: "Telefon" }, { k: "whatsapp", l: "WhatsApp (yalnızca rakam)" }, { k: "email", l: "E-posta" },
    { k: "address_tr", l: "Adres (TR)" }, { k: "address_en", l: "Address (EN)" },
    { k: "hours_tr", l: "Çalışma Saatleri (TR)" }, { k: "hours_en", l: "Hours (EN)" },
    { k: "instagram", l: "Instagram URL" }, { k: "google_maps_embed", l: "Google Maps Embed URL", wide: true },
    { k: "hero_title_tr", l: "Hero Başlık (TR)" }, { k: "hero_title_en", l: "Hero Title (EN)" },
    { k: "hero_subtitle_tr", l: "Hero Alt Başlık (TR)" }, { k: "hero_subtitle_en", l: "Hero Subtitle (EN)" },
    { k: "seo_title_tr", l: "SEO Title (TR)" }, { k: "seo_title_en", l: "SEO Title (EN)" },
    { k: "seo_description_tr", l: "SEO Description (TR)", wide: true }, { k: "seo_description_en", l: "SEO Description (EN)", wide: true },
  ];
  const save = async (e) => {
    e.preventDefault();
    await api.put("/settings", form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    reload();
  };
  return (
    <form onSubmit={save} data-testid="settings-tab" className="surface p-6 md:p-8 grid md:grid-cols-2 gap-4">
      {fields.map((f) => (
        <div key={f.k} className={f.wide ? "md:col-span-2" : ""}>
          <label className="block text-xs uppercase tracking-widest mb-2 text-[var(--rb-gold)]">{f.l}</label>
          <input data-testid={`s-${f.k}`} className="rb-input" value={form[f.k] || ""} onChange={(e) => setForm({ ...form, [f.k]: e.target.value })} />
        </div>
      ))}
      <div className="md:col-span-2 flex items-center gap-4">
        <button data-testid="s-save" type="submit" className="btn-gold px-8 py-3 text-xs uppercase tracking-widest">Kaydet</button>
        {saved && <span className="text-xs text-[var(--rb-gold)]">Kaydedildi.</span>}
      </div>
    </form>
  );
};

export default AdminDashboard;
