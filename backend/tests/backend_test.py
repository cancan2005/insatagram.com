"""
Backend tests for Riva Bulvar Aspava API.

Covers public endpoints, JWT auth and admin CRUD on
menu/gallery/reservations/reviews/sliders/settings.

Credentials are loaded from environment variables to avoid hard-coded
secrets. Defaults match the auto-seeded dev admin.
"""
from __future__ import annotations

import os
from datetime import date, timedelta
from typing import Any

import pytest
import requests


BASE_URL: str = os.environ.get(
    "REACT_APP_BACKEND_URL",
    "https://ankara-aspava.preview.emergentagent.com",
).rstrip("/")
API: str = f"{BASE_URL}/api"

# Test credentials are read from env vars. See /app/memory/test_credentials.md
# for the dev defaults used when the variables are not provided.
ADMIN_EMAIL: str = os.environ.get("TEST_ADMIN_EMAIL", "admin@rivabulvaraspava.com")
ADMIN_PASSWORD: str = os.environ.get("TEST_ADMIN_PASSWORD", "Admin123!")


# ---------- Fixtures ----------
@pytest.fixture(scope="session")
def client() -> requests.Session:
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def admin_token(client: requests.Session) -> str:
    r = client.post(
        f"{API}/auth/login",
        json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD},
    )
    if r.status_code != 200:
        pytest.skip(f"Admin login failed: {r.status_code} {r.text}")
    data = r.json()
    assert "token" in data
    return data["token"]


@pytest.fixture(scope="session")
def auth_headers(admin_token: str) -> dict[str, str]:
    return {
        "Authorization": f"Bearer {admin_token}",
        "Content-Type": "application/json",
    }


# ---------- Helpers ----------
def _menu_payload(**overrides: Any) -> dict[str, Any]:
    base: dict[str, Any] = {
        "name_tr": "TEST Yemek",
        "name_en": "TEST Dish",
        "description_tr": "test",
        "description_en": "test",
        "price": 99.5,
        "category": "kebap",
        "image_url": "https://example.com/x.jpg",
        "featured": False,
        "active": True,
        "order": 100,
    }
    base.update(overrides)
    return base


def _create_menu_item(client: requests.Session, headers: dict[str, str]) -> str:
    r = client.post(f"{API}/menu", headers=headers, json=_menu_payload())
    assert r.status_code == 200, r.text
    created = r.json()
    assert created["name_tr"] == "TEST Yemek"
    assert created["price"] == 99.5
    assert "id" in created
    return created["id"]


# ---------- Health / Root ----------
class TestHealth:
    def test_root(self, client: requests.Session) -> None:
        r = client.get(f"{API}/")
        assert r.status_code == 200
        data = r.json()
        assert "message" in data
        assert "Riva" in data["message"] or "Aspava" in data["message"]


# ---------- Settings ----------
class TestSettings:
    def test_get_settings_public(self, client: requests.Session) -> None:
        r = client.get(f"{API}/settings")
        assert r.status_code == 200
        d = r.json()
        for k in [
            "phone", "whatsapp", "email", "address_tr", "address_en",
            "hours_tr", "hours_en", "instagram", "google_maps_embed",
            "hero_title_tr", "seo_title_tr",
        ]:
            assert k in d, f"Missing key {k} in settings"

    def test_update_settings_requires_auth(self, client: requests.Session) -> None:
        r = client.put(f"{API}/settings", json={"phone": "+90 999"})
        assert r.status_code == 401

    def test_update_settings_admin(
        self, client: requests.Session, auth_headers: dict[str, str]
    ) -> None:
        new_phone = "+90 312 555 11 22"
        r = client.put(f"{API}/settings", headers=auth_headers, json={"phone": new_phone})
        assert r.status_code == 200
        assert r.json()["phone"] == new_phone
        # Verify persistence
        r2 = client.get(f"{API}/settings")
        assert r2.status_code == 200
        assert r2.json()["phone"] == new_phone

    def test_settings_includes_new_content_fields(
        self, client: requests.Session
    ) -> None:
        """GET /api/settings should expose 45+ new editable content fields."""
        r = client.get(f"{API}/settings")
        assert r.status_code == 200
        d = r.json()
        required = [
            "home_hero_badge_tr", "home_hero_badge_en",
            "home_featured_title_tr", "home_featured_title_en",
            "home_featured_sub_tr", "home_featured_sub_en",
            "home_about_title_tr", "home_about_title_en",
            "home_about_text_tr", "home_about_text_en",
            "home_reviews_title_tr", "home_reviews_title_en",
            "home_contact_quick_tr", "home_contact_quick_en",
            "home_contact_quick_sub_tr", "home_contact_quick_sub_en",
            "about_story_title_tr", "about_story_title_en",
            "about_story_text_tr", "about_story_text_en",
            "about_mission_title_tr", "about_mission_title_en",
            "about_mission_text_tr", "about_mission_text_en",
            "about_vision_title_tr", "about_vision_title_en",
            "about_vision_text_tr", "about_vision_text_en",
            "about_quality_title_tr", "about_quality_title_en",
            "about_quality_text_tr", "about_quality_text_en",
            "menu_subtitle_tr", "menu_subtitle_en",
            "gallery_subtitle_tr", "gallery_subtitle_en",
            "reservation_subtitle_tr", "reservation_subtitle_en",
            "reviews_subtitle_tr", "reviews_subtitle_en",
            "contact_subtitle_tr", "contact_subtitle_en",
            "footer_tagline_tr", "footer_tagline_en",
        ]
        missing = [k for k in required if k not in d]
        assert not missing, f"Missing new content keys: {missing}"
        # Total keys should be >= 60
        assert len(d) >= 60, f"Settings has only {len(d)} fields, expected >= 60"

    def test_update_new_content_field_persists(
        self, client: requests.Session, auth_headers: dict[str, str]
    ) -> None:
        """PUT /api/settings should accept new content field and persist it."""
        # snapshot
        original = client.get(f"{API}/settings").json().get("home_about_text_tr", "")
        try:
            test_value = "TEST_HOMEABOUT_" + os.urandom(4).hex()
            r = client.put(
                f"{API}/settings",
                headers=auth_headers,
                json={"home_about_text_tr": test_value},
            )
            assert r.status_code == 200
            assert r.json()["home_about_text_tr"] == test_value
            # Verify defaults still merged (other field unchanged)
            assert r.json().get("home_about_title_tr"), "Default merge broken"
            # Verify persistence via GET
            r2 = client.get(f"{API}/settings").json()
            assert r2["home_about_text_tr"] == test_value
        finally:
            # restore
            client.put(
                f"{API}/settings",
                headers=auth_headers,
                json={"home_about_text_tr": original},
            )


# ---------- Menu ----------
class TestMenuPublic:
    def test_list_menu(self, client: requests.Session) -> None:
        r = client.get(f"{API}/menu")
        assert r.status_code == 200
        items = r.json()
        assert isinstance(items, list)
        assert len(items) >= 15, f"Expected at least 15 seeded menu items, got {len(items)}"
        for it in items:
            assert it["active"] == True  # noqa: E712 - field is strictly boolean

    def test_filter_by_category(self, client: requests.Session) -> None:
        r = client.get(f"{API}/menu", params={"category": "kebap"})
        assert r.status_code == 200
        items = r.json()
        assert len(items) >= 1
        for it in items:
            assert it["category"] == "kebap"

    def test_filter_featured(self, client: requests.Session) -> None:
        r = client.get(f"{API}/menu", params={"featured": "true"})
        assert r.status_code == 200
        items = r.json()
        assert len(items) >= 1
        for it in items:
            assert it["featured"] == True  # noqa: E712 - field is strictly boolean

    def test_menu_all_requires_auth(self, client: requests.Session) -> None:
        r = client.get(f"{API}/menu/all")
        assert r.status_code == 401


class TestMenuAdminCRUD:
    """CRUD tests split into focused methods (lower cyclomatic complexity)."""

    def test_create_no_auth_rejected(self, client: requests.Session) -> None:
        r = client.post(
            f"{API}/menu",
            json={"name_tr": "X", "name_en": "X", "price": 10, "category": "test"},
        )
        assert r.status_code == 401

    def test_create_item(
        self, client: requests.Session, auth_headers: dict[str, str]
    ) -> None:
        item_id = _create_menu_item(client, auth_headers)
        # cleanup
        client.delete(f"{API}/menu/{item_id}", headers=auth_headers)

    def test_created_item_appears_in_admin_listing(
        self, client: requests.Session, auth_headers: dict[str, str]
    ) -> None:
        item_id = _create_menu_item(client, auth_headers)
        try:
            r = client.get(f"{API}/menu/all", headers=auth_headers)
            assert r.status_code == 200
            assert any(i["id"] == item_id for i in r.json())
        finally:
            client.delete(f"{API}/menu/{item_id}", headers=auth_headers)

    def test_update_item(
        self, client: requests.Session, auth_headers: dict[str, str]
    ) -> None:
        item_id = _create_menu_item(client, auth_headers)
        try:
            upd = _menu_payload(price=150.0, name_tr="TEST Yemek Updated")
            r = client.put(f"{API}/menu/{item_id}", headers=auth_headers, json=upd)
            assert r.status_code == 200
            body = r.json()
            assert body["price"] == 150.0
            assert body["name_tr"] == "TEST Yemek Updated"
        finally:
            client.delete(f"{API}/menu/{item_id}", headers=auth_headers)

    def test_delete_item_then_404(
        self, client: requests.Session, auth_headers: dict[str, str]
    ) -> None:
        item_id = _create_menu_item(client, auth_headers)
        r = client.delete(f"{API}/menu/{item_id}", headers=auth_headers)
        assert r.status_code == 200
        assert r.json().get("ok") == True  # noqa: E712 - explicit bool check

        # Subsequent delete must report missing resource
        r = client.delete(f"{API}/menu/{item_id}", headers=auth_headers)
        assert r.status_code == 404


# ---------- Gallery ----------
class TestGallery:
    def test_list_gallery(self, client: requests.Session) -> None:
        r = client.get(f"{API}/gallery")
        assert r.status_code == 200
        items = r.json()
        assert isinstance(items, list)
        assert len(items) >= 1

    def test_filter_food(self, client: requests.Session) -> None:
        r = client.get(f"{API}/gallery", params={"category": "food"})
        assert r.status_code == 200
        for it in r.json():
            assert it["category"] == "food"

    def test_admin_post_delete(
        self, client: requests.Session, auth_headers: dict[str, str]
    ) -> None:
        # auth required
        r = client.post(f"{API}/gallery", json={"url": "https://example.com/a.jpg"})
        assert r.status_code == 401

        r = client.post(
            f"{API}/gallery",
            headers=auth_headers,
            json={
                "url": "https://example.com/test.jpg",
                "caption_tr": "TEST",
                "caption_en": "TEST",
                "category": "food",
                "order": 99,
            },
        )
        assert r.status_code == 200
        gid = r.json()["id"]

        r = client.delete(f"{API}/gallery/{gid}", headers=auth_headers)
        assert r.status_code == 200


# ---------- Reservations ----------
class TestReservations:
    def test_create_reservation(self, client: requests.Session) -> None:
        d = (date.today() + timedelta(days=3)).isoformat()
        r = client.post(
            f"{API}/reservations",
            json={
                "full_name": "TEST Misafir",
                "phone": "+905551112233",
                "date": d,
                "time": "20:00",
                "party_size": 4,
                "notes": "Test rezervasyon",
            },
        )
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["status"] == "pending"
        assert data["full_name"] == "TEST Misafir"
        assert "id" in data

    def test_invalid_party_size(self, client: requests.Session) -> None:
        r = client.post(
            f"{API}/reservations",
            json={
                "full_name": "TEST",
                "phone": "+905551112233",
                "date": "2026-02-01",
                "time": "20:00",
                "party_size": 0,
                "notes": "",
            },
        )
        assert r.status_code == 422

    def test_list_requires_auth(self, client: requests.Session) -> None:
        r = client.get(f"{API}/reservations")
        assert r.status_code == 401

    def test_admin_list_patch_delete(
        self, client: requests.Session, auth_headers: dict[str, str]
    ) -> None:
        # Create one
        d = (date.today() + timedelta(days=4)).isoformat()
        r = client.post(
            f"{API}/reservations",
            json={
                "full_name": "TEST CRUD Res",
                "phone": "+905551112233",
                "date": d,
                "time": "19:00",
                "party_size": 2,
            },
        )
        assert r.status_code == 200
        rid = r.json()["id"]

        # List
        r = client.get(f"{API}/reservations", headers=auth_headers)
        assert r.status_code == 200
        assert any(i["id"] == rid for i in r.json())

        # PATCH status
        r = client.patch(
            f"{API}/reservations/{rid}",
            headers=auth_headers,
            json={"status": "confirmed"},
        )
        assert r.status_code == 200
        assert r.json()["status"] == "confirmed"

        # DELETE
        r = client.delete(f"{API}/reservations/{rid}", headers=auth_headers)
        assert r.status_code == 200


# ---------- Reviews ----------
class TestReviews:
    def test_list_only_approved(self, client: requests.Session) -> None:
        r = client.get(f"{API}/reviews")
        assert r.status_code == 200
        for it in r.json():
            assert it.get("approved") == True  # noqa: E712 - field is strictly boolean

    def test_create_review_unapproved(self, client: requests.Session) -> None:
        r = client.post(
            f"{API}/reviews",
            json={
                "name": "TEST Yorumcu",
                "rating": 4,
                "comment": "Harika bir deneyim oldu.",
            },
        )
        assert r.status_code == 200
        data = r.json()
        assert data["approved"] == False  # noqa: E712 - field is strictly boolean
        assert "id" in data

    def test_invalid_rating(self, client: requests.Session) -> None:
        r = client.post(
            f"{API}/reviews",
            json={"name": "TEST", "rating": 6, "comment": "out of range"},
        )
        assert r.status_code == 422

        r = client.post(
            f"{API}/reviews",
            json={"name": "TEST", "rating": 0, "comment": "out of range"},
        )
        assert r.status_code == 422

    def test_admin_review_flow(
        self, client: requests.Session, auth_headers: dict[str, str]
    ) -> None:
        # auth requirement on /reviews/all
        r = client.get(f"{API}/reviews/all")
        assert r.status_code == 401

        # create + approve + delete
        r = client.post(
            f"{API}/reviews",
            json={"name": "TEST Admin Flow", "rating": 5, "comment": "Approve testi"},
        )
        rev_id = r.json()["id"]

        r = client.get(f"{API}/reviews/all", headers=auth_headers)
        assert r.status_code == 200
        assert any(i["id"] == rev_id for i in r.json())

        r = client.patch(
            f"{API}/reviews/{rev_id}",
            headers=auth_headers,
            json={"approved": True},
        )
        assert r.status_code == 200
        assert r.json()["approved"] == True  # noqa: E712 - field is strictly boolean

        # Verify shows up in public approved list
        r = client.get(f"{API}/reviews")
        assert any(i["id"] == rev_id for i in r.json())

        r = client.delete(f"{API}/reviews/{rev_id}", headers=auth_headers)
        assert r.status_code == 200


# ---------- Auth ----------
class TestAuth:
    def test_login_success(self, client: requests.Session) -> None:
        r = client.post(
            f"{API}/auth/login",
            json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD},
        )
        assert r.status_code == 200
        data = r.json()
        assert "token" in data
        assert "user" in data
        assert data["user"]["email"] == ADMIN_EMAIL

    def test_login_wrong_password(self, client: requests.Session) -> None:
        r = client.post(
            f"{API}/auth/login",
            json={"email": ADMIN_EMAIL, "password": "wrong"},
        )
        assert r.status_code == 401

    def test_me_no_token(self, client: requests.Session) -> None:
        r = client.get(f"{API}/auth/me")
        assert r.status_code == 401

    def test_me_with_token(
        self, client: requests.Session, auth_headers: dict[str, str]
    ) -> None:
        r = client.get(f"{API}/auth/me", headers=auth_headers)
        assert r.status_code == 200
        assert r.json()["email"] == ADMIN_EMAIL


# ---------- Admin stats ----------
class TestAdminStats:
    def test_no_token(self, client: requests.Session) -> None:
        r = client.get(f"{API}/admin/stats")
        assert r.status_code == 401

    def test_with_token(
        self, client: requests.Session, auth_headers: dict[str, str]
    ) -> None:
        r = client.get(f"{API}/admin/stats", headers=auth_headers)
        assert r.status_code == 200
        d = r.json()
        for k in [
            "reservations_pending", "reservations_total",
            "reviews_pending", "reviews_total",
            "menu_total", "gallery_total",
        ]:
            assert k in d
            assert isinstance(d[k], int)


# ---------- Sliders ----------
class TestSliders:
    def test_list_public(self, client: requests.Session) -> None:
        r = client.get(f"{API}/sliders")
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_create_requires_auth(self, client: requests.Session) -> None:
        r = client.post(
            f"{API}/sliders",
            json={"image_url": "https://example.com/s.jpg"},
        )
        assert r.status_code == 401

    def test_create_and_delete(
        self, client: requests.Session, auth_headers: dict[str, str]
    ) -> None:
        r = client.post(
            f"{API}/sliders",
            headers=auth_headers,
            json={
                "image_url": "https://example.com/test_slider.jpg",
                "title_tr": "TEST",
                "title_en": "TEST",
                "order": 99,
            },
        )
        assert r.status_code == 200
        sid = r.json()["id"]

        r = client.get(f"{API}/sliders")
        assert any(i["id"] == sid for i in r.json())

        r = client.delete(f"{API}/sliders/{sid}", headers=auth_headers)
        assert r.status_code == 200
