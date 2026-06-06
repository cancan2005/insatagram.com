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

const SETTINGS_GROUPS = [
  {
    title: "İletişim Bilgileri",
    fields: [
      { k: "phone", l: "Telefon" },
      { k: "whatsapp", l: "WhatsApp (yalnızca rakam)" },
      { k: "email", l: "E-posta" },
      { k: "instagram", l: "Instagram URL" },
    ],
  },
  {
    title: "Adres & Çalışma Saatleri",
    fields: [
      { k: "address_tr", l: "Adres (TR)", textarea: true },
      { k: "address_en", l: "Address (EN)", textarea: true },
      { k: "hours_tr", l: "Çalışma Saatleri (TR)" },
      { k: "hours_en", l: "Hours (EN)" },
      { k: "google_maps_embed", l: "Google Maps Embed URL", wide: true },
    ],
  },
  {
    title: "Hero (Üst Bölüm)",
    fields: [
      { k: "home_hero_badge_tr", l: "Üst Etiket (TR)" },
      { k: "home_hero_badge_en", l: "Top Badge (EN)" },
      { k: "hero_title_tr", l: "Ana Başlık (TR)" },
      { k: "hero_title_en", l: "Hero Title (EN)" },
      { k: "hero_subtitle_tr", l: "Alt Başlık (TR)", textarea: true },
      { k: "hero_subtitle_en", l: "Hero Subtitle (EN)", textarea: true },
    ],
  },
  {
    title: "Ana Sayfa — Öne Çıkanlar Bölümü",
    fields: [
      { k: "home_featured_title_tr", l: "Bölüm Başlığı (TR)" },
      { k: "home_featured_title_en", l: "Section Title (EN)" },
      { k: "home_featured_sub_tr", l: "Bölüm Alt Yazısı (TR)", textarea: true },
      { k: "home_featured_sub_en", l: "Section Subtitle (EN)", textarea: true },
    ],
  },
  {
    title: "Ana Sayfa — Hakkımızda Özeti",
    fields: [
      { k: "home_about_title_tr", l: "Başlık (TR)" },
      { k: "home_about_title_en", l: "Title (EN)" },
      { k: "home_about_text_tr", l: "Metin (TR)", textarea: true, rows: 5 },
      { k: "home_about_text_en", l: "Text (EN)", textarea: true, rows: 5 },
    ],
  },
  {
    title: "Ana Sayfa — Yorumlar & Hızlı İletişim",
    fields: [
      { k: "home_reviews_title_tr", l: "Yorumlar Başlığı (TR)" },
      { k: "home_reviews_title_en", l: "Reviews Title (EN)" },
      { k: "home_contact_quick_tr", l: "Hızlı İletişim Başlığı (TR)" },
      { k: "home_contact_quick_en", l: "Quick Contact Title (EN)" },
      { k: "home_contact_quick_sub_tr", l: "Açıklama (TR)", textarea: true },
      { k: "home_contact_quick_sub_en", l: "Description (EN)", textarea: true },
    ],
  },
  {
    title: "Hakkımızda Sayfası — Hikayemiz",
    fields: [
      { k: "about_story_title_tr", l: "Başlık (TR)" },
      { k: "about_story_title_en", l: "Title (EN)" },
      { k: "about_story_text_tr", l: "Hikaye Metni (TR)", textarea: true, rows: 6 },
      { k: "about_story_text_en", l: "Story Text (EN)", textarea: true, rows: 6 },
    ],
  },
  {
    title: "Hakkımızda Sayfası — Misyon / Vizyon / Kalite",
    fields: [
      { k: "about_mission_title_tr", l: "Misyon Başlık (TR)" },
      { k: "about_mission_title_en", l: "Mission Title (EN)" },
      { k: "about_mission_text_tr", l: "Misyon Metni (TR)", textarea: true, rows: 4 },
      { k: "about_mission_text_en", l: "Mission Text (EN)", textarea: true, rows: 4 },
      { k: "about_vision_title_tr", l: "Vizyon Başlık (TR)" },
      { k: "about_vision_title_en", l: "Vision Title (EN)" },
      { k: "about_vision_text_tr", l: "Vizyon Metni (TR)", textarea: true, rows: 4 },
      { k: "about_vision_text_en", l: "Vision Text (EN)", textarea: true, rows: 4 },
      { k: "about_quality_title_tr", l: "Kalite Başlık (TR)" },
      { k: "about_quality_title_en", l: "Quality Title (EN)" },
      { k: "about_quality_text_tr", l: "Kalite Metni (TR)", textarea: true, rows: 4 },
      { k: "about_quality_text_en", l: "Quality Text (EN)", textarea: true, rows: 4 },
    ],
  },
  {
    title: "Diğer Sayfa Alt Başlıkları",
    fields: [
      { k: "menu_subtitle_tr", l: "Menü Alt Başlığı (TR)" },
      { k: "menu_subtitle_en", l: "Menu Subtitle (EN)" },
      { k: "gallery_subtitle_tr", l: "Galeri Alt Başlığı (TR)" },
      { k: "gallery_subtitle_en", l: "Gallery Subtitle (EN)" },
      { k: "reservation_subtitle_tr", l: "Rezervasyon Alt Başlığı (TR)" },
      { k: "reservation_subtitle_en", l: "Reservation Subtitle (EN)" },
      { k: "reviews_subtitle_tr", l: "Yorumlar Alt Başlığı (TR)" },
      { k: "reviews_subtitle_en", l: "Reviews Subtitle (EN)" },
      { k: "contact_subtitle_tr", l: "İletişim Alt Başlığı (TR)" },
      { k: "contact_subtitle_en", l: "Contact Subtitle (EN)" },
    ],
  },
  {
    title: "Alt Bilgi (Footer)",
    fields: [
      { k: "footer_tagline_tr", l: "Açıklama (TR)", textarea: true, wide: true },
      { k: "footer_tagline_en", l: "Tagline (EN)", textarea: true, wide: true },
    ],
  },
  {
    title: "SEO (Arama Motoru)",
    fields: [
      { k: "seo_title_tr", l: "SEO Title (TR)" },
      { k: "seo_title_en", l: "SEO Title (EN)" },
      { k: "seo_description_tr", l: "SEO Description (TR)", textarea: true, wide: true },
      { k: "seo_description_en", l: "SEO Description (EN)", textarea: true, wide: true },
    ],
  },
];

const SettingsTab = ({ data, reload }) => {
  const [form, setForm] = useState(data);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [openGroup, setOpenGroup] = useState(0);

  const save = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.put("/settings", form);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      reload();
    } catch (err) {
      setError(fmtErr(err));
    }
  };

  return (
    <form onSubmit={save} data-testid="settings-tab" className="space-y-4">
      <div className="surface p-4 md:p-5 flex items-center justify-between sticky top-24 z-10" style={{ background: "var(--rb-bg-soft)" }}>
        <p className="text-xs uppercase tracking-widest text-[var(--rb-muted)]">
          Tüm yazıları aşağıdaki bölümlerden düzenleyin
        </p>
        <div className="flex items-center gap-4">
          {saved && <span data-testid="s-saved-msg" className="text-xs text-[var(--rb-gold)]">Kaydedildi ✓</span>}
          {error && <span className="text-xs" style={{ color: "#e87b7b" }}>{error}</span>}
          <button data-testid="s-save" type="submit" className="btn-gold px-6 py-2.5 text-xs uppercase tracking-widest">Tümünü Kaydet</button>
        </div>
      </div>

      {SETTINGS_GROUPS.map((g, gi) => (
        <details
          key={g.title}
          open={openGroup === gi}
          onToggle={(e) => { if (e.target.open) setOpenGroup(gi); }}
          className="surface"
          data-testid={`settings-group-${gi}`}
        >
          <summary className="cursor-pointer px-6 py-4 font-display text-xl flex items-center justify-between" style={{ color: "var(--rb-cream)" }}>
            <span>{g.title}</span>
            <span className="text-xs uppercase tracking-widest text-[var(--rb-gold)]">{g.fields.length} alan</span>
          </summary>
          <div className="px-6 pb-6 grid md:grid-cols-2 gap-4">
            {g.fields.map((f) => (
              <div key={f.k} className={f.wide ? "md:col-span-2" : ""}>
                <label className="block text-xs uppercase tracking-widest mb-2 text-[var(--rb-gold)]">{f.l}</label>
                {f.textarea ? (
                  <textarea
                    data-testid={`s-${f.k}`}
                    rows={f.rows || 3}
                    className="rb-input resize-y"
                    value={form[f.k] || ""}
                    onChange={(e) => setForm({ ...form, [f.k]: e.target.value })}
                  />
                ) : (
                  <input
                    data-testid={`s-${f.k}`}
                    className="rb-input"
                    value={form[f.k] || ""}
                    onChange={(e) => setForm({ ...form, [f.k]: e.target.value })}
                  />
                )}
              </div>
            ))}
          </div>
        </details>
      ))}
    </form>
  );
};

export default AdminDashboard;
