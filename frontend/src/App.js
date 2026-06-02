import React, { useEffect } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AppProvider, useApp } from "@/contexts/AppContext";
import Layout from "@/components/Layout";
import Home from "@/pages/Home";
import About from "@/pages/About";
import Menu from "@/pages/Menu";
import Gallery from "@/pages/Gallery";
import Reservation from "@/pages/Reservation";
import Contact from "@/pages/Contact";
import Reviews from "@/pages/Reviews";
import AdminLogin from "@/pages/AdminLogin";
import AdminDashboard from "@/pages/AdminDashboard";

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
};

const SeoHead = () => {
  const { lang, settings } = useApp();
  useEffect(() => {
    if (!settings) return;
    const title = lang === "tr" ? settings.seo_title_tr : settings.seo_title_en;
    const desc = lang === "tr" ? settings.seo_description_tr : settings.seo_description_en;
    document.title = title;
    const setMeta = (name, content, attr = "name") => {
      let el = document.querySelector(`meta[${attr}="${name}"]`);
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, name);
        document.head.appendChild(el);
      }
      el.setAttribute("content", content);
    };
    setMeta("description", desc);
    setMeta("og:title", title, "property");
    setMeta("og:description", desc, "property");
    setMeta("og:type", "restaurant", "property");

    // Schema.org Restaurant JSON-LD
    let ld = document.getElementById("ld-restaurant");
    if (!ld) {
      ld = document.createElement("script");
      ld.id = "ld-restaurant";
      ld.type = "application/ld+json";
      document.head.appendChild(ld);
    }
    ld.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Restaurant",
      name: "Riva Bulvar Aspava",
      description: desc,
      servesCuisine: ["Turkish", "Kebab", "Aspava"],
      priceRange: "$$",
      telephone: settings.phone,
      email: settings.email,
      address: {
        "@type": "PostalAddress",
        streetAddress: lang === "tr" ? settings.address_tr : settings.address_en,
        addressLocality: "Ankara",
        addressCountry: "TR",
      },
      openingHours: lang === "tr" ? settings.hours_tr : settings.hours_en,
      sameAs: [settings.instagram],
    });
  }, [lang, settings]);
  return null;
};

const AppShell = () => (
  <>
    <ScrollToTop />
    <SeoHead />
    <Routes>
      <Route path="/admin" element={<AdminLogin />} />
      <Route path="/admin/dashboard" element={<AdminDashboard />} />
      <Route
        path="*"
        element={
          <Layout>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/hakkimizda" element={<About />} />
              <Route path="/about" element={<About />} />
              <Route path="/menu" element={<Menu />} />
              <Route path="/galeri" element={<Gallery />} />
              <Route path="/gallery" element={<Gallery />} />
              <Route path="/rezervasyon" element={<Reservation />} />
              <Route path="/reservation" element={<Reservation />} />
              <Route path="/iletisim" element={<Contact />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/yorumlar" element={<Reviews />} />
              <Route path="/reviews" element={<Reviews />} />
            </Routes>
          </Layout>
        }
      />
    </Routes>
  </>
);

function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
