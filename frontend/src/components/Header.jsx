import React, { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu, X, Globe } from "lucide-react";
import { useApp } from "@/contexts/AppContext";

const Header = () => {
  const { t, lang, toggleLang } = useApp();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const links = [
    { to: "/", key: "home" },
    { to: "/hakkimizda", key: "about" },
    { to: "/menu", key: "menu" },
    { to: "/galeri", key: "gallery" },
    { to: "/rezervasyon", key: "reservation" },
    { to: "/yorumlar", key: "reviews" },
    { to: "/iletisim", key: "contact" },
  ];

  return (
    <header
      data-testid="site-header"
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled ? "nav-glass py-3" : "py-6 bg-transparent"
      }`}
    >
      <div className="container-rb flex items-center justify-between px-6">
        <Link
          to="/"
          data-testid="logo-link"
          className="flex items-baseline gap-2 group"
        >
          <span
            className="font-display text-2xl md:text-3xl tracking-tight"
            style={{ color: "var(--rb-cream)" }}
          >
            Riva
          </span>
          <span
            className="font-display text-xl md:text-2xl italic"
            style={{ color: "var(--rb-gold)" }}
          >
            Bulvar
          </span>
          <span
            className="font-body text-[10px] md:text-xs tracking-[0.3em] uppercase ml-1"
            style={{ color: "var(--rb-muted)" }}
          >
            Aspava
          </span>
        </Link>

        <nav className="hidden lg:flex items-center gap-8">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === "/"}
              data-testid={`nav-${l.key}`}
              className={({ isActive }) =>
                `text-sm tracking-wide font-body transition-colors duration-300 ${
                  isActive ? "text-[var(--rb-gold)]" : "text-[var(--rb-cream)] hover:text-[var(--rb-gold)]"
                }`
              }
            >
              {t(`nav.${l.key}`)}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <button
            onClick={toggleLang}
            data-testid="lang-toggle"
            className="flex items-center gap-2 text-xs uppercase tracking-widest px-3 py-2 border border-[var(--rb-border)] hover:border-[var(--rb-gold)] transition-colors"
            style={{ color: "var(--rb-cream)" }}
          >
            <Globe size={14} />
            {lang.toUpperCase()}
          </button>
          <Link
            to="/rezervasyon"
            data-testid="header-reserve-btn"
            className="hidden md:inline-flex btn-gold px-5 py-2.5 text-xs uppercase tracking-widest font-medium"
          >
            {t("common.reserve")}
          </Link>
          <button
            onClick={() => setOpen((o) => !o)}
            data-testid="mobile-menu-btn"
            className="lg:hidden p-2"
            aria-label="menu"
            style={{ color: "var(--rb-cream)" }}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* mobile drawer */}
      <div
        data-testid="mobile-nav"
        className={`lg:hidden overflow-hidden transition-all duration-500 ${
          open ? "max-h-[80vh] mt-4" : "max-h-0"
        }`}
      >
        <div className="container-rb px-6 pb-6 flex flex-col gap-1 nav-glass border-t border-[var(--rb-border)]">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === "/"}
              data-testid={`mobile-nav-${l.key}`}
              className={({ isActive }) =>
                `py-3 border-b border-white/5 text-base ${
                  isActive ? "text-[var(--rb-gold)]" : "text-[var(--rb-cream)]"
                }`
              }
            >
              {t(`nav.${l.key}`)}
            </NavLink>
          ))}
          <Link
            to="/rezervasyon"
            data-testid="mobile-reserve-btn"
            className="btn-gold text-center mt-4 px-5 py-3 text-xs uppercase tracking-widest"
          >
            {t("common.reserve")}
          </Link>
        </div>
      </div>
    </header>
  );
};

export default Header;
