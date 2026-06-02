"""
Backend tests for Riva Bulvar Aspava API.
Tests all public endpoints, auth, admin CRUD ops on menu/gallery/reservations/reviews/sliders/settings.
"""
import os
import pytest
import requests
from datetime import date, timedelta

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://ankara-aspava.preview.emergentagent.com').rstrip('/')
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@rivabulvaraspava.com"
ADMIN_PASSWORD = "Admin123!"


# ---------- Fixtures ----------
@pytest.fixture(scope="session")
def client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def admin_token(client):
    r = client.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    if r.status_code != 200:
        pytest.skip(f"Admin login failed: {r.status_code} {r.text}")
    data = r.json()
    assert "token" in data
    return data["token"]


@pytest.fixture(scope="session")
def auth_headers(admin_token):
    return {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}


# ---------- Health / Root ----------
class TestHealth:
    def test_root(self, client):
        r = client.get(f"{API}/")
        assert r.status_code == 200
        data = r.json()
        assert "message" in data
        assert "Riva" in data["message"] or "Aspava" in data["message"]


# ---------- Settings ----------
class TestSettings:
    def test_get_settings_public(self, client):
        r = client.get(f"{API}/settings")
        assert r.status_code == 200
        d = r.json()
        for k in ["phone", "whatsapp", "email", "address_tr", "address_en",
                  "hours_tr", "hours_en", "instagram", "google_maps_embed",
                  "hero_title_tr", "seo_title_tr"]:
            assert k in d, f"Missing key {k} in settings"

    def test_update_settings_requires_auth(self, client):
        r = client.put(f"{API}/settings", json={"phone": "+90 999"})
        assert r.status_code == 401

    def test_update_settings_admin(self, client, auth_headers):
        new_phone = "+90 312 555 11 22"
        r = client.put(f"{API}/settings", headers=auth_headers, json={"phone": new_phone})
        assert r.status_code == 200
        assert r.json()["phone"] == new_phone
        # Verify persistence
        r2 = client.get(f"{API}/settings")
        assert r2.status_code == 200
        assert r2.json()["phone"] == new_phone


# ---------- Menu ----------
class TestMenuPublic:
    def test_list_menu(self, client):
        r = client.get(f"{API}/menu")
        assert r.status_code == 200
        items = r.json()
        assert isinstance(items, list)
        assert len(items) >= 15, f"Expected at least 15 seeded menu items, got {len(items)}"
        for it in items:
            assert it["active"] is True

    def test_filter_by_category(self, client):
        r = client.get(f"{API}/menu", params={"category": "kebap"})
        assert r.status_code == 200
        items = r.json()
        assert len(items) >= 1
        for it in items:
            assert it["category"] == "kebap"

    def test_filter_featured(self, client):
        r = client.get(f"{API}/menu", params={"featured": "true"})
        assert r.status_code == 200
        items = r.json()
        assert len(items) >= 1
        for it in items:
            assert it["featured"] is True

    def test_menu_all_requires_auth(self, client):
        r = client.get(f"{API}/menu/all")
        assert r.status_code == 401


class TestMenuAdminCRUD:
    def test_create_no_auth_rejected(self, client):
        r = client.post(f"{API}/menu", json={
            "name_tr": "X", "name_en": "X", "price": 10, "category": "test"
        })
        assert r.status_code == 401

    def test_full_crud(self, client, auth_headers):
        payload = {
            "name_tr": "TEST Yemek", "name_en": "TEST Dish",
            "description_tr": "test", "description_en": "test",
            "price": 99.5, "category": "kebap",
            "image_url": "https://example.com/x.jpg",
            "featured": False, "active": True, "order": 100
        }
        # CREATE
        r = client.post(f"{API}/menu", headers=auth_headers, json=payload)
        assert r.status_code == 200, r.text
        created = r.json()
        assert created["name_tr"] == payload["name_tr"]
        assert created["price"] == 99.5
        assert "id" in created
        item_id = created["id"]

        # Verify via /menu/all (admin)
        r = client.get(f"{API}/menu/all", headers=auth_headers)
        assert r.status_code == 200
        assert any(i["id"] == item_id for i in r.json())

        # UPDATE
        upd = {**payload, "price": 150.0, "name_tr": "TEST Yemek Updated"}
        r = client.put(f"{API}/menu/{item_id}", headers=auth_headers, json=upd)
        assert r.status_code == 200
        assert r.json()["price"] == 150.0
        assert r.json()["name_tr"] == "TEST Yemek Updated"

        # DELETE
        r = client.delete(f"{API}/menu/{item_id}", headers=auth_headers)
        assert r.status_code == 200
        assert r.json().get("ok") is True

        # Verify deletion
        r = client.delete(f"{API}/menu/{item_id}", headers=auth_headers)
        assert r.status_code == 404


# ---------- Gallery ----------
class TestGallery:
    def test_list_gallery(self, client):
        r = client.get(f"{API}/gallery")
        assert r.status_code == 200
        items = r.json()
        assert isinstance(items, list)
        assert len(items) >= 1

    def test_filter_food(self, client):
        r = client.get(f"{API}/gallery", params={"category": "food"})
        assert r.status_code == 200
        for it in r.json():
            assert it["category"] == "food"

    def test_admin_post_delete(self, client, auth_headers):
        # auth required
        r = client.post(f"{API}/gallery", json={"url": "https://example.com/a.jpg"})
        assert r.status_code == 401

        r = client.post(f"{API}/gallery", headers=auth_headers, json={
            "url": "https://example.com/test.jpg",
            "caption_tr": "TEST", "caption_en": "TEST",
            "category": "food", "order": 99
        })
        assert r.status_code == 200
        gid = r.json()["id"]

        r = client.delete(f"{API}/gallery/{gid}", headers=auth_headers)
        assert r.status_code == 200


# ---------- Reservations ----------
class TestReservations:
    def test_create_reservation(self, client):
        d = (date.today() + timedelta(days=3)).isoformat()
        r = client.post(f"{API}/reservations", json={
            "full_name": "TEST Misafir", "phone": "+905551112233",
            "date": d, "time": "20:00", "party_size": 4,
            "notes": "Test rezervasyon"
        })
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["status"] == "pending"
        assert data["full_name"] == "TEST Misafir"
        assert "id" in data

    def test_invalid_party_size(self, client):
        r = client.post(f"{API}/reservations", json={
            "full_name": "TEST", "phone": "+905551112233",
            "date": "2026-02-01", "time": "20:00", "party_size": 0, "notes": ""
        })
        assert r.status_code == 422

    def test_list_requires_auth(self, client):
        r = client.get(f"{API}/reservations")
        assert r.status_code == 401

    def test_admin_list_patch_delete(self, client, auth_headers):
        # Create one
        d = (date.today() + timedelta(days=4)).isoformat()
        r = client.post(f"{API}/reservations", json={
            "full_name": "TEST CRUD Res", "phone": "+905551112233",
            "date": d, "time": "19:00", "party_size": 2
        })
        assert r.status_code == 200
        rid = r.json()["id"]

        # List
        r = client.get(f"{API}/reservations", headers=auth_headers)
        assert r.status_code == 200
        assert any(i["id"] == rid for i in r.json())

        # PATCH status
        r = client.patch(f"{API}/reservations/{rid}", headers=auth_headers, json={"status": "confirmed"})
        assert r.status_code == 200
        assert r.json()["status"] == "confirmed"

        # DELETE
        r = client.delete(f"{API}/reservations/{rid}", headers=auth_headers)
        assert r.status_code == 200


# ---------- Reviews ----------
class TestReviews:
    def test_list_only_approved(self, client):
        r = client.get(f"{API}/reviews")
        assert r.status_code == 200
        for it in r.json():
            assert it.get("approved") is True

    def test_create_review_unapproved(self, client):
        r = client.post(f"{API}/reviews", json={
            "name": "TEST Yorumcu", "rating": 4, "comment": "Harika bir deneyim oldu."
        })
        assert r.status_code == 200
        data = r.json()
        assert data["approved"] is False
        assert "id" in data

    def test_invalid_rating(self, client):
        r = client.post(f"{API}/reviews", json={
            "name": "TEST", "rating": 6, "comment": "out of range"
        })
        assert r.status_code == 422

        r = client.post(f"{API}/reviews", json={
            "name": "TEST", "rating": 0, "comment": "out of range"
        })
        assert r.status_code == 422

    def test_admin_review_flow(self, client, auth_headers):
        # auth requirement on /reviews/all
        r = client.get(f"{API}/reviews/all")
        assert r.status_code == 401

        # create + approve + delete
        r = client.post(f"{API}/reviews", json={
            "name": "TEST Admin Flow", "rating": 5, "comment": "Approve testi"
        })
        rev_id = r.json()["id"]

        r = client.get(f"{API}/reviews/all", headers=auth_headers)
        assert r.status_code == 200
        assert any(i["id"] == rev_id for i in r.json())

        r = client.patch(f"{API}/reviews/{rev_id}", headers=auth_headers, json={"approved": True})
        assert r.status_code == 200
        assert r.json()["approved"] is True

        # Verify shows up in public approved list
        r = client.get(f"{API}/reviews")
        assert any(i["id"] == rev_id for i in r.json())

        r = client.delete(f"{API}/reviews/{rev_id}", headers=auth_headers)
        assert r.status_code == 200


# ---------- Auth ----------
class TestAuth:
    def test_login_success(self, client):
        r = client.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        assert r.status_code == 200
        data = r.json()
        assert "token" in data
        assert "user" in data
        assert data["user"]["email"] == ADMIN_EMAIL

    def test_login_wrong_password(self, client):
        r = client.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "wrong"})
        assert r.status_code == 401

    def test_me_no_token(self, client):
        r = client.get(f"{API}/auth/me")
        assert r.status_code == 401

    def test_me_with_token(self, client, auth_headers):
        r = client.get(f"{API}/auth/me", headers=auth_headers)
        assert r.status_code == 200
        assert r.json()["email"] == ADMIN_EMAIL


# ---------- Admin stats ----------
class TestAdminStats:
    def test_no_token(self, client):
        r = client.get(f"{API}/admin/stats")
        assert r.status_code == 401

    def test_with_token(self, client, auth_headers):
        r = client.get(f"{API}/admin/stats", headers=auth_headers)
        assert r.status_code == 200
        d = r.json()
        for k in ["reservations_pending", "reservations_total", "reviews_pending",
                  "reviews_total", "menu_total", "gallery_total"]:
            assert k in d
            assert isinstance(d[k], int)


# ---------- Sliders ----------
class TestSliders:
    def test_list_public(self, client):
        r = client.get(f"{API}/sliders")
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_create_requires_auth(self, client):
        r = client.post(f"{API}/sliders", json={"image_url": "https://example.com/s.jpg"})
        assert r.status_code == 401

    def test_create_and_delete(self, client, auth_headers):
        r = client.post(f"{API}/sliders", headers=auth_headers, json={
            "image_url": "https://example.com/test_slider.jpg",
            "title_tr": "TEST", "title_en": "TEST", "order": 99
        })
        assert r.status_code == 200
        sid = r.json()["id"]

        r = client.get(f"{API}/sliders")
        assert any(i["id"] == sid for i in r.json())

        r = client.delete(f"{API}/sliders/{sid}", headers=auth_headers)
        assert r.status_code == 200
