# Riva Bulvar Aspava — Product Requirements Document

## Original Problem Statement
Ankara'da faaliyet gösteren "Riva Bulvar Aspava" isimli restoran için modern, mobil uyumlu ve SEO dostu bir kurumsal web sitesi. Premium koyu yeşil + siyah + altın aksanlı Michelin tarzı tema. Çok dilli (TR/EN), dark mode, WhatsApp, Instagram, admin paneli.

## Tech Stack (User-Approved Substitution)
- Backend: FastAPI + MongoDB (Motor async)
- Frontend: React 19 + Tailwind + Shadcn UI
- Auth: JWT Bearer (custom) — bcrypt
- Original request was PHP+MySQL; replaced with platform's React/FastAPI/Mongo per user approval.

## Personas
- Misafir (guest): browses menu, sees gallery, makes reservation, leaves review, gets contact info.
- Admin: manages menu, gallery, reservations, reviews, slider, SEO/settings via /admin.

## Core Requirements (Static)
- Pages: Home, About, Menu, Gallery (lightbox), Reservation, Reviews, Contact, /admin login, /admin/dashboard.
- TR/EN language switcher in header (persisted in localStorage).
- WhatsApp floating button (mobile + desktop), mobile call FAB.
- SEO: dynamic title/description, Open Graph, JSON-LD Restaurant schema, robots.txt, sitemap.xml.
- Admin: stats, menu CRUD, gallery CRUD, reservation status mgmt, review approve/delete, settings (phone/whatsapp/email/address/hours/instagram/maps/hero/SEO).

## What's Been Implemented (2026-02 / v1)
- Premium dark theme (deep green + black + gold) using Cormorant Garamond (display) + Manrope (body).
- Full public site (all sections) with cinematic hero, featured items, about, reviews, quick-contact.
- Full admin dashboard with 6 tabs and edit/create modals for menu.
- Reservation form with validation; success state.
- Review submission with rating stars (1-5); admin moderation.
- JWT auth + admin seeded on startup from .env (idempotent).
- Sample data seeded: 15 menu items, 7 gallery images, 4 reviews, default settings.
- SEO meta tags + JSON-LD Restaurant schema dynamically injected.
- Backend tested: 30/30 passing.

## Prioritized Backlog
- P1: Image upload (object storage) instead of URL paste for menu/gallery (currently URL field only).
- P1: SMS/Email notification on new reservation (Twilio/Resend).
- P2: Online sipariş / delivery integration (Yemeksepeti/Trendyol Yemek partnership link).
- P2: Slider management UI in admin (endpoint exists, no UI yet).
- P2: Rate limiting on public POST (reservations, reviews) — anti-spam.
- P2: Loyalty/QR menu (table QR → menu deep-link).
- P3: Google Reviews embed sync.
- P3: PDF menu export.

## Credentials
See /app/memory/test_credentials.md
